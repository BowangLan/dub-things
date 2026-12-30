import type { Client, InStatement } from "@libsql/client";
import type { RepositoryStats } from "../github/repositories";
import { featureToday } from "../feature-dates";
import { accountStatements, type AccountPlan } from "./github-accounts";
import { activityStatements } from "./activity-sync";

export async function repositoryHeads(client: Client) {
  const { rows } =
    await client.execute(`SELECT r.id, a.head_sha FROM repositories r
    LEFT JOIN repository_activity a ON r.id = a.repository_id ORDER BY r.id`);
  const heads = new Map<string, string>();
  for (const row of rows)
    if (row.head_sha) heads.set(String(row.id), String(row.head_sha));
  return { ids: rows.map((row) => String(row.id)), heads };
}

export async function saveRepositoryStats(
  client: Client,
  stats: RepositoryStats[],
  now = new Date(),
  plan?: AccountPlan,
) {
  const synced = now.toISOString();
  const profiles = plan ? accountStatements(plan, synced) : [];
  if (!stats.length) {
    if (!plan?.accounts.length) return;
    const { rows } = await client.execute(
      "SELECT synced_at FROM activity_summary WHERE id=1",
    );
    const last = rows[0]?.synced_at;
    await client.batch(
      [...profiles, ...(last ? activityStatements(String(last)) : [])],
      "write",
    );
    return;
  }
  const today = featureToday(now);
  const changed = stats.filter((r) => r.changed);
  const commits = new Map(
    stats.flatMap((r) => r.commits.map((c) => [c.sha, c] as const)),
  );
  const authors = new Map(
    [...commits.values()].flatMap((c) =>
      c.author ? [[c.author.id, c.author] as const] : [],
    ),
  );
  // Stage immutable history in bounded requests. No new commit is visible until
  // its branch membership and materialized results are published below.
  const records = [...commits.values()].map(
    ({ sha, date, message, author }) => [
      sha,
      date,
      featureToday(new Date(date)),
      message,
      author?.id ?? null,
    ],
  );
  for (let i = 0; i < records.length; i += 500) {
    const batch: InStatement[] = [];
    if (!i)
      batch.push({
        sql: `INSERT INTO github_accounts(id,login,avatar_url)
        SELECT value->>'$.id',value->>'$.login',value->>'$.avatarUrl' FROM json_each(?) WHERE true
        ON CONFLICT(id) DO UPDATE SET login=excluded.login,avatar_url=excluded.avatar_url`,
        args: [JSON.stringify([...authors.values()])],
      });
    batch.push({
      sql: `INSERT INTO github_commits(sha,committed_at,day,message,author_id)
        SELECT value->>0,value->>1,value->>2,value->>3,value->>4 FROM json_each(?) WHERE true
        ON CONFLICT(sha) DO UPDATE SET author_id=excluded.author_id WHERE author_id IS NOT excluded.author_id`,
      args: [JSON.stringify(records.slice(i, i + 500))],
    });
    await client.batch(batch, "write");
  }
  const membership = JSON.stringify(
    changed.map((r) => [r.id, r.commits.map((c) => c.sha)]),
  );
  const changedIds = JSON.stringify(changed.map((r) => r.id));
  const updates: InStatement[] = stats.map((r) => ({
    sql: `UPDATE repositories SET stars=?, forks=?, latest_commit_at=?, default_branch=?,
      primary_language=?, archived=?, github_synced_at=? WHERE id=?`,
    args: [
      r.stars,
      r.forks,
      r.latest_commit_at,
      r.default_branch,
      r.primary_language,
      r.archived,
      synced,
      r.id,
    ],
  }));
  await client.batch(
    [
      ...profiles,
      ...updates,
      {
        sql: `UPDATE repository_commits SET on_branch=0 WHERE repository_id IN (SELECT value FROM json_each(?))`,
        args: [changedIds],
      },
      {
        sql: `INSERT INTO repository_commits(repository_id,sha,on_branch)
      SELECT r.value->>0,c.value,1 FROM json_each(?) r,json_each(r.value->1) c WHERE true
      ON CONFLICT(repository_id,sha) DO UPDATE SET on_branch=1`,
        args: [membership],
      },
      {
        sql: `INSERT INTO repository_activity(repository_id,head_sha,commits)
      SELECT value->>0,value->>1,value->2 FROM json_each(?) WHERE true
      ON CONFLICT(repository_id) DO UPDATE SET head_sha=excluded.head_sha,commits=excluded.commits`,
        args: [
          JSON.stringify(
            changed.map((r) => [
              r.id,
              r.commits[0]?.sha ?? null,
              r.commits.slice(0, 5).map(({ author, ...c }) => ({
                ...c,
                login: author?.login ?? null,
              })),
            ]),
          ),
        ],
      },
      {
        sql: `UPDATE repository_daily SET commits=0 WHERE repository_id IN (SELECT value FROM json_each(?))`,
        args: [changedIds],
      },
      {
        sql: `INSERT INTO repository_daily(repository_id,day,commits)
      SELECT rc.repository_id,c.day,count(*) FROM repository_commits rc JOIN github_commits c USING(sha)
      WHERE rc.on_branch=1 AND rc.repository_id IN (SELECT value FROM json_each(?))
      GROUP BY rc.repository_id,c.day ON CONFLICT(repository_id,day) DO UPDATE SET commits=excluded.commits`,
        args: [changedIds],
      },
      {
        sql: `INSERT INTO repository_daily(repository_id,day,stars,forks)
      SELECT id,?,stars,forks FROM repositories WHERE github_synced_at=?
      ON CONFLICT(repository_id,day) DO UPDATE SET stars=excluded.stars,forks=excluded.forks`,
        args: [today, synced],
      },
      ...activityStatements(synced),
    ],
    "write",
  );
}
