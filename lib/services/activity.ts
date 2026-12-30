import type { Client } from "@libsql/client";
import type { Summary } from "./projects";

type Project = Pick<Summary, "id" | "name" | "category">;
type Ranked = Project & { count: number };
type Change = {
  sha: string;
  date: string;
  message: string;
  repo: string;
  login: string | null;
};
export type Update = Project & {
  latest: Change & { avatar: string | null };
  count: number;
  more: Change[];
};
export type ActivityStats = {
  today: string;
  daily: Record<string, number>;
  windows: Record<
    7 | 30 | 90,
    {
      total: number;
      active: number;
      unique: number;
      contributors: { login: string; avatar: string; count: number }[];
      topProjects: Ranked[];
    }
  >;
  growth: Record<7 | 30, Ranked[] | null>;
};

type Cursor = { date: string; id: string };
type Page = {
  updates: Update[];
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
        sql: `SELECT p.id,p.name,p.category,f.preview
        FROM activity_feed f JOIN projects p ON f.project_id=p.id
        WHERE p.revoked=0 AND p.source_order IS NOT NULL
        ${cursor ? "AND (f.committed_at,f.project_id) < (?,?)" : ""}
        ${
          query
            ? `AND (instr(lower(p.name),lower(?)) OR EXISTS (
          SELECT 1 FROM project_repositories pr WHERE pr.project_id=p.id
            AND instr(lower(pr.repository_id),lower(?))))`
            : ""
        }
        ORDER BY f.committed_at DESC,f.project_id DESC LIMIT ${pageSize + 1}`,
        args: [
          ...(cursor ? [cursor.date, cursor.id] : []),
          ...(query ? [query, query] : []),
        ],
      },
    ],
    "read",
  );
  const { revision, synced_at, stats } = summary.rows[0];
  const updates: Update[] = feed.rows
    .slice(0, pageSize)
    .map(({ id, name, category, preview }) => ({
      id,
      name,
      category,
      ...JSON.parse(String(preview)),
    }));
  const last = updates.at(-1);
  const page: Page = {
    updates,
    cursor:
      last && feed.rows.length > pageSize
        ? { date: last.latest.date, id: last.id }
        : null,
    synced: synced_at as string | null,
    stats: stats ? JSON.parse(String(stats)) : null,
    revision: Number(revision),
  };
  if (cache.size >= 128) cache.delete(cache.keys().next().value!);
  cache.set(key, { page, expires: Date.now() + 300_000 });
  return page;
}
