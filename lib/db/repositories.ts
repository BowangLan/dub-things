import type { Client } from "@libsql/client";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import type { RepositoryStats } from "../github/repositories";
import { repositories, repositoryActivity } from "./schema";

export async function repositoryIds(client: Client) {
  const rows = await drizzle(client)
    .select({ id: repositories.id })
    .from(repositories)
    .orderBy(repositories.id);
  return rows.map((row) => row.id);
}

export async function saveRepositoryStats(
  client: Client,
  stats: RepositoryStats[],
) {
  const db = drizzle(client);
  const github_synced_at = new Date().toISOString();
  if (!stats.length) return;
  const snapshots: (typeof repositoryActivity.$inferInsert)[] = [];
  const updates = stats.map(({ id, commits, ...values }) => {
    snapshots.push({ repository_id: id, commits });
    return db
      .update(repositories)
      .set({ ...values, github_synced_at })
      .where(eq(repositories.id, id));
  });
  await db.batch([
    db
      .insert(repositoryActivity)
      .values(snapshots)
      .onConflictDoUpdate({
        target: repositoryActivity.repository_id,
        set: { commits: sql`excluded.commits` },
      }),
    ...updates,
  ]);
}
