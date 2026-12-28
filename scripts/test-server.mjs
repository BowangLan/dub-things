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
    INSERT INTO teams VALUES ('sample-team', 'Sample Team');
    INSERT INTO project_teams VALUES ('sample-2', 'sample-team');
  `);
  db.close();
  const mode = process.env.CLERK_ADMIN_TEST_EMAIL ? "dev" : "start";
  const server = Bun.spawn(
    [
      process.execPath,
      "run",
      mode,
      "--hostname",
      "localhost",
      "--port",
      "3181",
    ],
    {
      env: { ...process.env, TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: "" },
      stdout: "inherit",
      stderr: "inherit",
    },
  );
  process.on("SIGTERM", () => server.kill());
  process.exitCode = await server.exited;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
