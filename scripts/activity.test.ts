import { expect, test } from "bun:test";
import { projectActivity } from "../lib/services/activity";

test("Seattle days, shared history, multiple repos and unlinked authors", () => {
  const tip = {
    sha: "abc",
    message: "Change",
    login: "alex",
    date: "2026-12-30T07:00:00Z",
  };
  const row = {
    id: "sample",
    name: "Sample",
    repo: "org/repo",
    date: tip.date,
    category: "Housing" as const,
    synced: null,
    commits: [
      tip,
      { ...tip, sha: "other", date: "2026-12-01T08:00:00Z" },
      { ...tip, sha: "old", date: "2026-12-01T07:59:59Z" },
      { ...tip, sha: "bot", login: "actions[bot]" },
      { ...tip, sha: "unknown", login: null },
    ],
  };
  const next = {
    ...tip,
    sha: "new",
    date: "2026-12-30T10:00:00Z",
    login: "sam",
  };
  const { updates, stats } = projectActivity(
    [
      row,
      { ...row, id: "shared" },
      { ...row, repo: "org/new", date: next.date, commits: [next, tip] },
    ],
    "2026-12-30",
  );
  expect(updates.map((p) => p.latest.repo)).toEqual(["org/new", "org/repo"]);
  expect(stats.days[0]).toEqual({ date: "2026-12-01", count: 1 });
  expect(stats.days[29].count).toBe(1);
  expect(stats.total).toBe(5);
  expect(stats.contributors).toEqual([
    ["alex", 2],
    ["sam", 1],
  ]);
  expect(stats.topProjects.map((p) => p.count)).toEqual([5, 4]);
  expect(updates[0].more).toHaveLength(4);
});
