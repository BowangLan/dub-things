CREATE TABLE `like_attempts` (
	`network` text NOT NULL,
	`actor` text NOT NULL,
	`anonymous_target` text,
	`attempted_at` integer DEFAULT (unixepoch()) NOT NULL
) STRICT;
--> statement-breakpoint
CREATE INDEX `attempt_expiry` ON `like_attempts` (`attempted_at`);--> statement-breakpoint
CREATE INDEX `attempt_actor` ON `like_attempts` (`actor`,`attempted_at`);--> statement-breakpoint
CREATE INDEX `attempt_network` ON `like_attempts` (`network`,`attempted_at`);--> statement-breakpoint
CREATE INDEX `attempt_target` ON `like_attempts` (`network`,`anonymous_target`,`attempted_at`);--> statement-breakpoint
CREATE TABLE `project_likes` (
	`project_id` text NOT NULL,
	`user_id` text,
	`anonymous_id` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "one_liker" CHECK(("project_likes"."user_id" IS NULL) <> ("project_likes"."anonymous_id" IS NULL))
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `project_likes_project_id_user_id_unique` ON `project_likes` (`project_id`,`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `project_likes_project_id_anonymous_id_unique` ON `project_likes` (`project_id`,`anonymous_id`);