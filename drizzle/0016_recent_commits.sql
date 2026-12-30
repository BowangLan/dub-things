CREATE INDEX `commit_order` ON `github_commits` (`committed_at`,`sha`);--> statement-breakpoint
CREATE INDEX `repo_projects` ON `project_repositories` ("repository_id" COLLATE NOCASE,`project_id`);