import { projectCampuses } from "../project-campuses";
import { projectCategories } from "../project-categories";
import { sql } from "drizzle-orm";
import {
  check,
  customType,
  foreignKey,
  unique,
  uniqueIndex,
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
    updated_at: text(),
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
  latest_commit_at: text(),
  default_branch: text(),
  primary_language: text(),
  archived: integer({ mode: "boolean" }),
  github_synced_at: text(),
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
    owner: integer({ mode: "boolean" }).notNull().default(false),
    display_name: text(),
  },
  (t) => [primaryKey({ columns: [t.team_id, t.user_id] })],
);

export const teamInvites = sqliteTable(
  "team_invites",
  {
    team_id: text().notNull(),
    invited_by: text().notNull(),
    email: text().notNull(),
    expires_at: integer().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.team_id, t.email] }),
    foreignKey({
      columns: [t.team_id, t.invited_by],
      foreignColumns: [teamMembers.team_id, teamMembers.user_id],
    }).onDelete("cascade"),
  ],
);

export const projectClaims = sqliteTable(
  "project_claims",
  {
    id: text().primaryKey(),
    project_id: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    team_id: text().notNull(),
    requested_by: text().notNull(),
    email: text().notNull(),
    evidence: text().notNull(),
    declined: integer({ mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    unique().on(t.project_id, t.team_id),
    foreignKey({
      columns: [t.team_id, t.requested_by],
      foreignColumns: [teamMembers.team_id, teamMembers.user_id],
    }).onDelete("cascade"),
  ],
);

export const projectTeams = sqliteTable(
  "project_teams",
  {
    project_id: projectId(),
    team_id: teamId(),
  },
  (t) => [primaryKey({ columns: [t.project_id, t.team_id] })],
);

export const clubs = sqliteTable("clubs", {
  id: text().primaryKey(),
  name: text().notNull(),
  url: text(),
  husky_search_url: text(),
});

export const events = sqliteTable("events", {
  id: text().primaryKey(),
  name: text().notNull(),
  url: text(),
});

const eventId = () =>
  text()
    .notNull()
    .references(() => events.id, { onDelete: "cascade" });

const personId = () =>
  text()
    .notNull()
    .references(() => people.id, { onDelete: "cascade" });

export const personClubs = sqliteTable(
  "person_clubs",
  {
    person_id: personId(),
    club_id: text()
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    source_url: text(),
  },
  (t) => [primaryKey({ columns: [t.person_id, t.club_id] })],
);

export const personEvents = sqliteTable(
  "person_events",
  {
    person_id: personId(),
    event_id: eventId(),
    source_url: text(),
  },
  (t) => [primaryKey({ columns: [t.person_id, t.event_id] })],
);

export const projectEvents = sqliteTable(
  "project_events",
  {
    project_id: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    event_id: eventId(),
    source_url: text(),
  },
  (t) => [primaryKey({ columns: [t.project_id, t.event_id] })],
);

export const projectSubmissions = sqliteTable(
  "project_submissions",
  {
    id: text().primaryKey(),
    submitted_by: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    team_id: text(),
    email: text().notNull(),
    name: text().notNull(),
    description: text().notNull(),
    category: text({ enum: projectCategories }).notNull(),
    campus: text({ enum: projectCampuses }),
    format: text().notNull(),
    url: text(),
    repos: text().notNull(),
    credits: text().notNull(),
    uw_connection: text().notNull(),
    declined: integer({ mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    foreignKey({
      columns: [t.team_id, t.submitted_by],
      foreignColumns: [teamMembers.team_id, teamMembers.user_id],
    }).onDelete("cascade"),
  ],
);

export const featureRequests = sqliteTable(
  "feature_requests",
  {
    id: text().primaryKey(),
    project_id: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    team_id: text()
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    requested_by: text().references(() => users.id, { onDelete: "set null" }),
    message: text().notNull(),
    status: text({ enum: ["pending", "accepted", "denied", "withdrawn"] })
      .notNull()
      .default("pending"),
    created_at: integer()
      .notNull()
      .default(sql`(unixepoch())`),
    reviewed_at: integer(),
    reviewed_by: text(),
  },
  (t) => [
    check(
      "feature_request_status",
      sql`${t.status} IN ('pending','accepted','denied','withdrawn')`,
    ),
    uniqueIndex("pending_feature_request")
      .on(t.project_id)
      .where(sql`${t.status}='pending'`),
  ],
);

export const featuredProjects = sqliteTable(
  "featured_projects",
  {
    date: text().notNull(),
    project_id: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    source: text({ enum: ["manual", "auto", "request"] }).notNull(),
    request_id: text().references(() => featureRequests.id, {
      onDelete: "set null",
    }),
    created_by: text().notNull(),
    created_at: integer()
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    primaryKey({ columns: [t.date, t.project_id] }),
    unique().on(t.date, t.position),
    check("feature_position", sql`${t.position}>0`),
    check("feature_source", sql`${t.source} IN ('manual','auto','request')`),
    check("feature_date", sql`date(${t.date}, '+0 days') IS ${t.date}`),
  ],
);
