import { saveRepositoryStats } from "../lib/db/repositories.ts";
import { featureToday } from "../lib/feature-dates.ts";
import { createClient } from "@libsql/client";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { seedDirectory } from "./fixtures.mjs";

const dir = mkdtempSync(join(tmpdir(), "dub-e2e-"));
try {
  const url = "file:" + join(dir, "test.db");
  const db = createClient({ url });
  await seedDirectory(db);
  await db.executeMultiple(`
    WITH RECURSIVE students(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM students WHERE n<78)
    INSERT INTO people(id, name, github_profile_url)
    SELECT 'zz-person-'||n, printf('Zeta Student %02d', n),
      CASE WHEN n=78 THEN 'https://github.com/late-handle' END FROM students;
    INSERT INTO project_people SELECT 'sample-29',id FROM people WHERE id LIKE 'zz-person-%';
    INSERT INTO featured_projects(date,project_id,position,source,created_by)
    VALUES ('${featureToday()}','sample-2',1,'manual','fixture'),
           ('${featureToday()}','sample-1',2,'manual','fixture');
    UPDATE projects SET date_shown = '2026-04-01' WHERE id = 'sample-4';
    UPDATE repositories SET latest_commit_at = '2026-02-12T15:00:00Z' WHERE id = 'example/sample';
    INSERT INTO repositories (id, url, stars, latest_commit_at) VALUES
      ('example/mobile','https://github.com/example/mobile',5,'2026-02-09T07:00:00Z'),
      ('example/api','https://github.com/example/api',0,'2026-02-12T16:00:00Z'),
      ('example/empty','https://github.com/example/empty',NULL,NULL);
    INSERT INTO project_repositories VALUES
      ('sample-3','example/mobile'),('sample-3','example/api'),('sample-4','example/empty');
    INSERT INTO github_accounts(id,login,avatar_url) VALUES ('1','sample-dev','https://avatars.githubusercontent.com/u/1?s=64');
    UPDATE people SET github_id='1' WHERE id='example';
    INSERT INTO teams VALUES ('sample-team', 'Sample Team');
    INSERT INTO project_teams VALUES ('sample-2', 'sample-team');
  `);
  const now = Date.now();
  const commits = ["Add course search", "Fix course links"].map(
    (message, index) => ({
      message,
      date: new Date(now - (index + 1) * 3600000).toISOString(),
      sha: String(index + 1).repeat(40),
      author: {
        id: "1",
        login: "sample-dev",
        avatarUrl: "https://avatars.githubusercontent.com/u/1?s=64",
      },
    }),
  );
  await saveRepositoryStats(db, [
    {
      id: "example/api",
      commits,
      changed: true,
      stars: 0,
      forks: 0,
      archived: false,
      latest_commit_at: commits[0].date,
      default_branch: "main",
      primary_language: null,
    },
  ]);
  db.close();
  const mode = process.env.CLERK_ADMIN_TEST_EMAIL ? "dev" : "start";
  const server = Bun.spawn(
    [
      process.execPath,
      "run",
      mode,
      ...(mode === "dev" ? ["--host", "localhost", "--port", "3181"] : []),
    ],
    {
      env: {
        ...process.env,
        PORT: "3181",
        HOST: "localhost",
        TURSO_DATABASE_URL: url,
        TURSO_AUTH_TOKEN: "",
      },
      stdout: "inherit",
      stderr: "inherit",
    },
  );
  process.on("SIGTERM", () => server.kill());
  process.exitCode = await server.exited;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
