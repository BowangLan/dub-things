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
  clubs,
  events,
  personClubs,
  personEvents,
  projectEvents,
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

const publicListing = and(eq(revoked, false), isNotNull(source_order));

export function publicProjectIds() {
  return orm().select({ id: projects.id }).from(projects).where(publicListing);
}

export async function projectPreview(id: string) {
  return orm()
    .select({
      name: projects.name,
      category: projects.category,
      campus: projects.campus,
    })
    .from(projects)
    .where(and(publicListing, eq(projects.id, id)))
    .get();
}

function groupByOwner<T>(rows: { ownerId: string; item: T }[]) {
  const groups = new Map<string, T[]>();
  for (const { ownerId, item } of rows) {
    const group = groups.get(ownerId);
    if (group) group.push(item);
    else groups.set(ownerId, [item]);
  }
  return groups;
}

export async function readDirectory() {
  const db = orm();
  const [
    builderRows,
    repoRows,
    resourceRows,
    clubRows,
    attendanceRows,
    eventRows,
    listings,
  ] = await db.batch([
    db
      .select({ ownerId: projectPeople.project_id, item: people })
      .from(projectPeople)
      .innerJoin(people, eq(people.id, projectPeople.person_id))
      .orderBy(sql`${projectPeople}.rowid`),
    db
      .select({
        ownerId: projectRepositories.project_id,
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
        ownerId: links.project_id,
        item: { kind: links.kind, url: links.url },
      })
      .from(links)
      .orderBy(sql`rowid`),
    db
      .select({
        ownerId: personClubs.person_id,
        item: { ...getTableColumns(clubs), source: personClubs.source_url },
      })
      .from(personClubs)
      .innerJoin(clubs, eq(clubs.id, personClubs.club_id))
      .orderBy(clubs.name),
    db
      .select({
        ownerId: personEvents.person_id,
        item: { ...getTableColumns(events), source: personEvents.source_url },
      })
      .from(personEvents)
      .innerJoin(events, eq(events.id, personEvents.event_id))
      .orderBy(events.name),
    db
      .select({
        ownerId: projectEvents.project_id,
        item: { ...getTableColumns(events), source: projectEvents.source_url },
      })
      .from(projectEvents)
      .innerJoin(events, eq(events.id, projectEvents.event_id))
      .orderBy(events.name),
    db
      .select({
        ...publicFields,
        isUnclaimed: sql<boolean>`${unclaimed}`.mapWith(Boolean),
        hasCode: sql<boolean>`${revoke_code_hash} IS NOT NULL`.mapWith(Boolean),
      })
      .from(projects)
      .where(publicListing)
      .orderBy(source_order),
  ]);
  const builders = groupByOwner(builderRows);
  const repos = groupByOwner(repoRows);
  const resources = groupByOwner(resourceRows);
  const appearances = groupByOwner(eventRows);
  return {
    clubsByPerson: groupByOwner(clubRows),
    eventsByPerson: groupByOwner(attendanceRows),
    projects: listings.map(({ isUnclaimed, hasCode, ...p }) => ({
      ...p,
      claimed: !isUnclaimed,
      canRevoke: isUnclaimed && hasCode,
      events: appearances.get(p.id) ?? [],
      people: builders.get(p.id) ?? [],
      repos: repos.get(p.id) ?? [],
      links: resources.get(p.id) ?? [],
    })),
  };
}
