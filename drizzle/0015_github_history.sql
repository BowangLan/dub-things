CREATE TABLE `activity_feed` (
	`project_id` text PRIMARY KEY NOT NULL,
	`committed_at` text NOT NULL,
	`preview` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
) STRICT;
--> statement-breakpoint
CREATE INDEX `activity_order` ON `activity_feed` (`committed_at`,`project_id`);--> statement-breakpoint
CREATE TABLE `activity_summary` (
	`id` integer PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`synced_at` text,
	`stats` text
) STRICT;
--> statement-breakpoint
CREATE TABLE `contributor_daily` (
	`author_id` text NOT NULL,
	`day` text NOT NULL,
	`commits` integer NOT NULL,
	PRIMARY KEY(`author_id`, `day`),
	FOREIGN KEY (`author_id`) REFERENCES `github_contributors`(`id`) ON UPDATE no action ON DELETE no action
) STRICT;
--> statement-breakpoint
CREATE INDEX `contributor_day` ON `contributor_daily` (`day`);--> statement-breakpoint
CREATE TABLE `github_commits` (
	`sha` text PRIMARY KEY NOT NULL,
	`committed_at` text NOT NULL,
	`day` text NOT NULL,
	`message` text NOT NULL,
	`author_id` text,
	FOREIGN KEY (`author_id`) REFERENCES `github_contributors`(`id`) ON UPDATE no action ON DELETE no action
) STRICT;
--> statement-breakpoint
CREATE INDEX `github_commit_day` ON `github_commits` (`day`);--> statement-breakpoint
CREATE TABLE `github_contributors` (
	`id` text PRIMARY KEY NOT NULL,
	`login` text NOT NULL,
	`avatar_url` text NOT NULL
) STRICT;
--> statement-breakpoint
CREATE TABLE `repository_commits` (
	`repository_id` text COLLATE NOCASE NOT NULL,
	`sha` text NOT NULL,
	`on_branch` integer NOT NULL,
	PRIMARY KEY(`repository_id`, `sha`),
	FOREIGN KEY (`repository_id`) REFERENCES `repositories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sha`) REFERENCES `github_commits`(`sha`) ON UPDATE no action ON DELETE no action
) STRICT;
--> statement-breakpoint
CREATE INDEX `commit_repositories` ON `repository_commits` (`sha`,`on_branch`);--> statement-breakpoint
CREATE TABLE `repository_daily` (
	`repository_id` text COLLATE NOCASE NOT NULL,
	`day` text NOT NULL,
	`stars` integer,
	`forks` integer,
	`commits` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`repository_id`, `day`),
	FOREIGN KEY (`repository_id`) REFERENCES `repositories`(`id`) ON UPDATE no action ON DELETE cascade
) STRICT;
--> statement-breakpoint
ALTER TABLE `repository_activity` ADD `head_sha` text REFERENCES github_commits(sha);
--> statement-breakpoint
INSERT INTO activity_summary(id, revision) VALUES (1, 0);
--> statement-breakpoint
CREATE VIEW public_project_repos AS
SELECT p.id AS project_id, r.id AS repo
FROM projects p JOIN project_repositories pr ON pr.project_id = p.id
JOIN repositories r ON r.id = pr.repository_id
WHERE p.revoked = 0 AND p.source_order IS NOT NULL;
--> statement-breakpoint
CREATE VIEW public_commits AS
SELECT DISTINCT rc.sha
FROM repository_commits rc JOIN public_project_repos pr ON rc.repository_id = pr.repo
WHERE rc.on_branch = 1;
--> statement-breakpoint
CREATE TRIGGER activity_visibility AFTER UPDATE OF revoked, source_order ON projects
WHEN NEW.revoked != OLD.revoked OR (NEW.source_order IS NULL) != (OLD.source_order IS NULL)
BEGIN
  UPDATE activity_summary SET revision = revision + 1, stats = NULL;
END;
--> statement-breakpoint
CREATE TRIGGER activity_listing AFTER UPDATE OF name, category ON projects
WHEN NEW.name != OLD.name OR NEW.category != OLD.category
BEGIN
  UPDATE activity_summary SET revision = revision + 1, stats = NULL;
END;
--> statement-breakpoint
CREATE TRIGGER activity_unlink AFTER DELETE ON project_repositories
BEGIN
  DELETE FROM activity_feed WHERE project_id = OLD.project_id;
  UPDATE activity_summary SET revision = revision + 1, stats = NULL;
END;
--> statement-breakpoint
CREATE TRIGGER activity_relink AFTER UPDATE ON project_repositories
BEGIN
  DELETE FROM activity_feed WHERE project_id = OLD.project_id;
  UPDATE activity_summary SET revision = revision + 1, stats = NULL;
END;
--> statement-breakpoint
CREATE TRIGGER activity_link AFTER INSERT ON project_repositories
BEGIN
  UPDATE activity_summary SET revision = revision + 1, stats = NULL;
END;
