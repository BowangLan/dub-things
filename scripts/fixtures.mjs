import { migrateDirectory } from "./migrate.ts";

export async function seedDirectory(db) {
  await migrateDirectory(db);
  await db.executeMultiple(`
    WITH RECURSIVE sample(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM sample WHERE n<40)
    INSERT INTO projects
    SELECT 'sample-'||n, printf('Sample %02d',n),
      CASE WHEN n<=8 THEN 'Housing' ELSE 'Courses & registration' END,
      CASE WHEN n=7 THEN NULL WHEN n=8 THEN 'Bothell' ELSE 'Seattle' END,
      CASE WHEN n=9 THEN '["Web","Browser Extension"]' ELSE '["Mobile"]' END,
      'Example description', CASE WHEN n<=3 THEN 'Example Builder' ELSE '' END,
      'https://example.org/'||n, '2026-01', 'Published', 'Main', '', '', '', '', 5, n, 0, NULL, NULL
    FROM sample;
    INSERT INTO people (id, name) VALUES ('example','Example Builder'), ('another','Another Builder');
    UPDATE people SET website_url = 'https://example.org/profile',
      github_profile_url = 'https://github.com/sample-dev',
      linkedin_url = 'https://www.linkedin.com/in/sample-dev/' WHERE id = 'example';
    INSERT INTO project_people VALUES ('sample-1','example'),('sample-1','another'),
      ('sample-2','example'),('sample-3','example');
    INSERT INTO clubs VALUES ('code','Coding Club','https://example.org/club','https://huskysearch.fyi/clubs/code'),
      ('robotics','Robotics Club',NULL,NULL);
    INSERT INTO events VALUES ('expo','Campus Expo','https://example.org/expo'),('demo','Demo Day',NULL);
    INSERT INTO person_clubs VALUES ('example','code','https://example.org/roster'),
      ('another','code',NULL),('another','robotics',NULL);
    INSERT INTO person_events VALUES ('example','expo','https://example.org/team'),
      ('example','demo',NULL),('another','demo',NULL);
    INSERT INTO project_events VALUES ('sample-1','expo','https://example.org/submission'),
      ('sample-1','demo',NULL),('sample-2','demo',NULL);
    INSERT INTO repositories (id, url, license, stars, forks, created) VALUES ('example/sample','https://github.com/example/sample','MIT',42,3,NULL);
    INSERT INTO project_repositories VALUES ('sample-1','example/sample');
    INSERT INTO links VALUES ('sample-1','source','https://example.org/source'),
      ('sample-2','unavailable','https://example.org/old'),
      ('sample-2','profile','https://example.org/profile'),
      ('sample-3','profile','https://example.org/team-profile');
  `);
}
