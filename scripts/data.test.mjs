import { afterAll } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, mock, spyOn, expect } from "bun:test";
import assert from "node:assert/strict";
import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
const dir = mkdtempSync(join(tmpdir(), "directory-"));
process.env.DIRECTORY_DB = join(dir, "test.sqlite");
function refresh() {
  const result = Bun.spawnSync([process.execPath, "scripts/import.mjs"], {
    env: { ...process.env },
  });
  assert.equal(result.exitCode, 0, result.stderr.toString());
}
refresh();
const { listProjects, getProject, getBuilder, listBuilders } =
  await import("../lib/services/projects");
afterAll(() => {
  db.close();
  rmSync(dir, { recursive: true });
});
const db = new Database(process.env.DIRECTORY_DB);
const data = listProjects().map(({ id }) => getProject(id));
const rows = parse(readFileSync("data/projects.csv"), {
  bom: true,
  columns: true,
  skip_empty_lines: true,
});
test("all projects retain credits, date precision, source links and repository counts", () => {
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  assert.equal(data.length, rows.length);
  for (const [i, p] of data.entries()) {
    const row = rows[i];
    assert.equal(p.name, row.Project);
    assert.equal(p.date_shown, row["Date shown"]);
    assert.equal(p.credits, row.Builders);
    assert.deepEqual(
      p.links.filter((l) => l.kind === "source").map((l) => l.url),
      [...new Set(row["Discovery and evidence URLs"].split(" | "))],
    );
    assert.equal(p.repos.map((r) => r.url).join(" | "), row["Public GitHub"]);
    assert.ok(p.repos.length || p.url);
    if (p.repos.length) assert.equal(p.repos[0].stars, Number(row.Stars));
  }
});
test("shared profiles link builders across projects without merging names alone", () => {
  const records = (name) =>
    new Set(
      data
        .flatMap((p) => p.people)
        .filter((b) => b.name === name)
        .map((b) => b.id),
    );
  assert.equal(records("Connor Zacharias").size, 1);
  assert.equal(records("Esther Carl").size, 2);
  assert.equal(
    data.find((p) => p.id === "cona-uw-floor-plans").people.length,
    2,
  );
  assert.equal(records("teammates").size, 0);
});
test("unavailable source links never appear as public repos", () => {
  const unavailable = data.flatMap((p) =>
    p.links.filter((l) => l.kind === "unavailable"),
  );
  assert.ok(unavailable.length > 0);
  for (const link of unavailable)
    assert.ok(!data.some((p) => p.repos.some((r) => r.url === link.url)));
});

test("builder and project lookups preserve the directory relationships", () => {
  assert.equal(getProject("missing"), undefined);
  assert.equal(getBuilder("missing"), undefined);
  for (const person of listBuilders()) {
    assert.deepEqual(
      getBuilder(person.id).projects.map((p) => p.id),
      data
        .filter((p) => p.people.some((b) => b.id === person.id))
        .map((p) => p.id),
    );
  }
});

test("only unclaimed projects accept their current code, and imports preserve state", async () => {
  const { setRevokeCode, revokeProject } = await import("../lib/db/revoke");
  const [a, b, c] = data;
  assert.equal(await revokeProject(a.id, ""), false);
  assert.equal(await setRevokeCode(a.id, "first"), true);
  assert.equal(await setRevokeCode(a.id, "replacement"), true);
  assert.equal(await setRevokeCode(b.id, "second"), true);
  db.exec(`PRAGMA foreign_keys = ON;
    INSERT INTO users VALUES ('user_1');
    INSERT INTO teams VALUES ('one','Team One'),('two','Team Two');
    INSERT INTO team_members VALUES ('one','user_1'),('two','user_1');`);
  const link = db.prepare("INSERT INTO project_teams VALUES (?,?)");
  link.run(b.id, "one");
  link.run(b.id, "two");
  link.run(c.id, "one");
  assert.throws(() => link.run(b.id, "one"));
  assert.throws(() => link.run(a.id, "missing"));
  refresh();
  assert.equal(getProject(a.id).canRevoke, true);
  assert.equal("revoke_code_hash" in getProject(a.id), false);
  assert.equal(getProject(b.id).canRevoke, false);
  assert.equal(await revokeProject(b.id, "second"), false);
  assert.equal(await setRevokeCode(c.id, "third"), false);
  assert.equal(await revokeProject(a.id, "first"), false);
  assert.equal(await revokeProject(a.id, "replacement"), true);
  assert.equal(await revokeProject(a.id, "replacement"), false);
  refresh();
  assert.equal(getProject(a.id), undefined);
  assert.equal(listProjects().length, rows.length - 1);
  for (const person of a.people) {
    assert.ok(!getBuilder(person.id)?.projects.some((p) => p.id === a.id));
  }
  assert.deepEqual(
    db
      .query("SELECT revoked, revoke_code_hash FROM projects WHERE id=?")
      .get(a.id),
    { revoked: 1, revoke_code_hash: null },
  );
  assert.equal(db.query("SELECT COUNT(*) AS n FROM team_members").get().n, 2);
  assert.equal(db.query("SELECT COUNT(*) AS n FROM project_teams").get().n, 3);
}, 30000);

test("admin access requires an exact verified email and limits test accounts to Clerk development", async () => {
  const { isAdmin } = await import("../lib/admin");
  const list =
    " , First@example.org , second@example.com,admin+clerk_test@example.com";
  assert.ok(isAdmin("first@EXAMPLE.org", true, list));
  assert.ok(isAdmin("second@example.com", true, list));
  assert.ok(!isAdmin("second@example.com", false, list));
  assert.ok(!isAdmin("othersecond@example.com", true, list));
  assert.ok(!isAdmin("", true, list));
  assert.ok(!isAdmin("admin+clerk_test@example.com", true, list, false));
  assert.ok(
    isAdmin("admin+clerk_test@example.com", true, list, true, "development"),
  );
  assert.ok(
    !isAdmin("admin+clerk_test@example.com", true, list, true, "production"),
  );
});

test("admin edits, memberships, visibility and deletions survive imports", async () => {
  const { manage, adminData } = await import("../lib/db/admin");
  const save = (fields) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    return manage(form);
  };
  const id = data[4].id;
  const fields = {
    id,
    name: "Test listing",
    category: "Housing",
    description: "New description",
    builders: "builder | Test Person",
    repos: "https://github.com/owner/test | MIT | 42 | 3",
    source: "https://example.org/",
    team: "club",
  };
  await save({
    action: "team",
    id: "club",
    name: "Club",
    members: "user_2,user_3",
  });
  await save({ ...fields, action: "save" });
  await assert.rejects(
    save({ ...fields, action: "save", source: "javascript:alert(1)" }),
  );
  await save({ ...fields, id: "brand-new", action: "create", team: "club" });
  refresh();
  assert.equal(getProject(id).name, fields.name);
  assert.equal(getProject(id).repos[0].stars, 42);
  assert.equal(getProject(id).people[0].name, "Test Person");
  assert.equal(getProject(id).links[0].url, fields.source);
  assert.equal(adminData(id).project.team_names, "Club");
  assert.equal("revoke_code_hash" in adminData(id).project, false);
  assert.deepEqual(adminData(id).users, []);
  assert.ok(adminData(id).teams.every((t) => t.members === null));
  assert.ok(adminData(undefined, true).users.some((u) => u.id === "user_2"));
  assert.ok(getProject("brand-new"));
  await save({ id, action: "hide" });
  assert.equal(getProject(id), undefined);
  await save({ id, action: "restore" });
  assert.ok(getProject(id));
  await save({ action: "remove-team", id: "club" });
  assert.deepEqual(adminData(id).assigned, []);
  await save({ id, action: "delete", confirm: id });
  refresh();
  assert.equal(adminData(id).project, undefined);
  assert.deepEqual(db.query("PRAGMA foreign_key_check").all(), []);
}, 30000);

let primary = null;
mock.module("@clerk/nextjs/server", () => ({
  currentUser: async () => (primary ? { primaryEmailAddress: primary } : null),
}));
test("admin views and actions deny guests, unverified admins and verified non-admins before database access", async () => {
  const storage = await import("../lib/db/admin");
  const read = spyOn(storage, "adminData").mockImplementation(() => {
    throw Error("unexpected admin read");
  });
  const write = spyOn(storage, "manage").mockImplementation(() => {
    throw Error("unexpected admin write");
  });
  const previous = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "owner@example.org";
  try {
    const { default: Page } = await import("../app/admin/page");
    const { submit } = await import("../app/admin/actions");
    for (const identity of [
      null,
      {
        emailAddress: "owner@example.org",
        verification: { status: "unverified" },
      },
      {
        emailAddress: "other@example.org",
        verification: { status: "verified" },
      },
    ]) {
      primary = identity;
      for (const params of [
        {},
        { edit: "test" },
        { tab: "teams" },
        { create: "1" },
      ]) {
        const result = await Page({ searchParams: Promise.resolve(params) });
        expect(result).toBeDefined();
      }
      for (const action of [
        "save",
        "create",
        "delete",
        "hide",
        "restore",
        "team",
        "create-team",
        "remove-team",
        "user",
        "remove-user",
      ]) {
        const form = new FormData();
        form.set("action", action);
        form.set("id", "test");
        expect(await submit(form)).toBe("Administrator access required.");
      }
    }
    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  } finally {
    read.mockRestore();
    write.mockRestore();
    if (previous === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = previous;
  }
});
