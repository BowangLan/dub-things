PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS projects (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, campus TEXT NOT NULL,
 format TEXT NOT NULL, description TEXT NOT NULL, credits TEXT NOT NULL, url TEXT,
 date_shown TEXT NOT NULL, date_basis TEXT NOT NULL, scope TEXT NOT NULL,
 evidence_group TEXT NOT NULL, evidence_type TEXT NOT NULL, traction TEXT NOT NULL,
 confidence TEXT NOT NULL, score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 10),
 source_order INTEGER, revoked INTEGER NOT NULL DEFAULT 0 CHECK(revoked IN (0,1)),
 revoke_code_hash TEXT
) STRICT;
CREATE TABLE IF NOT EXISTS people (id TEXT PRIMARY KEY, name TEXT NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS project_people (
 project_id TEXT REFERENCES projects, person_id TEXT REFERENCES people,
 PRIMARY KEY(project_id, person_id)
) STRICT;
CREATE TABLE IF NOT EXISTS repositories (
 id TEXT PRIMARY KEY COLLATE NOCASE, url TEXT NOT NULL, license TEXT,
 stars INTEGER, forks INTEGER, created TEXT
) STRICT;
CREATE TABLE IF NOT EXISTS project_repositories (
 project_id TEXT REFERENCES projects, repository_id TEXT REFERENCES repositories,
 PRIMARY KEY(project_id, repository_id)
) STRICT;
CREATE TABLE IF NOT EXISTS links (
 project_id TEXT REFERENCES projects, kind TEXT CHECK(kind IN ('profile','source','unavailable')),
 url TEXT NOT NULL, PRIMARY KEY(project_id, kind, url)
) STRICT;
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY) STRICT;
CREATE TABLE IF NOT EXISTS teams (id TEXT PRIMARY KEY, name TEXT NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS team_members (
 team_id TEXT REFERENCES teams, user_id TEXT REFERENCES users,
 PRIMARY KEY(team_id, user_id)
) STRICT;
CREATE TABLE IF NOT EXISTS project_teams (
 project_id TEXT REFERENCES projects, team_id TEXT REFERENCES teams,
 PRIMARY KEY(project_id, team_id)
) STRICT;
CREATE TABLE IF NOT EXISTS managed_projects (id TEXT PRIMARY KEY) STRICT;
