import { createHash } from "node:crypto";
import { database } from "./client";

export type Liker =
  { userId: string; anonymousId: null } | { userId: null; anonymousId: string };

export async function setProjectLike(
  projectId: string,
  liked: boolean,
  viewer: Liker,
  network: string,
) {
  const db = database();
  const { userId, anonymousId } = viewer;
  const actor = createHash("sha256")
    .update(userId ? "user:" + userId : "browser:" + anonymousId)
    .digest("hex");
  const target = anonymousId && liked ? projectId : null;

  // Reserve a slot atomically across all instances, including retries and unlikes.
  const [, reservation] = await db.batch(
    [
      "DELETE FROM like_attempts WHERE attempted_at <= unixepoch() - 3600",
      {
        sql: `INSERT INTO like_attempts (network, actor, anonymous_target)
          SELECT :network, :actor, :target
          WHERE (SELECT count(*) FROM like_attempts
            WHERE network = :network AND attempted_at > unixepoch() - 60) < 60
          AND (SELECT count(*) FROM like_attempts
            WHERE actor = :actor AND attempted_at > unixepoch() - 60) < 20
          AND (:target IS NULL OR (SELECT count(*) FROM like_attempts
            WHERE network = :network AND anonymous_target = :target
            AND attempted_at > unixepoch() - 3600) < 10)`,
        args: { network, actor, target },
      },
    ],
    "write",
  );
  if (!reservation.rowsAffected) return "limited";

  const visible =
    "SELECT id FROM projects WHERE id = ? AND revoked = 0 AND source_order IS NOT NULL";
  const results = await db.batch(
    [
      // A Clerk session can predate delivery of the user.created webhook.
      ...(liked && userId
        ? [
            {
              sql: `INSERT INTO users (id) SELECT ? WHERE EXISTS (${visible}) ON CONFLICT DO NOTHING`,
              args: [userId, projectId],
            },
          ]
        : []),
      liked
        ? {
            sql: `INSERT INTO project_likes (project_id, user_id, anonymous_id)
              SELECT id, ?, ? FROM (${visible}) WHERE true ON CONFLICT DO NOTHING`,
            args: [userId, anonymousId, projectId],
          }
        : {
            sql: `DELETE FROM project_likes WHERE project_id IN (${visible})
              AND user_id IS ? AND anonymous_id IS ?`,
            args: [projectId, userId, anonymousId],
          },
      {
        sql: `SELECT (SELECT count(*) FROM project_likes WHERE project_id = listing.id) AS likeCount
              FROM (${visible}) AS listing`,
        args: [projectId],
      },
    ],
    "write",
  );
  const listing = results.at(-1)!.rows[0];
  return listing ? { liked, likeCount: Number(listing.likeCount) } : "missing";
}
