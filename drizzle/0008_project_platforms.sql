-- Keep existing edit dates intact during the backfill.
DROP TRIGGER project_listing_changed;
--> statement-breakpoint
ALTER TABLE projects RENAME COLUMN format TO platforms;
--> statement-breakpoint
ALTER TABLE project_submissions RENAME COLUMN format TO platforms;
--> statement-breakpoint
-- Snapshot of lib/project-platforms.ts at migration time.
CREATE VIEW platform_options(name) AS VALUES
  ('Web'),
  ('Mobile'),
  ('Browser Extension'),
  ('Desktop'),
  ('Command Line'),
  ('MCP Clients'),
  ('Apple Shortcuts'),
  ('Messaging'),
  ('Email'),
  ('Obsidian'),
  ('LaTeX Editors');
--> statement-breakpoint
CREATE TRIGGER projects_platforms_insert
BEFORE INSERT ON projects
WHEN NOT json_valid(NEW.platforms) OR json_type(NEW.platforms) <> 'array'
  OR json_array_length(NEW.platforms) = 0
  OR json_array_length(NEW.platforms) <> (
    SELECT count(DISTINCT value) FROM json_each(NEW.platforms)
    WHERE value IN (SELECT name FROM platform_options)
  )
BEGIN
  SELECT RAISE(ABORT, 'Invalid platform selection');
END;
--> statement-breakpoint
CREATE TRIGGER projects_platforms_update
BEFORE UPDATE OF platforms ON projects
WHEN NOT json_valid(NEW.platforms) OR json_type(NEW.platforms) <> 'array'
  OR json_array_length(NEW.platforms) = 0
  OR json_array_length(NEW.platforms) <> (
    SELECT count(DISTINCT value) FROM json_each(NEW.platforms)
    WHERE value IN (SELECT name FROM platform_options)
  )
BEGIN
  SELECT RAISE(ABORT, 'Invalid platform selection');
END;
--> statement-breakpoint
CREATE TRIGGER project_submissions_platforms_insert
BEFORE INSERT ON project_submissions
WHEN NOT json_valid(NEW.platforms) OR json_type(NEW.platforms) <> 'array'
  OR json_array_length(NEW.platforms) = 0
  OR json_array_length(NEW.platforms) <> (
    SELECT count(DISTINCT value) FROM json_each(NEW.platforms)
    WHERE value IN (SELECT name FROM platform_options)
  )
BEGIN
  SELECT RAISE(ABORT, 'Invalid platform selection');
END;
--> statement-breakpoint
CREATE TRIGGER project_submissions_platforms_update
BEFORE UPDATE OF platforms ON project_submissions
WHEN NOT json_valid(NEW.platforms) OR json_type(NEW.platforms) <> 'array'
  OR json_array_length(NEW.platforms) = 0
  OR json_array_length(NEW.platforms) <> (
    SELECT count(DISTINCT value) FROM json_each(NEW.platforms)
    WHERE value IN (SELECT name FROM platform_options)
  )
BEGIN
  SELECT RAISE(ABORT, 'Invalid platform selection');
END;
--> statement-breakpoint
-- Reviewed exceptions take precedence over generic labels.
UPDATE projects SET platforms = CASE
  WHEN id IN (
    'uw-course-assistant-agent',
    'unotify',
    'course-prerequisite-grapher',
    'degreeplan-math-381',
    'dawgtracks'
  ) THEN json_array('Command Line')
  WHEN id = 'uw-astronomy-thesis-template' THEN json_array('LaTeX Editors')
  WHEN id IN (
    'uw-course-mcp',
    'uw-dining-mcp'
  ) THEN json_array('MCP Clients')
  WHEN id IN (
    'calendeers',
    'roomscrape',
    'mixr'
  ) THEN json_array('Messaging')
  WHEN id IN (
    'dibs',
    'hobbyful',
    'navable'
  ) THEN json_array('Mobile')
  WHEN id = 'foster-hmba-knowledge-vault' THEN json_array('Obsidian')
  WHEN id IN (
    'husky-path-ece',
    'foster-mba-course-assistant',
    'husky-assistant',
    'huskysafe',
    'uw-lease-finder',
    'hyper-dimension-uw',
    'waypoint',
    'last-mile-navigator',
    'conquest',
    'huskyfind-lost-and-found',
    'unofficial-guide-new-students',
    'unofficial-guide-places-to-eat',
    'unofficial-guide-student-life',
    'uw-food-recs',
    'find-your-study-spot',
    'uw-campus-3d-model',
    'degreepath-cse-and-e-e'
  ) THEN json_array('Web')
  WHEN id = 'uw-wi-fi-report' THEN json_array('Web', 'Apple Shortcuts')
  WHEN id = 'dawgplan-review-prototype' THEN json_array('Web', 'Browser Extension')
  WHEN id = 'husky-help-desk' THEN json_array('Web', 'Browser Extension', 'Command Line', 'Email')
  WHEN id IN (
    'unofficial-guide-course-reviews',
    'uw-bothell-course-advisor'
  ) THEN json_array('Web', 'Command Line')
  WHEN id IN (
    'uwcheck',
    'cs-tracker'
  ) THEN json_array('Web', 'Desktop')
  WHEN id = 'uw-seattle-housing-alerts' THEN json_array('Web', 'Email')
  WHEN id = 'pairup' THEN json_array('Web', 'MCP Clients', 'Apple Shortcuts')
  WHEN id IN (
    'uw-discord-auth',
    'dubly'
  ) THEN json_array('Web', 'Messaging')
  WHEN id IN (
    'huskyfind-rover',
    'givengo',
    'loopin-campus',
    'palana-campus-rideshare'
  ) THEN json_array('Web', 'Mobile')
  WHEN id = 'mymill' THEN json_array('Web', 'Mobile', 'Desktop')
  WHEN platforms IN ('iOS', 'iOS + Android', 'iOS + iPadOS', 'Android', 'Mobile') THEN json_array('Mobile')
  WHEN platforms IN ('Desktop', 'Windows', 'macOS') THEN json_array('Desktop')
  WHEN platforms IN ('Browser Extension', 'Chrome', 'Userscript') THEN json_array('Browser Extension')
  WHEN platforms IN ('Web + extensions', 'Web + Chrome') THEN json_array('Web', 'Browser Extension')
  WHEN platforms IN ('Mobile + web') THEN json_array('Web', 'Mobile')
  WHEN platforms IN ('Web', 'Web app', 'Web prototype', 'Browser game', 'Bookmarklet') THEN json_array('Web')
  ELSE json_array(platforms)
END;
--> statement-breakpoint
UPDATE project_submissions SET platforms = CASE
  WHEN platforms IN ('iOS', 'iOS + Android', 'iOS + iPadOS', 'Android', 'Mobile') THEN json_array('Mobile')
  WHEN platforms IN ('Desktop', 'Windows', 'macOS') THEN json_array('Desktop')
  WHEN platforms IN ('Browser Extension', 'Chrome', 'Userscript') THEN json_array('Browser Extension')
  WHEN platforms IN ('Web + extensions', 'Web + Chrome') THEN json_array('Web', 'Browser Extension')
  WHEN platforms IN ('Mobile + web') THEN json_array('Web', 'Mobile')
  WHEN platforms IN ('Web', 'Web app', 'Web prototype', 'Browser game', 'Bookmarklet') THEN json_array('Web')
  ELSE json_array(platforms)
END;
--> statement-breakpoint
CREATE TRIGGER project_listing_changed
AFTER UPDATE OF name, description, url, platforms, credits, category, campus ON projects
WHEN (OLD.name, OLD.description, OLD.url, OLD.platforms, OLD.credits, OLD.category, OLD.campus)
  IS NOT (NEW.name, NEW.description, NEW.url, NEW.platforms, NEW.credits, NEW.category, NEW.campus)
BEGIN
  UPDATE projects SET updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = NEW.id;
END;
