ALTER TABLE `people` ADD `linkedin_url` text;--> statement-breakpoint
ALTER TABLE `people` ADD `github_profile_url` text;--> statement-breakpoint
ALTER TABLE `people` ADD `website_url` text;--> statement-breakpoint
CREATE UNIQUE INDEX `people_linkedin_url_unique` ON `people` (rtrim(replace(lower("linkedin_url"), 'https://www.', 'https://'), '/'));--> statement-breakpoint
CREATE UNIQUE INDEX `people_github_profile_url_unique` ON `people` (rtrim(replace(lower("github_profile_url"), 'https://www.', 'https://'), '/'));