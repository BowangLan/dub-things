import type { readActivity } from "../db/directory";
import { addDays, featureToday } from "../feature-dates";
import type { GitHubCommit } from "../github/repositories";

type Row = Awaited<ReturnType<typeof readActivity>>[number];
type Change = GitHubCommit & { repo: string };
type ProjectActivity = Pick<Row, "id" | "name" | "category"> & {
  latest: Change;
  recent: Change[];
};

export function projectActivity(rows: Row[], today = featureToday()) {
  const days = Array.from({ length: 30 }, (_, i) => ({
    date: addDays(today, i - 29),
    count: 0,
  }));
  const calendar = new Map(days.map((day) => [day.date, day]));
  const authors = new Map<string, number>();
  const projects = new Map<string, ProjectActivity>();
  const counted = new Set<string>();
  let synced: string | null = null;

  for (const {
    id,
    name,
    category,
    repo,
    date,
    commits,
    synced: time,
  } of rows) {
    if (!date) continue;
    if (time && (!synced || time > synced)) synced = time;
    // Older syncs have a tip timestamp but no commit details yet.
    const tip =
      commits?.[0]?.date === date
        ? commits[0]
        : { date, sha: "", login: null, message: "" };
    const latest = { ...tip, repo };
    let project = projects.get(id);
    if (!project) {
      project = { id, name, category, latest, recent: [] };
      projects.set(id, project);
    }
    if (date > project.latest.date) project.latest = latest;
    for (const commit of commits ?? []) {
      const day = calendar.get(featureToday(new Date(commit.date)));
      if (!day) continue;
      project.recent.push({ ...commit, repo });
      // Linked projects can share a repository, and forks can share history.
      if (counted.has(commit.sha)) continue;
      counted.add(commit.sha);
      day.count++;
      if (commit.login && !commit.login.endsWith("[bot]")) {
        authors.set(commit.login, (authors.get(commit.login) ?? 0) + 1);
      }
    }
  }
  const updates = [...projects.values()].sort((a, b) =>
    b.latest.date.localeCompare(a.latest.date),
  );
  for (const project of updates) {
    project.recent = [
      ...new Map(project.recent.map((c) => [c.sha, c])).values(),
    ].sort((a, b) => b.date.localeCompare(a.date));
  }
  const active = updates.filter((p) => p.recent.length);
  const topProjects = active
    .map(({ id, name, category, recent }) => ({
      id,
      name,
      category,
      count: recent.length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const contributors = [...authors]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .slice(0, 5);
  const feed = updates.map(({ recent, ...project }) => ({
    ...project,
    count: recent.length,
    more: recent.filter((c) => c.sha !== project.latest.sha).slice(0, 4),
  }));
  return {
    updates: feed,
    synced,
    today,
    stats: {
      days,
      contributors,
      topProjects,
      total: counted.size,
      active: active.length,
    },
  };
}

export type Activity = ReturnType<typeof projectActivity>;
export type Update = Activity["updates"][number];
