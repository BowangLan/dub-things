import type { Client } from "@libsql/client";
import type { Summary } from "./projects";

type Project = Pick<Summary, "id" | "name" | "category">;
type Ranked = Project & { count: number };
export type Commit = {
  id: string;
  name: string;
  avatar: string | null;
  sha: string;
  date: string;
  message: string;
  repo: string;
  login: string | null;
  personId: string | null;
};
export type Period = 7 | 30 | 90;
export type ActivityStats = {
  today: string;
  daily: Record<string, number>;
  dailyAuthors: Record<string, number>;
  dailyProjects: Record<string, number>;
  windows: Record<
    Period,
    {
      total: number;
      active: number;
      unique: number;
      previous: { total: number; unique: number; active: number };
      contributors: {
        login: string;
        personId: string | null;
        avatar: string;
        count: number;
        days: number;
        projects: number;
      }[];
      topProjects: (Ranked & { days: number; people: number })[];
    }
  >;
  growth: Record<7 | 30, Ranked[] | null>;
};

type Cursor = { date: string; sha: string };
type Page = {
  commits: Commit[];
  cursor: Cursor | null;
  synced: string | null;
  stats: ActivityStats | null;
  revision: number;
};
const pages = new WeakMap<
  Client,
  Map<string, { expires: number; page: Page }>
>();
const pageSize = 12;

export async function activityPage(
  client: Client,
  query = "",
  cursor: Cursor | null = null,
): Promise<Page> {
  const key = JSON.stringify([query, cursor]);
  let cache = pages.get(client);
  if (!cache) {
    cache = new Map();
    pages.set(client, cache);
  }
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) {
    // Check a single integer so revocations and new syncs bypass the TTL immediately.
    const { rows } = await client.execute(
      "SELECT revision FROM activity_summary WHERE id=1",
    );
    if (hit.page.revision === rows[0].revision) return hit.page;
  }

  const includeStats = !query && !cursor;
  const [summary, feed] = await client.batch(
    [
      `SELECT revision,synced_at${includeStats ? ",stats" : ""} FROM activity_summary WHERE id=1`,
      {
        // Choose one public listing per SHA while walking the timestamp index.
        // Apply search inside the lookup so a matching fork is eligible.
        sql: `SELECT c.sha,c.committed_at AS date,c.message,b.person_id AS personId,a.login,a.avatar_url AS avatar,
          (SELECT json_object('id',p.id,'name',p.name,'repo',rc.repository_id)
           FROM repository_commits rc JOIN project_repositories pr ON rc.repository_id=pr.repository_id
           JOIN projects p ON p.id=pr.project_id
           WHERE rc.sha=c.sha AND rc.on_branch=1 AND p.revoked=0 AND p.source_order IS NOT NULL
           ${
             query
               ? `AND (instr(lower(p.name),lower(?1)) OR instr(lower(rc.repository_id),lower(?1))
             OR instr(lower(a.login),lower(?1)) OR instr(lower(c.message),lower(?1)))`
               : ""
           }
           ORDER BY p.source_order,p.id,rc.repository_id LIMIT 1) AS listing
          FROM github_commits c LEFT JOIN github_accounts a ON a.id=c.author_id
          LEFT JOIN public_github_builders b ON b.github_id=a.id
          WHERE listing IS NOT NULL
          ${cursor ? "AND (c.committed_at,c.sha) < (?,?)" : ""}
          ORDER BY c.committed_at DESC,c.sha DESC LIMIT ${pageSize + 1}`,
        args: [
          ...(query ? [query] : []),
          ...(cursor ? [cursor.date, cursor.sha] : []),
        ],
      },
    ],
    "read",
  );
  const { revision, synced_at, stats } = summary.rows[0];
  const commits: Commit[] = feed.rows
    .slice(0, pageSize)
    .map(({ sha, date, message, login, personId, avatar, listing }) => ({
      sha,
      date,
      message,
      login,
      personId,
      avatar,
      ...JSON.parse(String(listing)),
    }));
  const last = commits.at(-1);
  const page: Page = {
    commits,
    cursor:
      last && feed.rows.length > pageSize
        ? { date: last.date, sha: last.sha }
        : null,
    synced: synced_at as string | null,
    stats: stats ? JSON.parse(String(stats)) : null,
    revision: Number(revision),
  };
  if (cache.size >= 128) cache.delete(cache.keys().next().value!);
  cache.set(key, { page, expires: Date.now() + 300_000 });
  return page;
}
