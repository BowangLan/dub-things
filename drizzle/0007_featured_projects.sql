CREATE TABLE `feature_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`team_id` text NOT NULL,
	`requested_by` text,
	`message` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`reviewed_at` integer,
	`reviewed_by` text,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "feature_request_status" CHECK("feature_requests"."status" IN ('pending','accepted','denied','withdrawn'))
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `pending_feature_request` ON `feature_requests` (`project_id`) WHERE "feature_requests"."status"='pending';--> statement-breakpoint
CREATE TABLE `featured_projects` (
	`date` text NOT NULL,
	`project_id` text NOT NULL,
	`position` integer NOT NULL,
	`source` text NOT NULL,
	`request_id` text,
	`created_by` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`date`, `project_id`),
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`request_id`) REFERENCES `feature_requests`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "feature_position" CHECK("featured_projects"."position">0),
	CONSTRAINT "feature_source" CHECK("featured_projects"."source" IN ('manual','auto','request')),
	CONSTRAINT "feature_date" CHECK(date("featured_projects"."date", '+0 days') IS "featured_projects"."date")
) STRICT;
--> statement-breakpoint
CREATE UNIQUE INDEX `featured_projects_date_position_unique` ON `featured_projects` (`date`,`position`);--> statement-breakpoint
ALTER TABLE `projects` ADD `updated_at` text;--> statement-breakpoint
CREATE TRIGGER project_listing_changed
AFTER UPDATE OF name, description, url, format, credits, category, campus ON projects
WHEN (OLD.name, OLD.description, OLD.url, OLD.format, OLD.credits, OLD.category, OLD.campus)
  IS NOT (NEW.name, NEW.description, NEW.url, NEW.format, NEW.credits, NEW.category, NEW.campus)
BEGIN
  UPDATE projects SET updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = NEW.id;
END;
