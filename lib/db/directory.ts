import {
  and,
  eq,
  getTableColumns,
  isNotNull,
  notExists,
  sql,
} from "drizzle-orm";
import { orm } from "./client";
import {
  projects,
  projectTeams,
  people,
  projectPeople,
  repositories,
  projectRepositories,
  links,
} from "./schema";

export const unclaimed = notExists(
  sql`(SELECT 1 FROM ${projectTeams} WHERE ${projectTeams.project_id} = ${projects.id})`,
);

const { revoke_code_hash, revoked, source_order, ...publicFields } =
  getTableColumns(projects);

function groupByProject<T>(rows: { projectId: string; item: T }[]) {
  const groups = new Map<string, T[]>();
  for (const { projectId, item } of rows) {
    const group = groups.get(projectId);
    if (group) group.push(item);
    else groups.set(projectId, [item]);
  }
  return groups;
}

export async function readDirectory() {
  const db = orm();
  const [builderRows, repoRows, resourceRows, listings] = await db.batch([
    db
      .select({ projectId: projectPeople.project_id, item: people })
      .from(projectPeople)
      .innerJoin(people, eq(people.id, projectPeople.person_id))
      .orderBy(sql`${projectPeople}.rowid`),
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
      .orderBy(sql`${projectRepositories}.rowid`),
    db
      .select({
        projectId: links.project_id,
        item: { kind: links.kind, url: links.url },
      })
      .from(links)
      .orderBy(sql`rowid`),
    db
      .select({
        ...publicFields,
        canRevoke:
          sql<boolean>`${revoke_code_hash} IS NOT NULL AND ${unclaimed}`.mapWith(
            Boolean,
          ),
      })
      .from(projects)
      .where(and(eq(revoked, false), isNotNull(source_order)))
      .orderBy(source_order),
  ]);
  const builders = groupByProject(builderRows);
  const repos = groupByProject(repoRows);
  const resources = groupByProject(resourceRows);
  return listings.map((p) => ({
    ...p,
    people: builders.get(p.id) ?? [],
    repos: repos.get(p.id) ?? [],
    links: resources.get(p.id) ?? [],
  }));
}
