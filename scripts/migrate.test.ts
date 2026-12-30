import { createClient } from "@libsql/client";
import { expect, test } from "bun:test";
import { projectPlatforms } from "../lib/project-platforms";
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
    const { rows: people } = await db.execute("SELECT * FROM people");
    expect(people).toHaveLength(1);
    expect(people[0]).toMatchObject({
      id: "existing",
      name: "Existing Builder",
      linkedin_url: null,
      github_profile_url: null,
      website_url: null,
    });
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
      "INSERT INTO person_clubs VALUES ('example','code',NULL)",
      "INSERT INTO person_clubs VALUES ('missing','code',NULL)",
      "INSERT INTO person_events VALUES ('example','demo',NULL)",
      "INSERT INTO person_events VALUES ('example','missing',NULL)",
      "INSERT INTO project_events VALUES ('sample-1','expo',NULL)",
      "INSERT INTO project_events VALUES ('missing','demo',NULL)",
      "UPDATE projects SET campus = 'UW'",
      "UPDATE projects SET campus = 'Tri-campus'",
      "UPDATE projects SET campus = 'seattle'",
      "UPDATE projects SET campus = ''",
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

test("campus cleanup preserves reviewed overrides and linked records", async () => {
  const db = createClient({ url: "file::memory:" });
  try {
    await db.executeMultiple(
      await Bun.file("drizzle/0000_directory.sql").text(),
    );
    await db.executeMultiple(`
      WITH legacy(id, campus) AS (VALUES
        ('calendeers', 'UW'), ('ufeedback', 'Tri-campus'),
        ('dibs', 'UW'), ('howler', 'Tacoma'), ('teddy', 'UW'), ('unreviewed', 'Other'))
      INSERT INTO projects
      SELECT id, id, 'Housing', campus, 'Web', '', '', NULL, '', '', '', '', '', '', '', 5, 1, 1, 'hash'
      FROM legacy;
      INSERT INTO links VALUES ('calendeers','source','https://example.org');
    `);
    await expect(migrateDirectory(db)).rejects.toThrow(/projects_campus/);
    expect(
      (await db.execute("SELECT campus FROM projects WHERE id='calendeers'"))
        .rows[0].campus,
    ).toBe("UW");
    await db.execute("UPDATE projects SET campus='' WHERE id='unreviewed'");
    await migrateDirectory(db);
    const { rows } = await db.execute(
      "SELECT id, campus FROM projects ORDER BY id",
    );
    expect(rows.map(({ id, campus }) => [id, campus])).toEqual([
      ["calendeers", "Bothell"],
      ["dibs", "Seattle"],
      ["howler", "Tacoma"],
      ["teddy", null],
      ["ufeedback", "Tacoma"],
      ["unreviewed", null],
    ]);
    const links = await db.execute(`
      SELECT links.url FROM links JOIN projects ON projects.id=links.project_id
      WHERE revoked=1 AND revoke_code_hash='hash'
    `);
    expect(links.rows[0].url).toBe("https://example.org");
    expect((await db.execute("PRAGMA foreign_key_check")).rows).toEqual([]);
  } finally {
    db.close();
  }
});

test("platforms migrate by project, preserve edit dates and reject invalid selections", async () => {
  const db = createClient({ url: "file::memory:" });
  try {
    await db.executeMultiple(
      await Bun.file("drizzle/0000_directory.sql").text(),
    );
    await db.executeMultiple(`
      WITH legacy(id, format) AS (VALUES
        ('conquest','Mobile + web'), ('liquid','Web + Chrome'),
        ('demo','Browser game'), ('navable','Web'), ('unknown','Game'))
      INSERT INTO projects
      SELECT id,id,'Housing','Seattle',format,'','',NULL,'','','','','','','',5,1,0,NULL
      FROM legacy;
    `);
    await expect(migrateDirectory(db)).rejects.toThrow(/Invalid platform/);
    await db.execute("DELETE FROM projects WHERE format='Game'");
    await migrateDirectory(db);
    const options = await db.execute("SELECT name FROM platform_options");
    expect(options.rows.map((r) => r.name)).toEqual(projectPlatforms);
    const { rows } = await db.execute(
      "SELECT id,platforms,updated_at FROM projects ORDER BY id",
    );
    expect(
      rows.map((r) => [r.id, JSON.parse(String(r.platforms)), r.updated_at]),
    ).toEqual([
      ["conquest", ["Web"], null],
      ["demo", ["Web"], null],
      ["liquid", ["Web", "Browser Extension"], null],
      ["navable", ["Mobile"], null],
    ]);
    for (const platforms of [
      "Web",
      '"Web"',
      "[]",
      '["Game"]',
      '["Web","Web"]',
      "[null]",
    ]) {
      await expect(
        db.execute({
          sql: "UPDATE projects SET platforms=?",
          args: [platforms],
        }),
      ).rejects.toThrow(/Invalid platform/);
    }
    await db.execute("UPDATE projects SET platforms=json_array('Desktop')");
    expect(
      (await db.execute("SELECT updated_at FROM projects")).rows[0].updated_at,
    ).toBeTruthy();
  } finally {
    db.close();
  }
});
