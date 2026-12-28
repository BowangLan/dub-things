import type { Client } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import type { RepositoryStats } from "../github/repositories";
import { repositories } from "./schema";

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
  const updates = stats.map(({ id, ...values }) =>
    db
      .update(repositories)
      .set({ ...values, github_synced_at })
      .where(eq(repositories.id, id)),
  );
  const [first, ...rest] = updates;
  if (first) await db.batch([first, ...rest]);
}
