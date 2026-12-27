import {
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text().primaryKey(),
  name: text().notNull(),
  category: text().notNull(),
  campus: text().notNull(),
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
});

export const people = sqliteTable("people", {
  id: text().primaryKey(),
  name: text().notNull(),
});

export const repositories = sqliteTable("repositories", {
  id: text().primaryKey(),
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
  (t) => [primaryKey({ columns: [t.project_id, t.kind, t.url] })],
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

// Keep the ID after deletion so an import cannot recreate the listing.
export const managedProjects = sqliteTable("managed_projects", {
  id: text().primaryKey(),
});
