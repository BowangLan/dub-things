import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import {
  projects,
  people,
  projectPeople,
  repositories,
  projectRepositories,
  links,
} from "./schema";

export const databasePath = "data/projects.sqlite";

function groupByProject<T>(rows: { projectId: string; item: T }[]) {
  const groups = new Map<string, T[]>();
  for (const { projectId, item } of rows) {
    const group = groups.get(projectId);
    if (group) group.push(item);
    else groups.set(projectId, [item]);
  }
  return groups;
}

// Read the complete CSV snapshot in four queries, preserving source order.
export function readDirectory() {
  const db = drizzle({ connection: { source: databasePath, readonly: true } });
  try {
    const builders = groupByProject(
      db
        .select({ projectId: projectPeople.project_id, item: people })
        .from(projectPeople)
        .innerJoin(people, eq(people.id, projectPeople.person_id))
        .orderBy(sql`${projectPeople}.rowid`)
        .all(),
    );
    const repos = groupByProject(
      db
        .select({
          projectId: projectRepositories.project_id,
          item: repositories,
        })
        .from(projectRepositories)
        .innerJoin(
          repositories,
          eq(repositories.id, projectRepositories.repository_id),
        )
        .orderBy(sql`${projectRepositories}.rowid`)
        .all(),
    );
    const resources = groupByProject(
      db
        .select({
          projectId: links.project_id,
          item: { kind: links.kind, url: links.url },
        })
        .from(links)
        .orderBy(sql`rowid`)
        .all(),
    );
    return db
      .select()
      .from(projects)
      .orderBy(sql`rowid`)
      .all()
      .map((p) => ({
        ...p,
        people: builders.get(p.id) ?? [],
        repos: repos.get(p.id) ?? [],
        links: resources.get(p.id) ?? [],
      }));
  } finally {
    db.$client.close();
  }
}
