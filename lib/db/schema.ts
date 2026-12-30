import type { ProjectPlatform } from "../project-platforms";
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
  index,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const projects = sqliteTable(
  "projects",
  {
    /** Unique key used in project URLs and related tables, e.g. "course-map". */
    id: text().primaryKey(),
    /** Public project title, e.g. "Course Map". */
    name: text().notNull(),
    /** Directory topic that describes the project's purpose, e.g. "Degree planning". */
    category: text({ enum: projectCategories }).notNull(),
    /** UW campus of origin, e.g. "Bothell", or null if unknown. */
    campus: text({ enum: projectCampuses }),
    /** Platforms where people can use the project. */
    platforms: text({ mode: "json" }).$type<ProjectPlatform[]>().notNull(),
    /** Public summary of what the project does, e.g. "Explore course prerequisites." */
    description: text().notNull(),
    /**
     * Public attribution, e.g. "Alex and the UW Coding Club". Builder profiles link
     * separately through project_people.
     */
    credits: text().notNull(),
    /** Primary project link, e.g. "https://example.org/course-map", or null if unavailable. */
    url: text(),
    /**
     * Date displayed and used for newest-first sorting, e.g. "2026-07" if only the month
     * is known.
     */
    date_shown: text().notNull(),
    /** Event that date_shown refers to, e.g. "Repo created", "Reddit post", or "Listed". */
    date_basis: text().notNull(),
    /**
     * "Main" for the core collection or "Extra" for related work, earlier projects, or
     * uncertain dates.
     */
    scope: text().notNull(),
    /** Broad source or reason for inclusion, e.g. "Repository" or "Earlier work". */
    evidence_group: text().notNull(),
    /**
     * Kind of evidence available, e.g. "Counts" for user totals or "Source only" for code
     * alone.
     */
    evidence_type: text().notNull(),
    /** Snapshot of adoption or engagement, e.g. "The Chrome store showed 210 users." */
    traction: text().notNull(),
    /**
     * Confidence recorded for the research assessment, e.g. "High". New approvals start
     * with an empty string.
     */
    confidence: text().notNull(),
    /** Research score out of 10, e.g. 7. New approvals also use 0 for unassessed projects. */
    score: integer().notNull(),
    /**
     * Position in the original collection, e.g. 0 for the first entry. New approvals
     * append to the end. Null excludes the project from public listings.
     */
    source_order: integer(),
    /**
     * Whether the listing was taken down. For example, true hides it while preserving the
     * row.
     */
    revoked: integer({ mode: "boolean" }).notNull().default(false),
    /**
     * Argon2id hash of an unclaimed project's takedown code, e.g. "$argon2id$…", or null
     * when no code is active.
     */
    revoke_code_hash: text(),
    /**
     * UTC time of the last edit to core listing details, e.g. "2026-07-01T15:30:00Z".
     * Null until the trigger records a change.
     */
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

export const people = sqliteTable(
  "people",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    linkedin_url: text(),
    github_profile_url: text(),
    github_id: text().references(() => githubAccounts.id),
    website_url: text(),
  },
  (t) => [
    uniqueIndex("people_github_id_unique").on(t.github_id),
    uniqueIndex("people_linkedin_url_unique").on(
      sql`rtrim(replace(lower(${t.linkedin_url}), 'https://www.', 'https://'), '/')`,
    ),
    uniqueIndex("people_github_profile_url_unique").on(
      sql`rtrim(replace(lower(${t.github_profile_url}), 'https://www.', 'https://'), '/')`,
    ),
  ],
);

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

export const githubAccounts = sqliteTable("github_accounts", {
  id: text().primaryKey(),
  login: text().notNull(),
  avatar_url: text().notNull(),
  name: text(),
  bio: text(),
  location: text(),
  followers: integer(),
  following: integer(),
  public_repos: integer(),
  profile_synced_at: text(),
});

export const githubCommits = sqliteTable(
  "github_commits",
  {
    sha: text().primaryKey(),
    committed_at: text().notNull(),
    day: text().notNull(),
    message: text().notNull(),
    author_id: text().references(() => githubAccounts.id),
  },
  (t) => [
    index("github_commit_day").on(t.day),
    index("commit_order").on(t.committed_at, t.sha),
  ],
);

const activityRepo = () =>
  repositoryId()
    .notNull()
    .references(() => repositories.id, { onDelete: "cascade" });

export const repositoryCommits = sqliteTable(
  "repository_commits",
  {
    repository_id: activityRepo(),
    sha: text()
      .notNull()
      .references(() => githubCommits.sha),
    on_branch: integer({ mode: "boolean" }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.repository_id, t.sha] }),
    index("commit_repositories").on(t.sha, t.on_branch),
  ],
);

export const repositoryDaily = sqliteTable(
  "repository_daily",
  {
    repository_id: activityRepo(),
    day: text().notNull(),
    stars: integer(),
    forks: integer(),
    commits: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.repository_id, t.day] })],
);

export const contributorDaily = sqliteTable(
  "contributor_daily",
  {
    author_id: text()
      .notNull()
      .references(() => githubAccounts.id),
    day: text().notNull(),
    commits: integer().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.author_id, t.day] }),
    index("contributor_day").on(t.day),
  ],
);

export const activityFeed = sqliteTable(
  "activity_feed",
  {
    project_id: text()
      .primaryKey()
      .references(() => projects.id, { onDelete: "cascade" }),
    committed_at: text().notNull(),
    preview: text({ mode: "json" }).notNull(),
  },
  (t) => [index("activity_order").on(t.committed_at, t.project_id)],
);

export const activitySummary = sqliteTable("activity_summary", {
  id: integer().primaryKey(),
  revision: integer().notNull(),
  synced_at: text(),
  stats: text({ mode: "json" }),
});

export const repositoryActivity = sqliteTable("repository_activity", {
  repository_id: repositoryId()
    .primaryKey()
    .references(() => repositories.id, { onDelete: "cascade" }),
  commits: text({ mode: "json" }).notNull(),
  head_sha: text().references(() => githubCommits.sha),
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
  (t) => [
    primaryKey({ columns: [t.project_id, t.repository_id] }),
    index("repo_projects").on(
      sql`${t.repository_id} COLLATE NOCASE`,
      t.project_id,
    ),
  ],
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
  name: text(),
  email: text(),
});

export const projectLikes = sqliteTable(
  "project_likes",
  {
    project_id: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    user_id: text().references(() => users.id, { onDelete: "cascade" }),
    anonymous_id: text(),
    created_at: integer()
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    check(
      "one_liker",
      sql`(${t.user_id} IS NULL) <> (${t.anonymous_id} IS NULL)`,
    ),
    unique().on(t.project_id, t.user_id),
    unique().on(t.project_id, t.anonymous_id),
  ],
);

export const likeAttempts = sqliteTable(
  "like_attempts",
  {
    network: text().notNull(),
    actor: text().notNull(),
    anonymous_target: text(),
    attempted_at: integer()
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("attempt_expiry").on(t.attempted_at),
    index("attempt_actor").on(t.actor, t.attempted_at),
    index("attempt_network").on(t.network, t.attempted_at),
    index("attempt_target").on(t.network, t.anonymous_target, t.attempted_at),
  ],
);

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

export const revokeRequests = sqliteTable(
  "revoke_requests",
  {
    id: text().primaryKey(),
    project_id: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    email: text().notNull(),
    name: text().notNull(),
    additional_info: text().notNull(),
    created_at: integer()
      .notNull()
      .default(sql`(unixepoch())`),
    resolution: text({ enum: ["accepted", "declined", "closed"] }),
    resolved_at: integer(),
  },
  (t) => [
    uniqueIndex("pending_revoke_request")
      .on(t.project_id, t.email)
      .where(sql`${t.resolution} IS NULL`),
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
    platforms: text({ mode: "json" }).$type<ProjectPlatform[]>().notNull(),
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
