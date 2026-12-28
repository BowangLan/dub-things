import { projectCampuses } from "../project-campuses";
import { projectCategories } from "../project-categories";
import { sql } from "drizzle-orm";
import {
  check,
  customType,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const projects = sqliteTable(
  "projects",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    category: text({ enum: projectCategories }).notNull(),
    campus: text({ enum: projectCampuses }),
    format: text().notNull(),
    description: text().notNull(),
    credits: text().notNull(),
    url: text(),
    date_shown: text().notNull(),
    date_basis: text().notNull(),
    scope: text().notNull(),
    evidence_group: text().notNull(),
    evidence_type: text().notNull(),
    traction: text().notNull(),
    confidence: text().notNull(),
    score: integer().notNull(),
    source_order: integer(),
    revoked: integer({ mode: "boolean" }).notNull().default(false),
    revoke_code_hash: text(),
  },
  (t) => [
    check(
      "projects_campus",
      sql`${t.campus} IN ${projectCampuses}`.inlineParams(),
    ),
    check("projects_score_range", sql`${t.score} BETWEEN 0 AND 10`),
    check("projects_revoked_boolean", sql`${t.revoked} IN (0, 1)`),
  ],
);

export const people = sqliteTable("people", {
  id: text().primaryKey(),
  name: text().notNull(),
});

const repositoryId = customType<{ data: string }>({
  dataType: () => "text COLLATE NOCASE",
});

export const repositories = sqliteTable("repositories", {
  id: repositoryId().primaryKey(),
  url: text().notNull(),
  license: text(),
  stars: integer(),
  forks: integer(),
  created: text(),
});

const projectId = () =>
  text()
    .notNull()
    .references(() => projects.id);

export const projectPeople = sqliteTable(
  "project_people",
  {
    project_id: projectId(),
    person_id: text()
      .notNull()
      .references(() => people.id),
  },
  (t) => [primaryKey({ columns: [t.project_id, t.person_id] })],
);

export const projectRepositories = sqliteTable(
  "project_repositories",
  {
    project_id: projectId(),
    repository_id: text()
      .notNull()
      .references(() => repositories.id),
  },
  (t) => [primaryKey({ columns: [t.project_id, t.repository_id] })],
);

export const links = sqliteTable(
  "links",
  {
    project_id: projectId(),
    kind: text({ enum: ["profile", "source", "unavailable"] }).notNull(),
    url: text().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.project_id, t.kind, t.url] }),
    check("links_kind", sql`${t.kind} IN ('profile', 'source', 'unavailable')`),
  ],
);

export const users = sqliteTable("users", {
  id: text().primaryKey(), // Clerk user ID
});

export const teams = sqliteTable("teams", {
  id: text().primaryKey(),
  name: text().notNull(),
});

const teamId = () =>
  text()
    .notNull()
    .references(() => teams.id);

export const teamMembers = sqliteTable(
  "team_members",
  {
    team_id: teamId(),
    user_id: text()
      .notNull()
      .references(() => users.id),
  },
  (t) => [primaryKey({ columns: [t.team_id, t.user_id] })],
);

export const projectTeams = sqliteTable(
  "project_teams",
  {
    project_id: projectId(),
    team_id: teamId(),
  },
  (t) => [primaryKey({ columns: [t.project_id, t.team_id] })],
);
