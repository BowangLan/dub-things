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
