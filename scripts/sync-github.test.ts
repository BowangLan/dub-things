import { createClient, type Client } from "@libsql/client";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { syncGitHub as runSync } from "../lib/services/sync-github";
import { seedDirectory } from "./fixtures.mjs";

// Repository tests exercise the history queries independently of profile data.
function syncGitHub(db: Client, options: Parameters<typeof runSync>[1]) {
  return runSync(db, {
    ...options,
    request: async (url, init) => {
      if (JSON.parse(String(init.body)).query.includes("u0:"))
        return Response.json({ data: { u0: null } });
      return options.request!(url, init);
    },
  });
}

let db: Client;
beforeEach(async () => {
  db = createClient({ url: "file::memory:" });
  await seedDirectory(db);
});
afterEach(() => db.close());

const repo = {
  visibility: "PUBLIC",
  stargazerCount: 0,
  forkCount: 12,
  isArchived: true,
  primaryLanguage: { name: "Rust" },
  isEmpty: false,
  defaultBranchRef: {
    name: "trunk",
    target: {
      committedDate: "2026-01-15T16:42:03Z",
      oid: "abcd1234",
      messageHeadline: "Add calendar",
      author: {
        user: {
          id: "a",
          login: "alex",
          avatarUrl: "https://avatars.githubusercontent.com/u/1",
        },
      },
      history: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
    },
  },
};

async function rows() {
  return (await db.execute("SELECT * FROM repositories ORDER BY id")).rows;
}

test("preview and refresh each repository once, including shared and unlinked repositories", async () => {
  await db.executeMultiple(`
    INSERT INTO project_repositories VALUES ('sample-2','example/sample');
    INSERT INTO repositories (id,url) VALUES ('other/empty','https://github.com/other/empty');
  `);
  const before = await rows();
  const request = async (url: string, init: RequestInit) => {
    expect(url).toBe("https://api.github.com/graphql");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer test");
    const { query } = JSON.parse(String(init.body));
    expect(query.match(/: repository\(/g)).toHaveLength(2);
    expect(query).toContain('r0: repository(owner: "example", name: "sample")');
    expect(query).toContain("committedDate");
    return Response.json({
      data: {
        r0: repo,
        r1: {
          ...repo,
          isEmpty: true,
          defaultBranchRef: null,
          primaryLanguage: null,
        },
      },
    });
  };
  const options = { token: "test", request, dryRun: true };
  const preview = await syncGitHub(db, options);
  expect(preview.results).toHaveLength(2);
  expect(await rows()).toEqual(before);
  expect(await syncGitHub(db, { ...options, dryRun: false })).toEqual(preview);
  const [first, empty] = await rows();
  expect(first).toMatchObject({
    id: "example/sample",
    url: "https://github.com/example/sample",
    license: "MIT",
    stars: 0,
    forks: 12,
    archived: 1,
    primary_language: "Rust",
    default_branch: "trunk",
    latest_commit_at: "2026-01-15T16:42:03Z",
    github_synced_at: expect.any(String),
  });
  expect(empty).toMatchObject({
    stars: 0,
    forks: 12,
    latest_commit_at: null,
    default_branch: null,
    primary_language: null,
  });
});

test("keep previous data for missing, private and partially resolved repositories", async () => {
  await db.executeMultiple(`
    INSERT INTO repositories (id,url) VALUES ('a/missing','https://github.com/a/missing'),
      ('b/private','https://github.com/b/private'),('c/partial','https://github.com/c/partial');
    UPDATE repositories SET stars=7, github_synced_at='2026-01-01T00:00:00Z';
  `);
  const before = await rows();
  const { failures } = await syncGitHub(db, {
    token: "test",
    dryRun: false,
    request: async () =>
      Response.json({
        data: {
          r0: null,
          r1: { ...repo, visibility: "PRIVATE" },
          r2: repo,
          r3: repo,
        },
        errors: [
          { path: ["r0"], message: "Missing" },
          { path: ["r2", "primaryLanguage"], message: "Unavailable" },
        ],
      }),
  });
  expect(failures.map((f) => f.id)).toEqual([
    "a/missing",
    "b/private",
    "c/partial",
  ]);
  const after = await rows();
  expect(after.slice(0, 3)).toEqual(before.slice(0, 3));
  expect(after[3].stars).toBe(0);
});

test("a rate limit in a later batch aborts the run before any writes", async () => {
  await db.execute(`
    WITH RECURSIVE sample(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM sample WHERE n<25)
    INSERT INTO repositories (id,url) SELECT 'org/'||n, 'https://github.com/org/'||n FROM sample
  `);
  const before = await rows();
  let calls = 0;
  await expect(
    syncGitHub(db, {
      token: "test",
      dryRun: false,
      request: async () =>
        ++calls === 1
          ? Response.json({
              data: Object.fromEntries(
                Array.from({ length: 25 }, (_, i) => [`r${i}`, repo]),
              ),
            })
          : Response.json({
              errors: [{ type: "RATE_LIMITED", message: "Rate limited" }],
            }),
    }),
  ).rejects.toThrow("Rate limited");
  expect(calls).toBe(2);
  expect(await rows()).toEqual(before);
});

test("history is pinned, skipped on unchanged tips and archived after rewrites", async () => {
  const tip = repo.defaultBranchRef.target;
  const previous = { ...tip, oid: "abcd1233", author: null };
  const first = {
    ...repo,
    defaultBranchRef: {
      name: "main",
      target: {
        ...tip,
        history: {
          nodes: [tip],
          pageInfo: { hasNextPage: true, endCursor: "more" },
        },
      },
    },
  };
  let calls = 0;
  await syncGitHub(db, {
    token: "test",
    dryRun: false,
    request: async (_, init) => {
      if (++calls === 1) return Response.json({ data: { r0: first } });
      const { query } = JSON.parse(String(init.body));
      expect(query).toContain('object(oid: "abcd1234")');
      expect(query).toContain('after: "more"');
      return Response.json({
        data: {
          repository: {
            visibility: "PUBLIC",
            object: { history: { ...tip.history, nodes: [previous] } },
          },
        },
      });
    },
  });
  async function snapshot() {
    const { rows } = await db.execute(
      "SELECT commits FROM repository_activity",
    );
    return JSON.parse(String(rows[0].commits));
  }
  expect(await snapshot()).toMatchObject([
    { sha: tip.oid, login: "alex" },
    { sha: previous.oid, login: null },
  ]);
  await syncGitHub(db, {
    token: "test",
    dryRun: false,
    request: async () => Response.json({ data: { r0: repo } }),
  });
  expect(await snapshot()).toHaveLength(2);
  const rewrite = {
    ...repo,
    defaultBranchRef: { name: "trunk", target: { ...tip, oid: "new" } },
  };
  await syncGitHub(db, {
    token: "test",
    dryRun: false,
    request: async () => Response.json({ data: { r0: rewrite } }),
  });
  expect(await snapshot()).toHaveLength(1);
  const counts = (
    await db.execute(
      "SELECT count(*) AS n,sum(on_branch) AS current FROM repository_commits",
    )
  ).rows[0];
  expect(counts).toMatchObject({ n: 3, current: 1 });
});
