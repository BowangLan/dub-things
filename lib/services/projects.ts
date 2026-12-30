import { database } from "../db/client";
import { addDays, featureToday } from "../feature-dates";
import type { Liker } from "../db/likes";
import { readDirectory, readSummaries, readGroups } from "../db/directory";
import { cache } from "react";
export type Project = Awaited<
  ReturnType<typeof readDirectory>
>["projects"][number];
export type Summary = ReturnType<typeof summarize>;
function summarize({
  repos,
  ...project
}: Awaited<ReturnType<typeof readSummaries>>[number]) {
  let latestCommit: { repo: string; timestamp: number } | undefined;
  for (const repo of repos) {
    if (!repo.latest_commit_at) continue;
    const timestamp = Date.parse(repo.latest_commit_at);
    if (
      Number.isFinite(timestamp) &&
      (!latestCommit || timestamp > latestCommit.timestamp)
    ) {
      latestCommit = { repo: repo.id, timestamp };
    }
  }
  return {
    latestCommit,
    ...project,
    repo: repos[0]?.url,
    stars: repos[0]?.stars ?? -1,
  };
}

export async function listProjects(viewer?: Liker) {
  return (await readSummaries(viewer)).map(summarize);
}

export {
  listBuilderPage,
  projectCounts,
  communityCounts,
} from "../db/directory";

export const getProject = cache(
  async (id: string, viewer?: Liker): Promise<Project | undefined> => {
    const { projects } = await readDirectory({ projectId: id }, viewer);
    return projects[0];
  },
);

export const getBuilder = cache(async (id: string, viewer?: Liker) => {
  const { projects, clubsByPerson, eventsByPerson } = await readDirectory(
    {
      personId: id,
    },
    viewer,
  );
  const builder = projects[0]?.people.find((b) => b.id === id);
  if (!builder) return undefined;
  const today = featureToday();
  const { rows } = await database().execute({
    sql: `SELECT d.day,d.commits FROM contributor_daily d
      JOIN public_github_builders b ON b.github_id=d.author_id
      WHERE b.person_id=? AND d.day BETWEEN ? AND ?`,
    args: [id, addDays(today, -364), today],
  });
  const daily = Object.fromEntries(
    rows.map((r) => [String(r.day), Number(r.commits)]),
  );
  return {
    ...builder,
    activity: rows.length ? { today, daily } : null,
    clubs: clubsByPerson.get(id) ?? [],
    events: eventsByPerson.get(id) ?? [],
    projects,
  };
});

export type Connection = Project["events"][number] & {
  husky_search_url?: string | null;
};
type Entry = Pick<Project, "id" | "name">;
export type CommunityGroup = Omit<Connection, "source"> & {
  builders: Entry[];
  projects: Entry[];
};

export async function listGroups(kind: "clubs" | "events") {
  const { memberships, appearances } = await readGroups(kind);
  const groups = new Map<string, CommunityGroup>();
  function group({
    id,
    name,
    url,
    husky_search_url,
  }: Omit<Connection, "source">) {
    let entry = groups.get(id);
    if (!entry) {
      entry = { id, name, url, husky_search_url, builders: [], projects: [] };
      groups.set(id, entry);
    }
    return entry;
  }

  for (const { builder, group: item } of memberships)
    group(item).builders.push(builder);
  for (const { project, group: item } of appearances)
    group(item).projects.push(project);
  for (const item of groups.values())
    item.builders.sort((a, b) => a.name.localeCompare(b.name, "en"));
  return [...groups.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "en"),
  );
}
