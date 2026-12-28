CREATE TABLE IF NOT EXISTS `links` (
	`project_id` text NOT NULL,
	`kind` text NOT NULL,
	`url` text NOT NULL,
	PRIMARY KEY(`project_id`, `kind`, `url`),
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "links_kind" CHECK("links"."kind" IN ('profile', 'source', 'unavailable'))
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `people` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `project_people` (
	`project_id` text NOT NULL,
	`person_id` text NOT NULL,
	PRIMARY KEY(`project_id`, `person_id`),
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE no action
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `project_repositories` (
	`project_id` text NOT NULL,
	`repository_id` text NOT NULL,
	PRIMARY KEY(`project_id`, `repository_id`),
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`repository_id`) REFERENCES `repositories`(`id`) ON UPDATE no action ON DELETE no action
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `project_teams` (
	`project_id` text NOT NULL,
	`team_id` text NOT NULL,
	PRIMARY KEY(`project_id`, `team_id`),
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`campus` text NOT NULL,
	`format` text NOT NULL,
	`description` text NOT NULL,
	`credits` text NOT NULL,
	`url` text,
	`date_shown` text NOT NULL,
	`date_basis` text NOT NULL,
	`scope` text NOT NULL,
	`evidence_group` text NOT NULL,
	`evidence_type` text NOT NULL,
	`traction` text NOT NULL,
	`confidence` text NOT NULL,
	`score` integer NOT NULL,
	`source_order` integer,
	`revoked` integer DEFAULT false NOT NULL,
	`revoke_code_hash` text,
	CONSTRAINT "projects_score_range" CHECK("projects"."score" BETWEEN 0 AND 10),
	CONSTRAINT "projects_revoked_boolean" CHECK("projects"."revoked" IN (0, 1))
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `repositories` (
	`id` text COLLATE NOCASE PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`license` text,
	`stars` integer,
	`forks` integer,
	`created` text
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `team_members` (
	`team_id` text NOT NULL,
	`user_id` text NOT NULL,
	PRIMARY KEY(`team_id`, `user_id`),
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `teams` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
) STRICT;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `users` (
	`id` text PRIMARY KEY NOT NULL
) STRICT;
