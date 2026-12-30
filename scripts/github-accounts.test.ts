import { createClient, type Client } from "@libsql/client";
import { beforeEach, afterEach, test, expect } from "bun:test";
import { syncGitHub } from "../lib/services/sync-github";
import { activityPage } from "../lib/services/activity";
import { profileLinks } from "../lib/github/profile-links";
import { seedDirectory } from "./fixtures.mjs";

let db: Client;
beforeEach(async () => {
  db = createClient({ url: "file::memory:" });
  await seedDirectory(db);
});
afterEach(() => db.close());

const user = {
  id: "U1",
  login: "sample-dev",
  avatarUrl: "https://avatars.githubusercontent.com/u/1",
  name: "Different public name",
  bio: "hello",
  location: "Seattle",
  followers: { totalCount: 30 },
  following: { totalCount: 5 },
  repositories: { totalCount: 7 },
  websiteUrl: "https://portfolio.example/work",
  socialAccounts: {
    nodes: [{ url: "https://linkedin.com/in/my-handle/?trk=gh" }],
  },
};
const options = {
  profilesOnly: true,
  token: "test",
  dryRun: false,
  checkHost: async () => true,
  request: async () => Response.json({ data: { u0: user } }),
};
async function builder() {
  return (await db.execute("select * from people where id='example'")).rows[0];
}

test("profile-only sync binds accounts without commits, follows renames and preserves curated links", async () => {
  const preview = await syncGitHub(db, { ...options, dryRun: true });
  expect(preview.changes).toHaveLength(1);
  expect((await builder()).github_id).toBeNull();
  expect((await db.execute("select * from github_accounts")).rows).toHaveLength(
    0,
  );
  expect(await syncGitHub(db, options)).toEqual(preview);
  expect(await builder()).toMatchObject({
    github_id: "U1",
    name: "Example Builder",
    website_url: "https://example.org/profile",
    linkedin_url: "https://www.linkedin.com/in/sample-dev/",
  });
  expect(
    (await db.execute("select * from github_accounts")).rows[0],
  ).toMatchObject({
    name: user.name,
    bio: "hello",
    followers: 30,
    following: 5,
    public_repos: 7,
    profile_synced_at: expect.any(String),
  });
  expect((await syncGitHub(db, options)).changes).toHaveLength(0);
  await expect(
    db.execute("update people set github_id='U1' where id='another'"),
  ).rejects.toThrow(/unique/i);
  await expect(
    db.execute("update people set github_id='missing' where id='another'"),
  ).rejects.toThrow(/foreign key/i);
  await syncGitHub(db, {
    ...options,
    request: async (_, init) => {
      expect(JSON.parse(String(init.body)).query).toContain('node(id: "U1")');
      return Response.json({ data: { u0: { ...user, login: "renamed" } } });
    },
  });
  expect(await builder()).toMatchObject({
    github_id: "U1",
    github_profile_url: "https://github.com/renamed",
  });
  await db.execute(
    "UPDATE people SET github_profile_url='https://github.com/other' WHERE id='example'",
  );
  expect((await builder()).github_id).toBeNull();
});

test("fill only missing URLs on the right person and never create people for unmatched authors", async () => {
  await db.executeMultiple(`UPDATE people SET website_url=NULL,linkedin_url=NULL;
    INSERT INTO github_accounts(id,login,avatar_url) VALUES('U1','Sample-Dev','a'),('U2','unmatched','b');
    INSERT INTO github_commits VALUES('sha','2026-01-01T00:00:00Z','2026-01-01','Hello','U1');
    INSERT INTO repository_commits VALUES('example/sample','sha',1);
    UPDATE activity_summary SET synced_at='2026-01-02T00:00:00Z';`);
  await syncGitHub(db, {
    ...options,
    request: async () =>
      Response.json({
        data: { u0: user, u1: { ...user, id: "U2", login: "other" } },
      }),
  });
  expect(await builder()).toMatchObject({
    github_id: "U1",
    website_url: user.websiteUrl,
    linkedin_url: "https://www.linkedin.com/in/my-handle/",
  });
  expect((await db.execute("select * from people")).rows).toHaveLength(2);
  const activity = await activityPage(db);
  expect(activity.commits[0].personId).toBe("example");
  expect(activity.stats!.windows[7].contributors[0].personId).toBe("example");
  expect(activity.synced).toBe("2026-01-02T00:00:00Z");
  await db.execute(
    "UPDATE people SET github_profile_url=NULL WHERE id='example'",
  );
  expect((await builder()).github_id).toBeNull();
  expect((await activityPage(db)).commits[0].personId).toBeNull();
});

test("unavailable profiles, conflicting social accounts, and failed website checks stay unassigned", async () => {
  await db.executeMultiple(`UPDATE people SET website_url=NULL,linkedin_url=NULL;
    UPDATE people SET linkedin_url='https://www.linkedin.com/in/MY-HANDLE/' WHERE id='another';`);
  const skipped = await syncGitHub(db, {
    ...options,
    request: async () => Response.json({ data: { u0: null } }),
  });
  expect(skipped.profileFailures).toHaveLength(1);
  expect((await builder()).github_id).toBeNull();
  const result = await syncGitHub(db, {
    ...options,
    checkHost: async () => false,
  });
  expect(result.conflicts).toHaveLength(1);
  expect(result.review).toHaveLength(1);
  expect(await builder()).toMatchObject({
    linkedin_url: null,
    website_url: null,
    github_id: "U1",
  });
});

test("GitHub website and social fields route LinkedIn correctly and reject non-profile URLs", () => {
  const parse = (websiteUrl: string, urls: string[] = []) =>
    profileLinks({
      websiteUrl,
      socialAccounts: { nodes: urls.map((url) => ({ url })) },
    });
  expect(parse("www.linkedin.com/in/Sample?x=1")).toEqual({
    website_url: null,
    linkedin_url: "https://www.linkedin.com/in/sample/",
  });
  for (const url of [
    "https://github.com/name/repo",
    "https://linkedin.com/company/org",
    "javascript:alert(1)",
    "https://a:b@example.org",
    "https://127.0.0.1/",
    "https://localhost/",
  ]) {
    expect(parse(url)).toEqual({ linkedin_url: null, website_url: null });
  }
  expect(
    parse("https://a.github.io/", [
      "https://www.linkedin.com/in/alice",
      "https://linkedin.com/in/betty",
    ]),
  ).toEqual({ website_url: "https://a.github.io/", linkedin_url: null });
});

test("a recycled login cannot reassign a verified builder and stale syncs respect administrator edits", async () => {
  await syncGitHub(db, options);
  const before = await builder();
  const recycled = await syncGitHub(db, {
    ...options,
    request: async () => Response.json({ data: { u0: { ...user, id: "U2" } } }),
  });
  expect(recycled.profileFailures).toHaveLength(1);
  expect(await builder()).toEqual(before);
  await syncGitHub(db, {
    ...options,
    request: async () => {
      await db.execute(
        "UPDATE people SET github_profile_url=NULL WHERE id='example'",
      );
      return Response.json({ data: { u0: { ...user, login: "new-login" } } });
    },
  });
  expect(await builder()).toMatchObject({
    github_id: null,
    github_profile_url: null,
  });
});

test("a fatal error during account refresh prevents repository writes", async () => {
  const response = await db.execute("SELECT * FROM repositories");
  let queries = 0;
  await expect(
    syncGitHub(db, {
      token: "test",
      dryRun: false,
      request: async () => {
        if (++queries === 1)
          return Response.json({
            data: {
              r0: {
                visibility: "PUBLIC",
                stargazerCount: 100,
                forkCount: 0,
                isArchived: false,
                primaryLanguage: null,
                isEmpty: true,
                defaultBranchRef: null,
              },
            },
          });
        return Response.json({
          errors: [{ type: "RATE_LIMITED", message: "Rate limited" }],
        });
      },
    }),
  ).rejects.toThrow("Rate limited");
  expect(queries).toBe(2);
  expect((await db.execute("SELECT * FROM repositories")).rows).toEqual(
    response.rows,
  );
});

test("sync skips malformed stored URLs instead of linking repository owners", async () => {
  await db.execute(
    "UPDATE people SET github_profile_url='https://github.com/sample-dev/repo' WHERE id='example'",
  );
  const result = await syncGitHub(db, {
    ...options,
    request: async () => {
      throw new Error("Unexpected account lookup");
    },
  });
  expect(result.conflicts).toEqual(["example: Invalid stored profile URL"]);
  expect((await builder()).github_id).toBeNull();
});

test("sync rejects a malformed GitHub rename and malformed LinkedIn paths", async () => {
  await syncGitHub(db, options);
  for (const login of ["bad--name", "-dev", "settings", "a".repeat(40)]) {
    const result = await syncGitHub(db, {
      ...options,
      request: async () => Response.json({ data: { u0: { ...user, login } } }),
    });
    expect(result.profileFailures).toHaveLength(1);
    expect((await builder()).github_profile_url).toBe(
      "https://github.com/sample-dev",
    );
  }
  for (const url of [
    "https://www.linkedin.com/in/bad--slug/",
    "https://www.linkedin.com/in/foo/../admin/",
    "https://www.linkedin.com/in/___/",
    "https://www.linkedin.com/in/name/posts",
  ]) {
    expect(
      profileLinks({ websiteUrl: null, socialAccounts: { nodes: [{ url }] } })
        .linkedin_url,
    ).toBeNull();
  }
});
