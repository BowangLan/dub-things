PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_projects` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`campus` text,
	`format` text NOT NULL,
	`description` text NOT NULL,
	`credits` text NOT NULL,
	`url` text,
	`date_shown` text NOT NULL,
	`date_basis` text NOT NULL,
	`scope` text NOT NULL,
	`evidence_group` text NOT NULL,
	`evidence_type` text NOT NULL,
	`traction` text NOT NULL,
	`confidence` text NOT NULL,
	`score` integer NOT NULL,
	`source_order` integer,
	`revoked` integer DEFAULT false NOT NULL,
	`revoke_code_hash` text,
	CONSTRAINT "projects_campus" CHECK("__new_projects"."campus" IN ('Bothell', 'Seattle', 'Tacoma')),
	CONSTRAINT "projects_score_range" CHECK("__new_projects"."score" BETWEEN 0 AND 10),
	CONSTRAINT "projects_revoked_boolean" CHECK("__new_projects"."revoked" IN (0, 1))
) STRICT;
--> statement-breakpoint
-- Assign a single campus to reviewed listings, preserving existing campus
-- selections. UW-wide listings without an established origin stay unassigned.
INSERT INTO __new_projects (
  id, name, category, campus, format, description, credits, url, date_shown,
  date_basis, scope, evidence_group, evidence_type, traction, confidence,
  score, source_order, revoked, revoke_code_hash
)
SELECT id, name, category,
  CASE
    WHEN trim(campus) = '' THEN NULL
    WHEN campus NOT IN ('UW', 'Tri-campus') THEN campus
    WHEN id IN (
      'calendeers',
      'howler',
      'husky-review',
      'huskypath-ai-planner',
      'nobadprofessors',
      'rate-my-husky',
      'uw-compass'
    ) THEN 'Bothell'
    WHEN id = 'ufeedback' THEN 'Tacoma'
    WHEN id IN (
      'campus-connect',
      'dawglabs',
      'dawgplan-review-prototype',
      'dawgtracks',
      'dibs',
      'dubly',
      'gradar',
      'husky-help-desk',
      'husky-help-husky',
      'husky-perks-finder',
      'huskyden',
      'huskysafe',
      'is-it-down-uw',
      'loopin-campus',
      'myplan-calendar',
      'palana-campus-rideshare',
      'parkinator',
      'ratemydawg',
      'sportive-circle',
      'timeschedulemod',
      'unotify',
      'uw-auto-register',
      'uw-canvas-dashboard',
      'uw-course-assistant-agent',
      'uw-course-mcp',
      'uw-course-overview',
      'uw-health-hub',
      'uw-wi-fi-report'
    ) THEN 'Seattle'
    ELSE NULL
  END,
  format, description, credits, url, date_shown, date_basis, scope,
  evidence_group, evidence_type, traction, confidence, score, source_order,
  revoked, revoke_code_hash
FROM projects ORDER BY rowid;
--> statement-breakpoint
DROP TABLE `projects`;--> statement-breakpoint
ALTER TABLE `__new_projects` RENAME TO `projects`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
