DROP INDEX `revoke_requests_project_id_email_unique`;--> statement-breakpoint
ALTER TABLE `revoke_requests` ADD `resolution` text;--> statement-breakpoint
ALTER TABLE `revoke_requests` ADD `resolved_at` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `pending_revoke_request` ON `revoke_requests` (`project_id`,`email`) WHERE "revoke_requests"."resolution" IS NULL;