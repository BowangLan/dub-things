import {
  and,
  count,
  countDistinct,
  inArray,
  type SQLWrapper,
  eq,
  getTableColumns,
  isNotNull,
  notExists,
  ne,
  sql,
} from "drizzle-orm";
import { builderPageSize } from "../builder-pagination";
import type { Liker } from "./likes";
import { orm } from "./client";
import {
  projects,
  projectLikes,
  featuredProjects,
  projectTeams,
  clubs,
  events,
  personClubs,
  personEvents,
  projectEvents,
  people,
  githubAccounts,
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

export async function featuredIds(date: string) {
  const rows = await orm()
    .select({ id: projects.id })
    .from(featuredProjects)
    .innerJoin(projects, eq(projects.id, featuredProjects.project_id))
    .where(and(publicListing, eq(featuredProjects.date, date)))
    .orderBy(featuredProjects.position);
  return rows.map((row) => row.id);
}

export function publicProjectIds() {
  return orm().select({ id: projects.id }).from(projects).where(publicListing);
}

export function relatedProjects(id: string) {
  const db = orm();
  const category = db
    .select({ category: projects.category })
    .from(projects)
    .where(eq(projects.id, id));
  // Wrap around in ID order so every listing has inbound links in its category.
  return db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(
      and(
        publicListing,
        ne(projects.id, id),
        inArray(projects.category, category),
      ),
    )
    .orderBy(sql`${projects.id} < ${id}`, projects.id)
    .limit(3);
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

export async function projectCounts() {
  const [counts] = await orm()
    .select({
      total: count(),
      extra: count(sql`case when ${projects.scope} = 'Extra' then 1 end`),
    })
    .from(projects)
    .where(publicListing);
  return counts;
}

const builderFields = {
  id: people.id,
  name: people.name,
  github_profile_url: people.github_profile_url,
  linkedin_url: people.linkedin_url,
  website_url: people.website_url,
  avatar_url: githubAccounts.avatar_url,
};

// SQLite lower() only folds ASCII. Include both cases of accented letters
// in the name pattern and keep user-entered glob metacharacters literal.
function builderNamePattern(term: string) {
  const pattern = Array.from(term.toLowerCase(), (letter) => {
    if ("[*?".includes(letter)) return `[${letter}]`;
    if (letter.charCodeAt(0) < 128) return letter;
    const upper = letter.toUpperCase();
    return upper === letter || Array.from(upper).length !== 1
      ? letter
      : `[${letter}${upper}]`;
  });
  return `*${pattern.join("")}*`;
}

function publicBuilderFilter(query = "") {
  const publicIds = orm()
    .select({ id: projectPeople.person_id })
    .from(projectPeople)
    .innerJoin(projects, eq(projects.id, projectPeople.project_id))
    .where(publicListing);
  const normalized = query.trim().replace(/^@/, "");
  const term = sql`lower(${normalized})`;
  return and(
    inArray(people.id, publicIds),
    normalized
      ? sql`(lower(${people.name}) GLOB ${builderNamePattern(normalized)}
          OR instr(lower(substr(${people.github_profile_url}, length('https://github.com/') + 1)), ${term})
          OR instr(lower(rtrim(substr(${people.linkedin_url}, length('https://www.linkedin.com/in/') + 1), '/')), ${term}))`
      : undefined,
  );
}

function publicBuilders(filter = publicBuilderFilter()) {
  return orm()
    .select(builderFields)
    .from(people)
    .leftJoin(githubAccounts, eq(people.github_id, githubAccounts.id))
    .where(filter);
}

export async function listBuilderPage({
  query,
  offset,
}: {
  query: string;
  offset: number;
}) {
  const db = orm();
  const filter = publicBuilderFilter(query);
  const [[{ total }], rows] = await db.batch([
    db.select({ total: count() }).from(people).where(filter),
    publicBuilders(filter)
      .orderBy(sql`${people.name} COLLATE NOCASE`, people.id)
      .limit(builderPageSize)
      .offset(offset),
  ]);
  const next = offset + rows.length;
  return { people: rows, total, nextOffset: next < total ? next : null };
}

export async function communityCounts() {
  const db = orm();
  const builders = publicBuilders().as("builders");
  const ids = db.select({ id: builders.id }).from(builders);
  const publicEvents = db
    .select({ id: personEvents.event_id })
    .from(personEvents)
    .where(inArray(personEvents.person_id, ids))
    .union(
      db
        .select({ id: projectEvents.event_id })
        .from(projectEvents)
        .where(inArray(projectEvents.project_id, publicProjectIds())),
    )
    .as("public_events");
  const [[builderCount], [clubCount], [eventCount]] = await db.batch([
    db.select({ value: count() }).from(builders),
    db
      .select({ value: countDistinct(personClubs.club_id) })
      .from(personClubs)
      .where(inArray(personClubs.person_id, ids)),
    db.select({ value: count() }).from(publicEvents),
  ]);
  return {
    builders: builderCount.value,
    clubs: clubCount.value,
    events: eventCount.value,
  };
}

export async function readGroups(kind: "clubs" | "events") {
  const db = orm();
  const builder = publicBuilders().as("builder");
  const entry = { id: builder.id, name: builder.name };
  if (kind === "clubs") {
    const memberships = await db
      .select({ builder: entry, group: clubs })
      .from(personClubs)
      .innerJoin(builder, eq(builder.id, personClubs.person_id))
      .innerJoin(clubs, eq(clubs.id, personClubs.club_id));
    return { memberships, appearances: [] };
  }
  const [memberships, appearances] = await db.batch([
    db
      .select({ builder: entry, group: events })
      .from(personEvents)
      .innerJoin(builder, eq(builder.id, personEvents.person_id))
      .innerJoin(events, eq(events.id, personEvents.event_id)),
    db
      .select({
        project: { id: projects.id, name: projects.name },
        group: events,
      })
      .from(projectEvents)
      .innerJoin(projects, eq(projects.id, projectEvents.project_id))
      .innerJoin(events, eq(events.id, projectEvents.event_id))
      .where(publicListing)
      .orderBy(source_order),
  ]);
  return { memberships, appearances };
}

function likeFields(viewer?: Liker) {
  const forProject = eq(projectLikes.project_id, projects.id);
  const mine =
    viewer?.userId != null
      ? eq(projectLikes.user_id, viewer.userId)
      : viewer && eq(projectLikes.anonymous_id, viewer.anonymousId);
  return {
    likeCount: sql<number>`(SELECT count(*) FROM ${projectLikes} WHERE ${forProject})`,
    liked: (mine
      ? sql<boolean>`EXISTS (SELECT 1 FROM ${projectLikes} WHERE ${forProject} AND ${mine})`
      : sql<boolean>`false`
    ).mapWith(Boolean),
  };
}

export async function readSummaries(viewer?: Liker) {
  const db = orm();
  const [listings, repoRows] = await db.batch([
    db
      .select({
        id: projects.id,
        name: projects.name,
        category: projects.category,
        campus: projects.campus,
        platforms: projects.platforms,
        description: projects.description,
        credits: projects.credits,
        ...likeFields(viewer),
        date_shown: projects.date_shown,
        url: projects.url,
      })
      .from(projects)
      .where(publicListing)
      .orderBy(source_order),
    db
      .select({
        ownerId: projectRepositories.project_id,
        item: {
          id: repositories.id,
          url: repositories.url,
          stars: repositories.stars,
          latest_commit_at: repositories.latest_commit_at,
        },
      })
      .from(projectRepositories)
      .innerJoin(
        repositories,
        eq(repositories.id, projectRepositories.repository_id),
      )
      .where(inArray(projectRepositories.project_id, publicProjectIds()))
      .orderBy(sql`${projectRepositories}.rowid`),
  ]);
  const repos = groupByOwner(repoRows);
  return listings.map((p) => ({ ...p, repos: repos.get(p.id) ?? [] }));
}

type Scope = { projectId: string } | { personId: string };

export async function readDirectory(scope?: Scope, viewer?: Liker) {
  const db = orm();
  const matchesProject = (column: SQLWrapper) => {
    if (!scope) return;
    if ("projectId" in scope) return eq(column, scope.projectId);
    return inArray(
      column,
      db
        .select({ id: projectPeople.project_id })
        .from(projectPeople)
        .where(eq(projectPeople.person_id, scope.personId)),
    );
  };
  const matchesPerson = (column: SQLWrapper) => {
    if (!scope) return;
    return "personId" in scope ? eq(column, scope.personId) : sql`false`;
  };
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
      .select({ ownerId: projectPeople.project_id, item: builderFields })
      .from(projectPeople)
      .innerJoin(people, eq(people.id, projectPeople.person_id))
      .leftJoin(githubAccounts, eq(people.github_id, githubAccounts.id))
      .where(matchesProject(projectPeople.project_id))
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
      .where(matchesProject(projectRepositories.project_id))
      .orderBy(sql`${projectRepositories}.rowid`),
    db
      .select({
        ownerId: links.project_id,
        item: { kind: links.kind, url: links.url },
      })
      .from(links)
      .where(matchesProject(links.project_id))
      .orderBy(sql`rowid`),
    db
      .select({
        ownerId: personClubs.person_id,
        item: { ...getTableColumns(clubs), source: personClubs.source_url },
      })
      .from(personClubs)
      .innerJoin(clubs, eq(clubs.id, personClubs.club_id))
      .where(matchesPerson(personClubs.person_id))
      .orderBy(clubs.name),
    db
      .select({
        ownerId: personEvents.person_id,
        item: { ...getTableColumns(events), source: personEvents.source_url },
      })
      .from(personEvents)
      .innerJoin(events, eq(events.id, personEvents.event_id))
      .where(matchesPerson(personEvents.person_id))
      .orderBy(events.name),
    db
      .select({
        ownerId: projectEvents.project_id,
        item: { ...getTableColumns(events), source: projectEvents.source_url },
      })
      .from(projectEvents)
      .innerJoin(events, eq(events.id, projectEvents.event_id))
      .where(matchesProject(projectEvents.project_id))
      .orderBy(events.name),
    db
      .select({
        ...publicFields,
        ...likeFields(viewer),
        isUnclaimed: sql<boolean>`${unclaimed}`.mapWith(Boolean),
        hasCode: sql<boolean>`${revoke_code_hash} IS NOT NULL`.mapWith(Boolean),
      })
      .from(projects)
      .where(and(publicListing, matchesProject(projects.id)))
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
