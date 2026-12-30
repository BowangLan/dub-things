CREATE TABLE `repository_activity` (
	`repository_id` text COLLATE NOCASE PRIMARY KEY NOT NULL,
	`commits` text NOT NULL,
	FOREIGN KEY (`repository_id`) REFERENCES `repositories`(`id`) ON UPDATE no action ON DELETE cascade
);
