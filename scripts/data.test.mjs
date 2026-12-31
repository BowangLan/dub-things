import { afterAll, test, mock, spyOn, expect } from "bun:test";
import assert from "node:assert/strict";
import { seedDirectory } from "./fixtures.mjs";

process.env.TURSO_DATABASE_URL = "file::memory:";
delete process.env.TURSO_AUTH_TOKEN;
const { database } = await import("../lib/db/client");
const db = database();
afterAll(() => db.close());
await seedDirectory(db);
const {
  listProjects,
  getProject,
  getBuilder,
  listBuilderPage,
  listGroups,
  communityCounts,
  projectCounts,
} = await import("../lib/services/projects");
const { readDirectory, publicProjectIds, projectPreview } =
  await import("../lib/db/directory");
const { projects: data } = await readDirectory();

test("project likes are private, idempotent and scoped to a public project and viewer", async () => {
  const { setProjectLike } = await import("../lib/db/likes");
  const guest = { anonymousId: "browser", userId: null };
  const member = { anonymousId: null, userId: "user_liker" };
  const project = "sample-1";
  const save = (viewer, liked) =>
    setProjectLike(project, liked, viewer, "test");
  try {
    assert.deepEqual(await save(guest, true), { liked: true, likeCount: 1 });
    assert.deepEqual(await save(guest, true), { liked: true, likeCount: 1 });
    assert.deepEqual(await save(member, true), { liked: true, likeCount: 2 });
    assert.deepEqual(await save(member, true), { liked: true, likeCount: 2 });
    const listing = (await listProjects(guest)).find((p) => p.id === project);
    assert.equal(listing.likeCount, 2);
    assert.equal(listing.liked, true);
    assert.equal((await getProject(project, member)).liked, true);
    assert.equal((await getProject(project)).liked, false);
    assert.equal((await getProject("sample-2", guest)).likeCount, 0);
    assert.deepEqual(await save(guest, false), { liked: false, likeCount: 1 });
    assert.deepEqual(await save(guest, false), { liked: false, likeCount: 1 });
    assert.equal((await getProject(project, guest)).liked, false);
    assert.equal((await getProject(project, member)).likeCount, 1);
    assert.equal(
      (await db.execute("SELECT user_id FROM project_likes")).rows[0].user_id,
      member.userId,
    );
    await db.execute("UPDATE projects SET revoked=1 WHERE id='sample-1'");
    assert.equal(await save(member, false), "missing");
    assert.equal(await save(guest, true), "missing");
    assert.equal(
      await setProjectLike("missing", true, member, "test"),
      "missing",
    );
    assert.equal(
      (await db.execute("SELECT * FROM project_likes")).rows.length,
      1,
    );
    await db.execute("DELETE FROM users WHERE id='user_liker'");
    assert.equal(
      (await db.execute("SELECT * FROM project_likes")).rows.length,
      0,
    );
  } finally {
    await db.executeMultiple(`
      UPDATE projects SET revoked=0 WHERE id='sample-1';
      DELETE FROM project_likes;
      DELETE FROM like_attempts;
      DELETE FROM users WHERE id='user_liker';
    `);
  }
});

test("like limits survive cookie rotation, network changes, and concurrent requests", async () => {
  const { setProjectLike } = await import("../lib/db/likes");
  const attempt = async (i, network, liked = true) => {
    const result = await setProjectLike(
      "sample-1",
      liked,
      { userId: null, anonymousId: String(i) },
      network,
    );
    return typeof result === "string" ? result : "saved";
  };
  try {
    const results = await Promise.all(
      Array.from({ length: 15 }, (_, i) => attempt(i, "shared")),
    );
    assert.equal(results.filter((r) => r === "saved").length, 10);
    assert.equal((await getProject("sample-1")).likeCount, 10);
    assert.equal(await attempt(15, "other"), "saved");
    for (let i = 0; i < 20; i++)
      assert.equal(await attempt(130, String(i), false), "saved");
    assert.equal(await attempt(130, "another", false), "limited");
    for (let i = 0; i < 50; i++)
      assert.equal(await attempt(i, "shared", false), "saved");
    assert.equal(await attempt(90, "shared", false), "limited");
    await db.execute(
      "UPDATE like_attempts SET attempted_at = unixepoch() - 61",
    );
    assert.equal(await attempt(130, "shared", false), "saved");
    assert.equal(await attempt(99, "shared"), "limited");
    await db.execute(
      "UPDATE like_attempts SET attempted_at = unixepoch() - 3601",
    );
    assert.equal(await attempt(99, "shared"), "saved");
    assert.equal(
      (await db.execute("SELECT * FROM like_attempts")).rows.length,
      1,
    );
  } finally {
    await db.executeMultiple(
      "DELETE FROM project_likes; DELETE FROM like_attempts;",
    );
  }
});

test("directory preserves listing order, credits, date precision, links and repository details", () => {
  assert.equal(data.length, 40);
  const [first, second] = data;
  assert.equal(first.name, "Sample 01");
  assert.equal(first.date_shown, "2026-01");
  assert.equal(first.credits, "Example Builder");
  assert.deepEqual(
    first.people.map((p) => p.id),
    ["example", "another"],
  );
  assert.deepEqual(first.links, [
    { kind: "source", url: "https://example.org/source" },
  ]);
  assert.equal(first.repos[0].stars, 42);
  assert.equal(second.links[0].kind, "unavailable");
  assert.deepEqual(second.repos, []);
});

test("builder and project lookups preserve the directory relationships", async () => {
  assert.equal(await getProject("missing"), undefined);
  assert.equal(await getBuilder("missing"), undefined);
  const { people } = await listBuilderPage({ query: "", offset: 0 });
  assert.deepEqual(
    people.map((person) => person.id),
    ["another", "example"],
  );
  for (const person of people) {
    assert.deepEqual(
      (await getBuilder(person.id)).projects.map((p) => p.id),
      data
        .filter((p) => p.people.some((b) => b.id === person.id))
        .map((p) => p.id),
    );
  }
});

test("builder pages are stable across name ties and search all public credits", async () => {
  const page = (query, offset = 0) => listBuilderPage({ query, offset });
  try {
    await db.executeMultiple(`
      WITH RECURSIVE seq(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM seq WHERE n<38)
      INSERT INTO people (id, name)
      SELECT printf('paged-%02d', n), CASE WHEN n%2 THEN 'Paged Builder' ELSE 'pAGED builder' END
      FROM seq;
      INSERT INTO project_people SELECT 'sample-1', id FROM people WHERE id LIKE 'paged-%';
      INSERT INTO project_people SELECT 'sample-2', id FROM people WHERE id LIKE 'paged-%';
      UPDATE people SET github_profile_url = 'https://github.com/myHandle',
        linkedin_url = 'https://www.linkedin.com/in/another-slug/' WHERE id = 'paged-38';
      INSERT INTO people (id, name) VALUES ('paged-private', 'Paged Builder');
    `);
    const first = await page(" paged ");
    assert.equal(first.total, 38);
    assert.equal(first.people.length, 36);
    assert.equal(first.nextOffset, 36);
    const last = await page("PAGED", first.nextOffset);
    assert.equal(last.total, 38);
    assert.equal(last.nextOffset, null);
    assert.deepEqual(
      [...first.people, ...last.people].map((person) => person.id),
      Array.from(
        { length: 38 },
        (_, i) => `paged-${String(i + 1).padStart(2, "0")}`,
      ),
    );
    assert.deepEqual(await page("paged", 38), {
      people: [],
      total: 38,
      nextOffset: null,
    });
    for (const query of [" @MYhandle ", "another-SLUG"]) {
      assert.deepEqual(await page(query), {
        people: [last.people[1]],
        total: 1,
        nextOffset: null,
      });
    }
    await db.execute("UPDATE people SET name='Élise [Wu]' WHERE id='paged-38'");
    for (const query of ["élise", "ÉLISE", "[Wu]"]) {
      assert.deepEqual(
        (await page(query)).people.map((p) => p.id),
        ["paged-38"],
      );
    }
    for (const query of [
      "github.com",
      "linkedin.com",
      "%",
      "_",
      "*",
      "?",
      "[a-z]",
    ]) {
      assert.equal((await page(query)).total, 0);
    }
  } finally {
    await db.executeMultiple(`
      DELETE FROM project_people WHERE person_id LIKE 'paged-%';
      DELETE FROM people WHERE id LIKE 'paged-%';
    `);
  }
});

test("clubs and events have independent builder and project lists", async () => {
  const ids = (rows) => rows.map((row) => row.id);
  const another = await getBuilder("another");
  assert.deepEqual(ids(another.clubs), ["code", "robotics"]);
  assert.deepEqual(ids(another.events), ["demo"]);
  assert.deepEqual(ids((await getProject("sample-1")).events), [
    "expo",
    "demo",
  ]);
  assert.deepEqual(ids((await getProject("sample-3")).events), []);
  const [expo, demo] = await listGroups("events");
  assert.deepEqual(ids(expo.builders), ["example"]);
  assert.deepEqual(ids(demo.builders), ["another", "example"]);
  assert.deepEqual(ids(demo.projects), ["sample-1", "sample-2"]);
  assert.deepEqual(ids((await listGroups("clubs"))[0].builders), [
    "another",
    "example",
  ]);
});

test("public summaries, counts and connections exclude hidden projects", async () => {
  assert.deepEqual(await communityCounts(), {
    builders: 2,
    clubs: 2,
    events: 2,
  });
  assert.deepEqual(await projectCounts(), { total: 40, extra: 0 });
  assert.deepEqual(
    (await listProjects()).map((p) => p.id),
    data.map((p) => p.id),
  );
  assert.deepEqual(await getProject(data[0].id), data[0]);
  await db.execute("UPDATE projects SET revoked=1 WHERE source_order<=3");
  try {
    assert.deepEqual(await communityCounts(), {
      builders: 0,
      clubs: 0,
      events: 0,
    });
    assert.deepEqual(await projectCounts(), { total: 37, extra: 0 });
    assert.deepEqual(await listBuilderPage({ query: "", offset: 0 }), {
      people: [],
      total: 0,
      nextOffset: null,
    });
    assert.equal(await getBuilder("another"), undefined);
    assert.deepEqual(await listGroups("events"), []);
    assert.deepEqual(await listGroups("clubs"), []);
    assert.equal((await listProjects())[0].id, "sample-4");
  } finally {
    await db.execute("UPDATE projects SET revoked=0 WHERE source_order<=3");
  }
});

test("only unclaimed projects accept their current code", async () => {
  const { setRevokeCode, revokeProject } = await import("../lib/db/revoke");
  const [a, b, c] = data;
  assert.equal(await revokeProject(a.id, ""), false);
  assert.equal(await setRevokeCode(a.id, "first"), true);
  assert.equal(await setRevokeCode(a.id, "replacement"), true);
  assert.equal(await setRevokeCode(b.id, "second"), true);
  await db.executeMultiple(`PRAGMA foreign_keys = ON;
    INSERT INTO users (id) VALUES ('user_1');
    INSERT INTO teams VALUES ('one','Team One'),('two','Team Two');
    INSERT INTO team_members(team_id,user_id) VALUES ('one','user_1'),('two','user_1');`);
  const link = (...args) =>
    db.execute({ sql: "INSERT INTO project_teams VALUES (?,?)", args });
  await link(b.id, "one");
  await link(b.id, "two");
  await link(c.id, "one");
  await assert.rejects(link(b.id, "one"));
  await assert.rejects(link(a.id, "missing"));
  assert.equal((await getProject(a.id)).claimed, false);
  assert.equal((await getProject(b.id)).claimed, true);
  assert.equal((await getProject(c.id)).claimed, true);
  assert.equal((await getProject(a.id)).canRevoke, true);
  assert.equal("revoke_code_hash" in (await getProject(a.id)), false);
  assert.equal((await getProject(b.id)).canRevoke, false);
  assert.equal(await revokeProject(b.id, "second"), false);
  assert.equal(await setRevokeCode(c.id, "third"), false);
  assert.equal(await revokeProject(a.id, "first"), false);
  assert.equal(await revokeProject(a.id, "replacement"), true);
  assert.equal(await revokeProject(a.id, "replacement"), false);
  assert.equal(await getProject(a.id), undefined);
  assert.equal(await projectPreview(a.id), undefined);
  assert.ok(!(await publicProjectIds()).some(({ id }) => id === a.id));
  assert.deepEqual(
    (await listGroups("clubs")).map((c) => c.id),
    ["code"],
  );
  for (const event of await listGroups("events")) {
    assert.ok(!event.projects.some((p) => p.id === a.id));
    assert.ok(!event.builders.some((b) => b.id === "another"));
  }
  assert.equal((await listProjects()).length, data.length - 1);
  for (const person of a.people) {
    assert.ok(
      !(await getBuilder(person.id))?.projects.some((p) => p.id === a.id),
    );
  }
  assert.deepEqual(
    {
      ...(
        await db.execute({
          sql: "SELECT revoked, revoke_code_hash FROM projects WHERE id=?",
          args: [a.id],
        })
      ).rows[0],
    },
    { revoked: 1, revoke_code_hash: null },
  );
  assert.equal(
    (await db.execute("SELECT COUNT(*) AS n FROM team_members")).rows[0].n,
    2,
  );
  assert.equal(
    (await db.execute("SELECT COUNT(*) AS n FROM project_teams")).rows[0].n,
    3,
  );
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

test("admin builder edits preserve omitted profiles, validate ownership and unlink independently", async () => {
  const { manage, adminData } = await import("../lib/db/admin");
  const id = "profiles-example";
  const profile = {
    id: "primary-builder",
    github_id: null,
    name: "Primary Builder",
    linkedin_url: "https://www.linkedin.com/in/primary-builder/",
    github_profile_url: "https://github.com/PrimaryBuilder",
    website_url: "https://primary.example.org",
  };
  const edit = (action, changes = {}, secondBuilder = false) => {
    const form = new FormData();
    for (const [field, value] of Object.entries({
      id,
      action,
      name: "Profiles example",
      category: "Housing",
      description: "Profiles",
      platforms: "Web",
      builder_id: profile.id,
      builder_name: profile.name,
      ...changes,
    }))
      form.set(field, value);
    if (secondBuilder) {
      form.append("builder_id", "secondary-builder");
      form.append("builder_name", "Secondary Builder");
    }
    return manage(form);
  };
  await edit(
    "create",
    {
      "linkedin_url.0": profile.linkedin_url,
      "github_profile_url.0": profile.github_profile_url,
      "website_url.0": profile.website_url,
      "website_url.1": "https://secondary.example.org",
    },
    true,
  );
  const builders = async () => (await adminData(id)).builders;
  try {
    assert.deepEqual(await builders(), [
      profile,
      {
        id: "secondary-builder",
        github_id: null,
        name: "Secondary Builder",
        linkedin_url: null,
        github_profile_url: null,
        website_url: "https://secondary.example.org",
      },
    ]);
    for (const changes of [
      { "github_profile_url.0": "https://github.com/example/repo" },
      { "github_profile_url.0": "https://github.com/example/" },
      { "linkedin_url.0": "https://linkedin.com/in/example" },
      { "linkedin_url.0": "https://linkedin.com/company/example" },
      { "website_url.0": profile.linkedin_url },
      { "website_url.0": "javascript:alert(1)" },
      { "github_profile_url.1": "https://github.com/primarybuilder" },
      { "linkedin_url.1": "https://www.linkedin.com/in/PRIMARY-builder/" },
    ])
      await assert.rejects(edit("save", changes, true));
    assert.deepEqual((await builders())[0], profile);
    await edit("save", { "linkedin_url.0": "" });
    assert.deepEqual(await builders(), [{ ...profile, linkedin_url: null }]);
    const secondary = await db.execute(
      "SELECT website_url FROM people WHERE id='secondary-builder'",
    );
    assert.equal(
      secondary.rows[0].website_url,
      "https://secondary.example.org",
    );
  } finally {
    await edit("delete", { confirm: id });
    await db.execute(
      "DELETE FROM people WHERE id IN ('primary-builder','secondary-builder')",
    );
  }
});

test("admin edits, memberships, visibility and deletions persist", async () => {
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
    platforms: "Desktop",
    category: "Housing",
    campus: "Tacoma",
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
  for (const category of ["All projects", "Unknown"]) {
    await assert.rejects(
      save({ ...fields, action: "save", category }),
      /Choose a category from the list/,
    );
  }
  for (const campus of ["UW", "Tri-campus", "seattle"]) {
    await assert.rejects(
      save({ ...fields, action: "save", campus }),
      /Choose a campus from the list/,
    );
  }
  await save({ ...fields, action: "save", campus: "" });
  assert.equal((await getProject(id)).campus, null);
  await save({ ...fields, action: "save" });
  assert.equal((await getProject(id)).campus, "Tacoma");
  await assert.rejects(
    save({ ...fields, action: "save", source: "javascript:alert(1)" }),
  );
  await assert.rejects(
    save({ ...fields, action: "save", name: "Not committed", team: "unknown" }),
  );
  await save({ ...fields, id: "brand-new", action: "create", team: "club" });
  assert.equal((await getProject(id)).name, fields.name);
  assert.equal((await getProject(id)).repos[0].stars, 42);
  assert.equal((await getProject(id)).people[0].name, "Test Person");
  assert.equal((await getProject(id)).links[0].url, fields.source);
  assert.equal((await adminData(id)).project.team_names, "Club");
  assert.equal("revoke_code_hash" in (await adminData(id)).project, false);
  assert.deepEqual((await adminData(id)).users, []);
  assert.ok((await adminData(id)).teams.every((t) => t.members === null));
  assert.ok(
    (await adminData(undefined, true)).users.some((u) => u.id === "user_2"),
  );
  assert.ok(await getProject("brand-new"));
  await save({ id, action: "hide" });
  assert.equal(await getProject(id), undefined);
  await save({ id, action: "restore" });
  assert.ok(await getProject(id));
  await save({ action: "remove-team", id: "club" });
  assert.deepEqual((await adminData(id)).assigned, []);
  await save({ id, action: "delete", confirm: id });
  assert.equal((await adminData(id)).project, undefined);
  assert.deepEqual((await db.execute("PRAGMA foreign_key_check")).rows, []);
}, 30000);

let primary = null;
let oauth = null;
mock.module("@clerk/tanstack-react-start/server", () => ({
  auth: async () => ({ userId: primary ? "user_session" : null }),
  clerkClient: () => ({
    authenticateRequest: async (_, options) => {
      assert.deepEqual(options, {
        acceptsToken: "oauth_token",
        audience: "https://directory.example/mcp",
      });
      return { toAuth: () => oauth };
    },
    users: {
      getUser: async (id) => {
        if (id === "user_session") return { id, primaryEmailAddress: primary };
        assert.equal(id, "user_admin");
        return { primaryEmailAddress: primary };
      },
    },
  }),
}));
test("signed-in likes use the Clerk session and ignore extra client arguments", async () => {
  const request = await import("@tanstack/react-start/server");
  const headers = spyOn(request, "getRequestHeaders").mockReturnValue(
    new Headers(),
  );
  try {
    primary = { emailAddress: "liker@example.org" };
    const { saveLike } = await import("../app/public/projects/like.server");
    assert.deepEqual(await saveLike("sample-12", true, "user_other"), {
      liked: true,
      likeCount: 1,
    });
    const { rows } = await db.execute(
      "SELECT user_id, anonymous_id FROM project_likes WHERE project_id='sample-12'",
    );
    assert.equal(rows[0].user_id, "user_session");
    assert.equal(rows[0].anonymous_id, null);
  } finally {
    primary = null;
    headers.mockRestore();
    await db.executeMultiple(
      "DELETE FROM users WHERE id='user_session'; DELETE FROM like_attempts;",
    );
  }
});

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
    const { loadAdmin } = await import("../app/admin/load.server");
    const { GET } = await import("../app/api/admin-access/route");
    const { submit, updateRevokeCode, reviewRevokeRequest } =
      await import("../app/admin/actions.server");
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
      expect(await (await GET()).json()).toBeNull();
      const { save } = await import("../app/admin/featured/actions.server");
      expect(await save({ deny: "invalid" })).toBe(
        "Administrator access required.",
      );
      for (const decision of ["accept", "decline"]) {
        expect(await reviewRevokeRequest("test", decision)).toEqual({
          error: "Administrator access required.",
        });
      }
      for (const action of ["generate", "clear"]) {
        expect(await updateRevokeCode("sample-4", action)).toEqual({
          error: "Administrator access required.",
        });
      }
      for (const params of [
        {},
        { edit: "test" },
        { tab: "teams" },
        { tab: "featured" },
        { tab: "claims" },
        { tab: "revoke-requests" },
        { create: "1" },
      ]) {
        const result = await loadAdmin(params);
        expect(result).toBeNull();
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
        "approve-claim",
        "decline-claim",
      ]) {
        const form = new FormData();
        form.set("action", action);
        form.set("id", "test");
        expect(await submit(form)).toBe("Administrator access required.");
      }
    }
    primary = {
      emailAddress: "owner@example.org",
      verification: { status: "verified" },
    };
    const response = await GET();
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toBe("user_session");
    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  } finally {
    primary = null;
    read.mockRestore();
    write.mockRestore();
    if (previous === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = previous;
  }
});

test("public removal requests require admin review and a one-time project code", async () => {
  const { requestRevoke, revokeProject } = await import("../lib/db/revoke");
  const { reviewRevokeRequest } = await import("../app/admin/actions.server");
  const { adminData, manage, revokeRequestHistory } =
    await import("../lib/db/admin");
  const previous = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "owner@example.org";
  primary = {
    emailAddress: "owner@example.org",
    verification: { status: "verified" },
  };
  const id = "sample-39";
  const form = new FormData();
  const requests = async () =>
    (await adminData()).revokeRequests.filter((r) => r.project_id === id);
  try {
    form.set("name", " Builder ");
    form.set("email", "bad address");
    assert.ok((await requestRevoke(id, form)).error);
    form.set("email", "Builder@example.org");
    form.set("additional_info", " Retired ");
    assert.ok((await requestRevoke("missing", form)).error);
    assert.ok((await requestRevoke(id, form)).success);
    form.set("email", "builder@example.org");
    assert.ok((await requestRevoke(id, form)).success);
    const rows = await requests();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, "Builder");
    assert.equal(rows[0].additional_info, "Retired");
    assert.equal(rows[0].email, "builder@example.org");
    assert.equal((await getProject(id)).canRevoke, false);
    assert.deepEqual(await reviewRevokeRequest(rows[0].id, "decline"), {
      code: null,
    });
    assert.equal((await requests()).length, 0);
    assert.ok((await reviewRevokeRequest(rows[0].id, "accept")).error);
    await requestRevoke(id, form);
    form.set("email", "other@example.org");
    await requestRevoke(id, form);
    const [first, other] = await requests();
    const { code } = await reviewRevokeRequest(first.id, "accept");
    assert.match(code, /^[0-9a-f]{8}$/);
    assert.equal((await requests()).length, 0);
    assert.ok((await reviewRevokeRequest(other.id, "accept")).error);
    assert.equal((await getProject(id)).canRevoke, true);
    await requestRevoke(id, form);
    const [pending] = await requests();
    assert.equal(await revokeProject("sample-40", code), false);
    assert.equal(await revokeProject(id, code), true);
    assert.equal(await revokeProject(id, code), false);
    assert.ok((await requestRevoke(id, form)).error);
    const history = (await revokeRequestHistory()).filter(
      (r) => r.project_id === id,
    );
    assert.deepEqual(
      history.map((r) => [r.id, r.resolution]),
      [
        [pending.id, "closed"],
        [other.id, "closed"],
        [first.id, "accepted"],
        [rows[0].id, "declined"],
      ],
    );
    assert.ok(history.every((r) => r.resolved_at >= r.created_at));
    assert.equal(history[2].additional_info, "Retired");
    assert.ok((await reviewRevokeRequest(first.id, "decline")).error);
    form.set("action", "restore");
    form.set("id", id);
    await manage(form);
  } finally {
    primary = null;
    if (previous === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = previous;
  }
});

test("admins can generate, replace and clear codes only on published unclaimed listings", async () => {
  const { updateRevokeCode } = await import("../app/admin/actions.server");
  const { revokeProject } = await import("../lib/db/revoke");
  const { manage } = await import("../lib/db/admin");
  const previous = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "owner@example.org";
  primary = {
    emailAddress: "owner@example.org",
    verification: { status: "verified" },
  };
  const id = "sample-4";
  try {
    const first = await updateRevokeCode(id, "generate");
    assert.match(first.code, /^[0-9a-f]{8}$/);
    assert.equal((await getProject(id)).canRevoke, true);
    const next = await updateRevokeCode(id, "generate");
    assert.match(next.code, /^[0-9a-f]{8}$/);
    assert.equal(await revokeProject(id, first.code), false);
    assert.deepEqual(await updateRevokeCode(id, "clear"), { code: null });
    assert.equal((await getProject(id)).canRevoke, false);
    assert.equal(await revokeProject(id, next.code), false);
    const form = new FormData();
    form.set("id", id);
    form.set("action", "save");
    form.set("code", "manual");
    await assert.rejects(manage(form), /Manage revoke codes separately/);
    const current = await updateRevokeCode(id, "generate");
    assert.equal(await revokeProject(id, current.code), true);
    assert.ok((await updateRevokeCode(id, "generate")).error);
    form.delete("code");
    form.set("action", "restore");
    await manage(form);
  } finally {
    primary = null;
    if (previous === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = previous;
  }
});

test("MCP requires audience-bound OAuth and a verified primary admin email", async () => {
  const { POST } = await import("../app/mcp/route");
  const { GET } = await import("../app/mcp/metadata");
  const settings = {
    MCP_RESOURCE_URL: "https://directory.example/mcp",
    ADMIN_EMAILS: "owner@example.org",
    VITE_CLERK_PUBLISHABLE_KEY:
      "pk_test_" + btoa("example.clerk.accounts.dev$"),
  };
  const previous = { ...process.env };
  Object.assign(process.env, settings);
  const request = (headers = {}) =>
    POST(
      new Request(settings.MCP_RESOURCE_URL, {
        method: "POST",
        headers: {
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          ...headers,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        }),
      }),
    );
  try {
    const challenge = await request();
    assert.equal(challenge.status, 401);
    assert.match(
      challenge.headers.get("www-authenticate"),
      /oauth-protected-resource\/mcp/,
    );
    assert.equal((await GET().json()).resource, settings.MCP_RESOURCE_URL);
    const bearer = { authorization: "Bearer example" };
    assert.equal((await request(bearer)).status, 401);
    oauth = {
      tokenType: "oauth_token",
      isAuthenticated: true,
      userId: "user_admin",
      scopes: ["profile"],
    };
    primary = {
      emailAddress: "owner@example.org",
      verification: { status: "unverified" },
    };
    assert.equal((await request(bearer)).status, 403);
    primary = {
      emailAddress: "other@example.org",
      verification: { status: "verified" },
    };
    assert.equal((await request(bearer)).status, 403);
    primary.emailAddress = "OWNER@example.org";
    assert.equal(
      (await request({ ...bearer, origin: "https://other.example" })).status,
      403,
    );
    const response = await request(bearer);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).result.tools.length, 6);
    delete process.env.ADMIN_EMAILS;
    assert.equal((await request(bearer)).status, 403);
    delete process.env.MCP_RESOURCE_URL;
    assert.equal((await request(bearer)).status, 503);
  } finally {
    for (const key of Object.keys(settings)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    primary = oauth = null;
  }
});

test("MCP edits unclaimed projects atomically and protects claimed shared entities", async () => {
  const { directoryServer } = await import("../lib/mcp");
  const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
  const { InMemoryTransport } =
    await import("@modelcontextprotocol/sdk/inMemory.js");
  const [left, right] = InMemoryTransport.createLinkedPair();
  const server = directoryServer();
  const client = new Client({ name: "test", version: "1" });
  await server.connect(left);
  await client.connect(right);
  const call = async (name, args, denied = false) => {
    const response = await client.callTool({ name, arguments: args });
    assert.equal(!!response.isError, denied, response.content[0].text);
    if (!denied) return JSON.parse(response.content[0].text);
  };
  const id = "mcp-example",
    other = "mcp-other";
  const person = { id: "mcp-builder", name: "MCP Builder" };
  const project = {
    name: "MCP Example",
    platforms: ["Web", "Mobile"],
    category: "Housing",
    campus: "Bothell",
    description: "Original",
    people: [
      {
        ...person,
        linkedin_url: "https://www.linkedin.com/in/mcp-builder/",
        github_profile_url: "https://github.com/MCP-Builder",
        website_url: "https://builder.example.org",
      },
    ],
    repositories: [{ url: "https://github.com/Org/Example", stars: 7 }],
    links: [{ kind: "profile", url: "https://example.org" }],
  };
  try {
    await call("create_project", { id, project });
    await call("create_project", {
      id: other,
      project: { ...project, campus: undefined, people: [person] },
    });
    assert.equal((await call("get_project", { id: other })).campus, null);
    for (const people of [
      [{ ...person, github_profile_url: "https://github.com/example/repo" }],
      [{ ...person, github_profile_url: "https://github.com/bad--handle" }],
      [{ ...person, linkedin_url: "https://www.linkedin.com/in/example" }],
      [{ ...person, linkedin_url: project.people[0].github_profile_url }],
      [{ ...person, website_url: project.people[0].linkedin_url }],
      [
        {
          ...person,
          id: "duplicate",
          github_profile_url: "https://github.com/mcp-builder",
        },
      ],
      [
        person,
        {
          ...person,
          id: "duplicate",
          linkedin_url: "https://www.linkedin.com/in/MCP-BUILDER/",
        },
      ],
    ])
      await call("update_project", { id: other, changes: { people } }, true);
    await call("update_project", {
      id: other,
      changes: { people: [{ ...person, website_url: null }] },
    });
    assert.deepEqual((await call("get_project", { id })).people, [
      { ...project.people[0], website_url: null },
    ]);
    await call("update_project", {
      id,
      changes: {
        people: [{ ...person, website_url: project.people[0].website_url }],
      },
    });
    await call(
      "update_project",
      { id, changes: { category: "Unknown" } },
      true,
    );
    await call("update_project", { id, changes: { campus: "UW" } }, true);
    await call("update_project", { id, changes: { description: "Edited" } });
    const listing = await call("get_project", { id });
    assert.equal(listing.description, "Edited");
    assert.deepEqual(listing.platforms, project.platforms);
    for (const platforms of [[], ["Game"], ["Web", "Web"]]) {
      await call("update_project", { id, changes: { platforms } }, true);
    }
    assert.equal(listing.campus, "Bothell");
    await call("update_project", { id, changes: { campus: null } });
    assert.equal((await call("get_project", { id })).campus, null);
    assert.deepEqual(listing.people, project.people);
    assert.deepEqual(listing.links, project.links);
    assert.equal(listing.repositories[0].stars, 7);
    assert.ok(!("revoke_code_hash" in listing));
    await db.executeMultiple(
      "INSERT INTO teams VALUES ('mcp-team','MCP Team')",
    );
    await db.execute({
      sql: "INSERT INTO project_teams VALUES (?, 'mcp-team')",
      args: [id],
    });
    assert.deepEqual(
      (await call("list_projects", { search: "MCP Builder" })).map((p) => p.id),
      [other],
    );
    await call("get_project", { id }, true);
    await call("update_project", { id, changes: { name: "Denied" } }, true);
    await call("set_project_visibility", { id, visible: false }, true);
    await call("delete_project", { id, confirm: id }, true);
    await call("update_project", { id: other, changes: { people: [person] } });
    for (const changes of [
      { people: [{ id: "mcp-builder", name: "Changed" }] },
      {
        people: [
          { ...person, github_profile_url: "https://github.com/Edited" },
        ],
      },
      { people: [{ ...person, linkedin_url: null }] },
      { people: [{ ...person, website_url: "https://changed.example.org" }] },
      { repositories: [{ url: "https://github.com/org/example", stars: 8 }] },
      { links: [{ kind: "source", url: "http://example.org" }] },
      { team: "mcp-team" },
    ])
      await call(
        "update_project",
        { id: other, changes: { name: "Rollback", ...changes } },
        true,
      );
    const unchanged = await call("get_project", { id: other });
    assert.equal(unchanged.name, project.name);
    assert.equal(unchanged.repositories[0].stars, 7);
    assert.deepEqual(unchanged.people, project.people);
    await call("update_project", {
      id: other,
      changes: { people: [], links: [], repositories: [] },
    });
    assert.deepEqual((await call("get_project", { id: other })).people, []);
    assert.deepEqual(
      (await getProject(id)).people,
      project.people.map((person) => ({ ...person, avatar_url: null })),
    );
    await call("set_project_visibility", { id: other, visible: false });
    assert.equal(await getProject(other), undefined);
    await call("set_project_visibility", { id: other, visible: true });
    await call("delete_project", { id: other, confirm: id }, true);
    await call("delete_project", { id: other, confirm: other });
    await call("get_project", { id: other }, true);
  } finally {
    await client.close();
    await server.close();
  }
});

test("Clerk webhooks verify deliveries and sync profiles without changing teams", async () => {
  const { POST } = await import("../app/api/webhooks/clerk/route");
  const { createHmac, randomBytes } = await import("node:crypto");
  const secret = randomBytes(32);
  const previous = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  const deliver = async (type, data = { id: "user_sync" }, tamper = false) => {
    const body = JSON.stringify({ type, data });
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = createHmac("sha256", secret)
      .update(`msg_test.${timestamp}.${body}`)
      .digest("base64");
    const request = new Request("https://example.org/api/webhooks/clerk", {
      method: "POST",
      headers: {
        "svix-id": "msg_test",
        "svix-timestamp": timestamp,
        "svix-signature": `v1,${signature}`,
      },
      body: tamper ? body + " " : body,
    });
    return (await POST(request)).status;
  };
  const count = async (sql) => (await db.execute(sql)).rows[0].n;
  const userRow = async () =>
    (await db.execute("SELECT id, name, email FROM users WHERE id='user_sync'"))
      .rows[0];
  const users = "SELECT count(*) AS n FROM users WHERE id='user_sync'";
  const members = "SELECT count(*) AS n FROM team_members WHERE team_id='sync'";
  try {
    delete process.env.CLERK_WEBHOOK_SIGNING_SECRET;
    assert.equal(await deliver("user.created"), 503);
    process.env.CLERK_WEBHOOK_SIGNING_SECRET =
      "whsec_" + secret.toString("base64");
    assert.equal(await deliver("user.created", { id: "user_sync" }, true), 400);
    assert.equal(await deliver("user.deleted", { id: null }), 400);
    assert.equal(await deliver("session.created"), 204);
    assert.equal(await count(users), 0);

    assert.equal(
      await deliver("user.created", {
        id: "user_sync",
        first_name: "Ada",
        last_name: "Lovelace",
        primary_email_address_id: "email_primary",
        email_addresses: [
          { id: "email_other", email_address: "other@example.org" },
          { id: "email_primary", email_address: "ADA@Example.org " },
        ],
      }),
      204,
    );
    assert.equal(await count(users), 1);
    assert.deepEqual(
      { ...(await userRow()) },
      { id: "user_sync", name: "Ada Lovelace", email: "ada@example.org" },
    );
    await db.executeMultiple(`
      INSERT INTO teams VALUES ('sync','Sync');
      INSERT INTO users (id) VALUES ('user_other');
      INSERT INTO team_members(team_id,user_id) VALUES ('sync','user_sync'),('sync','user_other');
    `);
    assert.equal(
      await deliver("user.created", {
        id: "user_sync",
        first_name: "Ada",
        last_name: "Lovelace",
        primary_email_address_id: "email_primary",
        email_addresses: [
          { id: "email_primary", email_address: "ada@example.org" },
        ],
      }),
      204,
    );
    assert.equal(
      await deliver("user.updated", {
        id: "user_sync",
        first_name: null,
        last_name: null,
        username: "adalovelace",
        primary_email_address_id: "email_new",
        email_addresses: [
          { id: "email_new", email_address: "ada.new@example.org" },
        ],
      }),
      204,
    );
    assert.deepEqual(
      { ...(await userRow()) },
      { id: "user_sync", name: "adalovelace", email: "ada.new@example.org" },
    );
    assert.equal(await deliver("user.deleted", { id: "user_sync" }, true), 400);
    assert.equal(await count(members), 2);
    assert.equal(await deliver("user.deleted"), 204);
    assert.equal(await deliver("user.deleted"), 204);
    assert.equal(await count(users), 0);
    assert.equal(await count(members), 1);
  } finally {
    if (previous === undefined) delete process.env.CLERK_WEBHOOK_SIGNING_SECRET;
    else process.env.CLERK_WEBHOOK_SIGNING_SECRET = previous;
  }
});

test("only the invited account can join, and only owners manage membership", async () => {
  const { dashboardData, updateDashboard } =
    await import("../lib/db/dashboard");
  const owner = { id: "owner", email: "owner@example.org", name: "Owner" };
  const member = { id: "member", email: "member@example.org", name: "Member" };
  const outsider = {
    id: "outsider",
    email: "other@example.org",
    name: "Other",
  };
  const save = (user, action, fields = {}) =>
    updateDashboard(user, formData({ action, ...fields }));
  await save(owner, "create-team", { name: "Student Team" });
  const [group] = (await dashboardData(owner)).groups;
  assert.ok(group.owner);
  const team = group.id;
  const invite = () =>
    save(owner, "invite", { team, email: member.email.toUpperCase() });
  await invite();
  assert.equal((await dashboardData(member)).invitations[0].team, team);
  assert.deepEqual((await dashboardData(outsider)).invitations, []);
  await assert.rejects(save(outsider, "accept", { team, email: member.email }));
  await save(owner, "cancel-invite", { team, email: member.email });
  await assert.rejects(save(member, "accept", { team }));
  await invite();
  await db.execute({
    sql: "UPDATE team_invites SET expires_at=0 WHERE team_id=?",
    args: [team],
  });
  await assert.rejects(save(member, "accept", { team }));
  await invite();
  await save(member, "decline", { team });
  await assert.rejects(save(member, "accept", { team }));
  await invite();
  await save(member, "accept", { team });
  await assert.rejects(save(member, "accept", { team }));
  assert.equal((await dashboardData(member)).members.length, 2);
  assert.equal((await dashboardData(outsider)).members.length, 0);
  for (const action of [
    "rename",
    "invite",
    "remove",
    "delete-team",
    "transfer",
    "claim",
  ]) {
    await assert.rejects(
      save(member, action, { team, member: owner.id, name: "New" }),
      /owner/,
    );
  }
  await assert.rejects(save(owner, "leave", { team }));
  await save(owner, "rename", { team, name: "Renamed" });
  await save(owner, "transfer", { team, member: member.id });
  await assert.rejects(save(owner, "delete-team", { team }));
  await save(owner, "leave", { team });
  assert.equal((await dashboardData(owner)).groups.length, 0);
  await save(member, "delete-team", { team });
  assert.equal((await dashboardData(member)).groups.length, 0);
});

function formData(fields) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  return form;
}

test("admins review ownership and only current members can edit public project fields", async () => {
  const { dashboardData, updateDashboard } =
    await import("../lib/db/dashboard");
  const { adminData, manage } = await import("../lib/db/admin");
  const { setRevokeCode } = await import("../lib/db/revoke");
  const owner = {
    id: "creator",
    email: "creator@example.org",
    name: "Creator",
  };
  const member = { id: "helper", email: "helper@example.org", name: "Helper" };
  const other = {
    id: "unrelated",
    email: "unrelated@example.org",
    name: "Unrelated",
  };
  const save = (user, action, fields = {}) =>
    updateDashboard(user, formData({ action, ...fields }));
  const review = (action, id) => manage(formData({ action, id }));
  const project = "sample-12";
  await setRevokeCode(project, "secret");
  await save(owner, "create-team", { name: "Builders" });
  await save(other, "create-team", { name: "Competitor" });
  const team = (await dashboardData(owner)).groups[0].id;
  const claim = { team, project, evidence: "Proof" };
  const fields = {
    project,
    name: "Edited",
    description: "Team work",
    category: "Housing",
    platforms: "Web",
    url: "https://example.org",
    repos: "https://github.com/Example/Sample",
    score: "10",
    team: "other",
    revoked: "1",
  };
  await save(owner, "claim", claim);
  await assert.rejects(save(owner, "claim", claim));
  await assert.rejects(save(owner, "save-project", fields));
  await assert.rejects(save(owner, "approve-claim", claim));
  const first = (await adminData()).claims[0];
  assert.equal(first.email, owner.email);
  await review("decline-claim", first.id);
  assert.ok((await dashboardData(owner)).claims[0].declined);
  await save(owner, "claim", claim);
  await assert.rejects(review("approve-claim", first.id));
  await save(other, "claim", {
    ...claim,
    team: (await dashboardData(other)).groups[0].id,
  });
  const [request, competing] = (await adminData()).claims;
  await review("approve-claim", request.id);
  await assert.rejects(review("approve-claim", competing.id));
  assert.deepEqual((await adminData(project)).assigned, [team]);
  assert.equal((await adminData(project)).project.has_code, 0);
  await assert.rejects(save(owner, "claim", claim));
  await assert.rejects(save(owner, "delete-team", { team }));
  await assert.rejects(save(other, "save-project", fields));
  assert.deepEqual((await dashboardData(other)).listings, []);
  await save(owner, "invite", { team, email: member.email });
  await save(member, "accept", { team });
  assert.equal((await dashboardData(member)).listings[0].id, project);
  await assert.rejects(
    save(member, "save-project", { ...fields, url: "javascript:alert(1)" }),
  );
  await assert.rejects(
    save(member, "save-project", {
      ...fields,
      repos: "https://other.example/test",
    }),
  );
  await save(member, "save-project", fields);
  const edited = await getProject(project);
  assert.equal(edited.name, fields.name);
  assert.equal(edited.score, 5);
  assert.equal(edited.repos[0].stars, 42);
  assert.equal(edited.claimed, true);
  await save(owner, "remove", { team, member: member.id });
  await assert.rejects(save(member, "save-project", fields));
  assert.deepEqual((await dashboardData(member)).listings, []);
  await review("hide", project);
  await assert.rejects(save(owner, "save-project", fields));
  assert.deepEqual((await db.execute("PRAGMA foreign_key_check")).rows, []);
});

test("dashboard actions require a verified Clerk identity and ignore submitted user IDs", async () => {
  const { submit } = await import("../app/dashboard/actions.server");
  const { dashboardUser } = await import("../app/dashboard/access");
  await db.executeMultiple(`
    INSERT INTO users (id) VALUES ('user_target');
    INSERT INTO teams VALUES ('target','Target');
    INSERT INTO team_members(team_id,user_id,owner) VALUES ('target','user_target',1);`);
  const form = formData({
    action: "rename",
    team: "target",
    name: "Blocked",
    id: "user_target",
    user_id: "user_target",
  });
  try {
    primary = null;
    assert.match(await submit(form), /verified email/);
    primary = {
      emailAddress: "User@Example.org",
      verification: { status: "unverified" },
    };
    assert.match(await submit(form), /verified email/);
    primary.verification.status = "verified";
    assert.equal((await dashboardUser()).email, "user@example.org");
    assert.match(await submit(form), /not a member/);
  } finally {
    primary = null;
  }
});

test("submissions require team membership and stay private until review", async () => {
  const { updateDashboard, dashboardData } =
    await import("../lib/db/dashboard");
  const { manage, adminData } = await import("../lib/db/admin");
  const { submit } = await import("../app/dashboard/actions.server");
  const owner = {
    id: "submitter",
    email: "author@example.org",
    name: "Author",
  };
  const outsider = { id: "guest", email: "guest@example.org", name: "Other" };
  const input = {
    action: "submit-project",
    name: "Test Campus Map",
    category: "Maps & transport",
    campus: "Seattle",
    description: "Wayfinding",
    platforms: "Web",
    repos: "https://github.com/Example/Sample",
    uw_connection: "Private evidence",
    email: outsider.email,
    submitted_by: outsider.id,
    project: "sample-1",
  };
  const send = (user, fields = {}) =>
    updateDashboard(user, formData({ ...input, ...fields }));
  primary = null;
  assert.match(await submit(formData(input)), /verified email/);
  await assert.rejects(send(owner), /belong/);
  const destination = await updateDashboard(
    owner,
    formData({ action: "create-team", name: "Map Team", from: "submit" }),
  );
  assert.equal(destination, "/dashboard?submit=1");
  const team = (await dashboardData(owner)).groups[0].id;
  input.team = team;
  await assert.rejects(send(owner, { team: "" }), /belong/);
  await assert.rejects(send(outsider), /belong/);
  await assert.rejects(send(owner, { repos: "" }));
  await assert.rejects(send(owner, { url: "javascript:alert(1)" }));
  await assert.rejects(send(owner, { uw_connection: "" }));
  await assert.rejects(send(owner, { category: "Unknown" }));
  await assert.rejects(send(owner, { platforms: "Game" }), /platform/);
  await send(owner);
  await assert.rejects(send(owner), /pending/);
  const [pending] = (await adminData()).submissions;
  assert.deepEqual(pending.platforms, ["Web"]);
  assert.equal(pending.team_id, team);
  assert.equal(pending.email, owner.email);
  assert.equal(pending.submitted_by, owner.id);
  assert.equal((await dashboardData(outsider)).submissions.length, 0);
  assert.ok(!(await listProjects()).some((p) => p.name === input.name));
  const withdraw = formData({
    action: "withdraw-submission",
    request: pending.id,
  });
  await updateDashboard(outsider, withdraw);
  assert.equal((await dashboardData(owner)).submissions[0].declined, false);
  const approve = formData({
    action: "approve-submission",
    id: pending.id,
    project_id: "sample-1",
  });
  await assert.rejects(manage(approve), /already in use/);
  approve.set("project_id", "test-campus-map");
  await assert.rejects(manage(approve, "unclaimed"));
  await assert.rejects(updateDashboard(owner, approve));
  await manage(approve);
  await assert.rejects(manage(approve));
  const project = await getProject("test-campus-map");
  assert.equal(project.claimed, true);
  assert.deepEqual(project.platforms, ["Web"]);
  assert.equal(project.repos[0].stars, 42);
  assert.ok(!JSON.stringify(project).includes(input.uw_connection));
  assert.ok(!JSON.stringify(project).includes(owner.email));
  const dashboard = await dashboardData(owner);
  assert.equal(dashboard.submissions.length, 0);
  assert.equal(dashboard.listings[0].id, project.id);
  assert.deepEqual((await adminData(project.id)).assigned, [team]);
  assert.ok(dashboard.groups[0].owner);
  await send(owner, {
    name: "Second Project",
    url: "https://example.org",
    repos: "",
  });
  const [second] = (await adminData()).submissions;
  await manage(
    formData({
      action: "approve-submission",
      id: second.id,
      project_id: "second-project",
    }),
  );
  assert.deepEqual((await adminData("second-project")).assigned, [team]);
  await send(owner, { name: "Another Project" });
  const [third] = (await adminData()).submissions;
  await manage(formData({ action: "decline-submission", id: third.id }));
  assert.equal((await dashboardData(owner)).submissions[0].declined, true);
  await updateDashboard(
    owner,
    formData({ action: "withdraw-submission", request: third.id }),
  );
  assert.deepEqual((await dashboardData(owner)).submissions, []);
  assert.deepEqual((await db.execute("PRAGMA foreign_key_check")).rows, []);
});

test("feature requests require membership and acceptance commits with the reviewed schedule", async () => {
  const { featureData, saveFeatures } =
    await import("../app/admin/featured/store");
  const { preview, nextAvailable, intervals, MAX_FEATURED_PROJECTS } =
    await import("../app/admin/featured/schedule");
  const { addDays } = await import("../lib/feature-dates");
  const { dashboardData, updateDashboard } =
    await import("../lib/db/dashboard");
  const { featuredIds } = await import("../lib/db/directory");
  const user = {
    id: "requester",
    email: "requester@example.org",
    name: "Requester",
  };
  const project = "sample-20",
    team = "feature-team";
  await db.executeMultiple(`
    INSERT INTO users (id) VALUES ('requester');
    INSERT INTO teams VALUES ('feature-team','Feature Team');
    INSERT INTO team_members VALUES ('feature-team','requester',0,'Builder');
    INSERT INTO project_teams VALUES ('sample-20','feature-team');
  `);
  const request = (who = user) =>
    updateDashboard(
      who,
      formData({
        action: "request-feature",
        project,
        team,
        message: "New release",
      }),
    );
  const latest = async () => (await dashboardData(user)).requests[0];
  await assert.rejects(request({ ...user, id: "outsider" }), /managing team/);
  await request();
  await assert.rejects(request(), /pending/);
  await updateDashboard(
    user,
    formData({
      action: "withdraw-feature",
      project,
      team,
      request: (await latest()).id,
    }),
  );
  assert.equal((await latest()).status, "withdrawn");
  await request();
  await saveFeatures("admin", { deny: (await latest()).id });
  assert.equal((await latest()).status, "denied");
  await request();
  const id = (await latest()).id;
  const data = await featureData();
  const { today } = data;
  const command = (state, change) => ({
    change,
    expected: JSON.stringify(preview(state, change)),
  });
  const target = nextAvailable(data, project, 7);
  assert.equal(target.start, today);
  const book = { kind: "book", request: id, target };
  await assert.rejects(
    saveFeatures("admin", { change: book, expected: "stale" }),
    /schedule changed/,
  );
  await assert.rejects(
    saveFeatures(
      "admin",
      command(data, {
        ...book,
        target: { ...target, position: MAX_FEATURED_PROJECTS + 1 },
      }),
    ),
    /slot/,
  );
  await assert.rejects(
    saveFeatures(
      "admin",
      command(data, { ...book, target: { ...target, project: "sample-21" } }),
    ),
    /request/,
  );
  const other = {
    kind: "book",
    request: null,
    target: { ...target, project: "sample-21" },
  };
  await saveFeatures("admin", command(data, other));
  await assert.rejects(saveFeatures("admin", command(data, book)), /occupied/);
  assert.equal((await latest()).status, "pending");
  const occupied = await featureData();
  assert.equal(nextAvailable(occupied, project, 7).position, 2);
  await saveFeatures(
    "admin",
    command(occupied, { ...book, replace: "sample-21" }),
  );
  assert.equal((await latest()).status, "accepted");
  assert.equal(JSON.parse((await latest()).dates).length, 7);
  const booked = await featureData();
  assert.deepEqual(intervals(booked.rows), [target]);
  assert.deepEqual(await featuredIds(today), [project]);
  await assert.rejects(saveFeatures("admin", { deny: id }), /request/);
  const moved = { ...target, start: addDays(today, 1), position: 2 };
  await saveFeatures(
    "admin",
    command(booked, {
      kind: "book",
      target: moved,
      original: target,
      request: null,
    }),
  );
  assert.deepEqual(await featuredIds(today), []);
  assert.equal(JSON.parse((await latest()).dates).length, 6);
  await saveFeatures(
    "admin",
    command(await featureData(), { kind: "remove", original: moved }),
  );
  assert.equal((await latest()).status, "accepted");
  assert.equal((await latest()).dates, "[]");
  await saveFeatures("admin", command(data, other));
  await db.execute("UPDATE projects SET revoked=1 WHERE id='sample-21'");
  assert.deepEqual(await featuredIds(today), []);
  const hidden = await featureData();
  assert.ok(!hidden.projects.some((p) => p.id === "sample-21"));
  const fill = {
    kind: "fill",
    start: today,
    end: addDays(today, 89),
    duration: 7,
    cooldown: 14,
  };
  await saveFeatures("admin", command(hidden, fill));
  const filled = await featureData();
  assert.equal(filled.rows.length, 90 * MAX_FEATURED_PROJECTS);
  assert.equal(preview(filled, fill).add.length, 0);
  assert.equal((await featuredIds(today)).length, MAX_FEATURED_PROJECTS);
  assert.deepEqual((await db.execute("PRAGMA foreign_key_check")).rows, []);
});
