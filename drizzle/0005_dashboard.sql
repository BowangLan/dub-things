CREATE TABLE `project_claims` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`team_id` text NOT NULL,
	`requested_by` text NOT NULL,
	`email` text NOT NULL,
	`evidence` text NOT NULL,
	`declined` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team_id`,`requested_by`) REFERENCES `team_members`(`team_id`,`user_id`) ON UPDATE no action ON DELETE cascade
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `project_claims_project_id_team_id_unique` ON `project_claims` (`project_id`,`team_id`);--> statement-breakpoint
CREATE TABLE `team_invites` (
	`team_id` text NOT NULL,
	`invited_by` text NOT NULL,
	`email` text NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`team_id`, `email`),
	FOREIGN KEY (`team_id`,`invited_by`) REFERENCES `team_members`(`team_id`,`user_id`) ON UPDATE no action ON DELETE cascade
) STRICT;
--> statement-breakpoint
ALTER TABLE `team_members` ADD `owner` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `team_members` ADD `display_name` text;