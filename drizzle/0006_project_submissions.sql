CREATE TABLE `project_submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`submitted_by` text NOT NULL,
	`team_id` text,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`campus` text,
	`format` text NOT NULL,
	`url` text,
	`repos` text NOT NULL,
	`credits` text NOT NULL,
	`uw_connection` text NOT NULL,
	`declined` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`submitted_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team_id`,`submitted_by`) REFERENCES `team_members`(`team_id`,`user_id`) ON UPDATE no action ON DELETE cascade
) STRICT;
