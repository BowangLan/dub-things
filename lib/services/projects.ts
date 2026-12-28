import { readDirectory } from "../db/directory";
import { cache } from "react";
export type Project = Awaited<
  ReturnType<typeof readDirectory>
>["projects"][number];
export type Summary = ReturnType<typeof summarize>;
export function summarize(p: Project) {
  const {
    id,
    name,
    category,
    campus,
    format,
    description,
    credits,
    people,
    date_shown,
    url,
  } = p;
  let latestCommit: { repo: string; timestamp: number } | undefined;
  for (const repo of p.repos) {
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
    id,
    name,
    category,
    campus,
    format,
    description,
    credits,
    people,
    date_shown,
    url,
    repo: p.repos[0]?.url,
    stars: p.repos[0]?.stars ?? -1,
  };
}

const directory = cache(async () => {
  const { projects, clubsByPerson, eventsByPerson } = await readDirectory();
  const byId = new Map(projects.map((p) => [p.id, p]));
  const summaries = projects.map(summarize);
  const builders = [
    ...new Map(
      projects.flatMap((p) =>
        p.people.map((person) => [person.id, person] as const),
      ),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "en"));

  return { byId, summaries, builders, clubsByPerson, eventsByPerson };
});
export async function listProjects() {
  return (await directory()).summaries;
}
export async function getProject(id: string) {
  return (await directory()).byId.get(id);
}
export async function listBuilders() {
  return (await directory()).builders;
}
export async function getBuilder(id: string) {
  const { builders, byId, clubsByPerson, eventsByPerson } = await directory();
  const builder = builders.find((b) => b.id === id);
  if (!builder) return undefined;
  return {
    ...builder,
    clubs: clubsByPerson.get(id) ?? [],
    events: eventsByPerson.get(id) ?? [],
    projects: [...byId.values()].filter((p) =>
      p.people.some((b) => b.id === id),
    ),
  };
}
export async function projectCounts() {
  const projects = [...(await directory()).byId.values()];
  return {
    total: projects.length,
    extra: projects.filter((p) => p.scope === "Extra").length,
  };
}

export type Connection = Project["events"][number] & {
  husky_search_url?: string | null;
};
type Entry = Pick<Project, "id" | "name">;
export type CommunityGroup = Omit<Connection, "source"> & {
  builders: Entry[];
  projects: Entry[];
};

export async function listGroups(kind: "clubs" | "events") {
  const { builders, byId, clubsByPerson, eventsByPerson } = await directory();
  const groups = new Map<string, CommunityGroup>();
  function group({ id, name, url, husky_search_url }: Connection) {
    let entry = groups.get(id);
    if (!entry) {
      entry = { id, name, url, husky_search_url, builders: [], projects: [] };
      groups.set(id, entry);
    }
    return entry;
  }

  // Only surface relationships reachable from public listings.
  const connections = kind === "clubs" ? clubsByPerson : eventsByPerson;
  for (const builder of builders) {
    for (const item of connections.get(builder.id) ?? []) {
      group(item).builders.push(builder);
    }
  }
  if (kind === "events") {
    for (const { id, name, events } of byId.values()) {
      for (const event of events) group(event).projects.push({ id, name });
    }
  }
  return [...groups.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "en"),
  );
}
