ALTER TABLE repository_activity RENAME TO previous_repository_activity;
--> statement-breakpoint
CREATE TABLE repository_activity (
  repository_id TEXT COLLATE NOCASE PRIMARY KEY REFERENCES repositories(id) ON DELETE CASCADE,
  commits TEXT NOT NULL CHECK (json_valid(commits) AND json_type(commits) = 'array')
) STRICT;
--> statement-breakpoint
INSERT INTO repository_activity SELECT repository_id, commits FROM previous_repository_activity;
--> statement-breakpoint
DROP TABLE previous_repository_activity;
