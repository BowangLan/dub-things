PRAGMA foreign_keys = ON;
CREATE TABLE projects (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, campus TEXT NOT NULL,
 format TEXT NOT NULL, description TEXT NOT NULL, credits TEXT NOT NULL, url TEXT,
 date_shown TEXT NOT NULL, date_basis TEXT NOT NULL, scope TEXT NOT NULL,
 evidence_group TEXT NOT NULL, evidence_type TEXT NOT NULL, traction TEXT NOT NULL,
 confidence TEXT NOT NULL, score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 10)
) STRICT;
CREATE TABLE people (id TEXT PRIMARY KEY, name TEXT NOT NULL) STRICT;
CREATE TABLE project_people (
 project_id TEXT REFERENCES projects, person_id TEXT REFERENCES people,
 PRIMARY KEY(project_id, person_id)
) STRICT;
CREATE TABLE repositories (
 id TEXT PRIMARY KEY COLLATE NOCASE, url TEXT NOT NULL, license TEXT,
 stars INTEGER, forks INTEGER, created TEXT
) STRICT;
CREATE TABLE project_repositories (
 project_id TEXT REFERENCES projects, repository_id TEXT REFERENCES repositories,
 PRIMARY KEY(project_id, repository_id)
) STRICT;
CREATE TABLE links (
 project_id TEXT REFERENCES projects, kind TEXT CHECK(kind IN ('profile','source','unavailable')),
 url TEXT NOT NULL, PRIMARY KEY(project_id, kind, url)
) STRICT;
