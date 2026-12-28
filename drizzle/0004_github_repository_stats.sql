ALTER TABLE `repositories` ADD `latest_commit_at` text;--> statement-breakpoint
ALTER TABLE `repositories` ADD `default_branch` text;--> statement-breakpoint
ALTER TABLE `repositories` ADD `primary_language` text;--> statement-breakpoint
ALTER TABLE `repositories` ADD `archived` integer;--> statement-breakpoint
ALTER TABLE `repositories` ADD `github_synced_at` text;