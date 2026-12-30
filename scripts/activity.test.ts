import { createClient, type Client } from "@libsql/client";
import { expect, test, beforeEach, afterEach } from "bun:test";
import { seedDirectory } from "./fixtures.mjs";
import { activityPage } from "../lib/services/activity";
import { saveRepositoryStats } from "../lib/db/repositories";
import type { RepositoryStats } from "../lib/github/repositories";

let db: Client;
beforeEach(async () => {
  db = createClient({ url: "file::memory:" });
  await seedDirectory(db);
});
afterEach(() => db.close());

const now = new Date("2026-12-30T20:00:00Z");
const author = {
  id: "user1",
  login: "alex",
  avatarUrl: "https://avatars.githubusercontent.com/u/1",
};
const tip = {
  sha: "abc",
  message: "Change",
  author,
  date: "2026-12-30T07:00:00Z",
};
const row: RepositoryStats = {
  id: "example/sample",
  changed: true,
  stars: 12,
  forks: 2,
  archived: false,
  primary_language: null,
  default_branch: "main",
  latest_commit_at: tip.date,
  commits: [
    tip,
    { ...tip, sha: "other", date: "2026-12-01T08:00:00Z" },
    { ...tip, sha: "old", date: "2026-12-01T07:59:59Z" },
    {
      ...tip,
      sha: "bot",
      author: { ...author, id: "2", login: "actions[bot]" },
    },
    { ...tip, sha: "unknown", author: null },
  ],
};

test("Seattle windows and unique authors deduplicate shared branches and forks", async () => {
  await db.executeMultiple(`
    INSERT INTO repositories(id,url) VALUES ('org/new','https://github.com/org/new');
    INSERT INTO project_repositories VALUES ('sample-2','example/sample'), ('sample-1','org/new');
  `);
  const next = {
    ...tip,
    sha: "new",
    date: "2026-12-30T10:00:00Z",
    author: { ...author, id: "3", login: "sammy" },
  };
  await saveRepositoryStats(
    db,
    [
      row,
      {
        ...row,
        id: "org/new",
        latest_commit_at: next.date,
        commits: [next, tip],
      },
    ],
    now,
  );
  const { commits, stats } = await activityPage(db);
  expect(commits).toHaveLength(6);
  expect(commits[0]).toMatchObject({
    repo: "org/new",
    login: "sammy",
    sha: "new",
  });
  expect(commits.filter((c) => c.sha === "abc")).toHaveLength(1);
  expect(stats!.dailyAuthors["2026-12-29"]).toBe(1);
  expect(stats!.dailyProjects["2026-12-29"]).toBe(2);
  expect(stats!.windows[30].previous).toEqual({
    total: 1,
    active: 2,
    unique: 1,
  });
  expect(stats!.daily["2026-12-01"]).toBe(1);
  expect(stats!.daily["2026-12-30"]).toBe(1);
  expect(stats!.windows[7].total).toBe(4);
  expect(stats!.windows[90].total).toBe(6);
  expect(stats!.windows[30]).toMatchObject({
    total: 5,
    active: 2,
    unique: 2,
    contributors: [
      { login: "alex", count: 2, days: 2, projects: 2 },
      { login: "sammy", count: 1 },
    ],
  });
  expect(stats!.windows[30].topProjects.map((p) => p.count)).toEqual([5, 4]);
  expect(stats!.windows[30].topProjects[0]).toMatchObject({
    days: 3,
    people: 2,
  });
  expect((await activityPage(db, "sammy")).commits).toHaveLength(1);
  expect((await activityPage(db, "org/new")).commits).toHaveLength(2);
  expect(
    (await db.execute("SELECT sum(commits) AS n FROM contributor_daily"))
      .rows[0].n,
  ).toBe(4);
});

test("only observed star deltas qualify and same-day sync updates snapshots in place", async () => {
  await saveRepositoryStats(db, [row], new Date("2026-11-30T20:00:00Z"));
  await saveRepositoryStats(
    db,
    [{ ...row, stars: 18 }],
    new Date("2026-12-23T20:00:00Z"),
  );
  await saveRepositoryStats(db, [{ ...row, stars: 20 }], now);
  await saveRepositoryStats(db, [{ ...row, stars: 21, changed: false }], now);
  const { stats } = await activityPage(db);
  expect(stats!.growth[7]).toMatchObject([{ id: "sample-1", count: 3 }]);
  expect(stats!.growth[30]).toMatchObject([{ id: "sample-1", count: 9 }]);
  const daily = await db.execute(
    "SELECT count(stars) AS observations,sum(commits) as n,max(forks) AS forks FROM repository_daily",
  );
  expect(daily.rows[0]).toMatchObject({ observations: 3, n: 5, forks: 2 });
});

test("tied cursors, searches, cache invalidation and revocation", async () => {
  await db.execute(
    "INSERT INTO project_repositories SELECT id,'example/sample' FROM projects WHERE id != 'sample-1'",
  );
  await saveRepositoryStats(
    db,
    [
      {
        ...row,
        commits: Array.from({ length: 40 }, (_, i) => ({
          ...tip,
          sha: String(i),
        })),
      },
    ],
    now,
  );
  const first = await activityPage(db);
  expect(first.stats!.growth[7]).toBeNull();
  expect(first.commits).toHaveLength(12);
  expect(await activityPage(db)).toBe(first);
  const ids = first.commits.map((p) => p.sha);
  let cursor = first.cursor;
  while (cursor) {
    const page = await activityPage(db, "", cursor);
    expect(page.stats).toBeNull();
    ids.push(...page.commits.map((p) => p.sha));
    cursor = page.cursor;
  }
  expect(new Set(ids).size).toBe(40);
  expect(ids).toHaveLength(40);
  expect((await activityPage(db, "Sample 02")).commits[0].name).toBe(
    "Sample 02",
  );
  expect(
    (await activityPage(db, "Sample 02", first.cursor)).commits[0].sha,
  ).toBe(ids[12]);
  await db.execute("UPDATE projects SET revoked=1");
  const hidden = await activityPage(db);
  expect(hidden.commits).toHaveLength(0);
  expect(hidden.stats).toBeNull();
  await saveRepositoryStats(db, [row], now);
  expect((await activityPage(db)).stats!.windows[30].total).toBe(0);
});
