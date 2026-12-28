import { createClient } from "@libsql/client";
import { expect, test } from "bun:test";
import { seedDirectory } from "./fixtures.mjs";
import { migrateDirectory } from "./migrate";

test("the baseline adopts existing tables and runs only once", async () => {
  const db = createClient({ url: "file::memory:" });
  try {
    await db.executeMultiple(`
      CREATE TABLE people (id TEXT PRIMARY KEY, name TEXT NOT NULL) STRICT;
      INSERT INTO people VALUES ('existing', 'Existing Builder');
    `);
    await migrateDirectory(db);
    const history = "SELECT * FROM __drizzle_migrations";
    const { rows } = await db.execute(history);
    expect(rows.length).toBeGreaterThan(0);
    await migrateDirectory(db);
    expect((await db.execute(history)).rows).toEqual(rows);
    expect((await db.execute("SELECT name FROM people")).rows[0].name).toBe(
      "Existing Builder",
    );
  } finally {
    db.close();
  }
});

test("migrations preserve strict tables, checks, foreign keys and repository identity", async () => {
  const db = createClient({ url: "file::memory:" });
  try {
    await seedDirectory(db);
    const { rows } = await db.execute(`
      SELECT name FROM pragma_table_list
      WHERE schema = 'main' AND type = 'table' AND strict = 0
        AND name NOT LIKE 'sqlite_%' AND name != '__drizzle_migrations'
    `);
    expect(rows).toEqual([]);
    for (const sql of [
      "UPDATE projects SET score = -1",
      "UPDATE projects SET score = 11",
      "UPDATE projects SET revoked = 2",
      "UPDATE links SET kind = 'unknown'",
      "INSERT INTO project_people VALUES ('missing', 'example')",
      "INSERT INTO repositories (id, url) VALUES ('Example/SAMPLE', 'https://example.org')",
    ]) {
      await expect(db.execute(sql)).rejects.toThrow(/constraint/i);
    }
  } finally {
    db.close();
  }
});
