ALTER TABLE `github_contributors` RENAME TO `github_accounts`;--> statement-breakpoint
ALTER TABLE `github_accounts` ADD `name` text;--> statement-breakpoint
ALTER TABLE `github_accounts` ADD `bio` text;--> statement-breakpoint
ALTER TABLE `github_accounts` ADD `location` text;--> statement-breakpoint
ALTER TABLE `github_accounts` ADD `followers` integer;--> statement-breakpoint
ALTER TABLE `github_accounts` ADD `following` integer;--> statement-breakpoint
ALTER TABLE `github_accounts` ADD `public_repos` integer;--> statement-breakpoint
ALTER TABLE `github_accounts` ADD `profile_synced_at` text;--> statement-breakpoint
ALTER TABLE `people` ADD `github_id` text REFERENCES github_accounts(id);--> statement-breakpoint
CREATE UNIQUE INDEX `people_github_id_unique` ON `people` (`github_id`);--> statement-breakpoint
-- Keep previous deployments able to read commit authors during rollout.
CREATE VIEW github_contributors AS SELECT id, login, avatar_url FROM github_accounts;
--> statement-breakpoint
-- A manually changed profile needs a fresh GitHub lookup. Renames verified
-- by sync already have the new login on the linked account.
CREATE TRIGGER detach_github_account AFTER UPDATE OF github_profile_url ON people
WHEN NEW.github_id IS NOT NULL AND
  rtrim(replace(lower(NEW.github_profile_url), 'https://www.', 'https://'), '/')
  IS NOT (SELECT 'https://github.com/' || lower(login) FROM github_accounts WHERE id = NEW.github_id)
BEGIN
  UPDATE people SET github_id = NULL WHERE id = NEW.id;
END;
--> statement-breakpoint
CREATE VIEW public_github_builders AS
SELECT github_id, id AS person_id FROM people
WHERE github_id IS NOT NULL AND EXISTS (
  SELECT 1 FROM project_people pp JOIN projects p ON p.id = pp.project_id
  WHERE pp.person_id = people.id AND p.revoked = 0 AND p.source_order IS NOT NULL
);
--> statement-breakpoint
CREATE TRIGGER activity_account AFTER UPDATE OF github_id ON people
WHEN NEW.github_id IS NOT OLD.github_id
BEGIN
  UPDATE activity_summary SET revision = revision + 1, stats = NULL;
END;
--> statement-breakpoint
CREATE TRIGGER activity_builder_unlink AFTER DELETE ON project_people
WHEN EXISTS (SELECT 1 FROM people WHERE id=OLD.person_id AND github_id IS NOT NULL)
BEGIN
  UPDATE activity_summary SET revision = revision + 1, stats = NULL;
END;
