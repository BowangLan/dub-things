import { readDirectory } from "../db/directory";
import { cache } from "react";
export type Project = Awaited<ReturnType<typeof readDirectory>>[number];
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
  } = p;
  return {
    id,
    name,
    category,
    campus,
    format,
    description,
    credits,
    people,
    date_shown,
    repo: p.repos[0]?.url,
    stars: p.repos[0]?.stars ?? -1,
  };
}

const directory = cache(async () => {
  const projects = await readDirectory();
  const byId = new Map(projects.map((p) => [p.id, p]));
  const summaries = projects.map(summarize);
  const builders = [
    ...new Map(
      projects.flatMap((p) =>
        p.people.map((person) => [person.id, person] as const),
      ),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "en"));

  return { byId, summaries, builders };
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
  const { builders, byId } = await directory();
  const builder = builders.find((b) => b.id === id);
  if (!builder) return undefined;
  return {
    ...builder,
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
