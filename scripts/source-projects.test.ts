import { createClient } from "@libsql/client";
import { expect, test } from "bun:test";
import {
  extract,
  sourceUrls,
  repositories,
} from "../.agents/skills/source-projects/scripts/clubs";
import { clubs } from "../.agents/skills/source-projects/references/clubs";
import { check } from "../.agents/skills/source-projects/scripts/check";
import { search } from "../.agents/skills/source-projects/scripts/search";
import { seedDirectory } from "./fixtures.mjs";

test("public search results feed the checker without directory access", async () => {
  const query = '"University of Washington" in:readme';
  const result = await search(query, 2, async (url, init) => {
    expect(url.searchParams.get("q")).toBe(query);
    expect(url.searchParams.get("page")).toBe("2");
    expect(new Headers(init.headers).has("authorization")).toBe(false);
    return Response.json({
      total_count: 26,
      incomplete_results: true,
      items: [
        {
          name: "Sample",
          html_url: "https://github.com/example/sample",
          description: null,
          homepage: null,
          created_at: "2026-01-01T00:00:00Z",
          archived: false,
          private: false,
        },
      ],
    });
  });
  expect(result.incomplete).toBe(true);
  const report = await check([
    ...result.leads,
    { name: "New Name", urls: ["https://github.com/Example/Sample.git"] },
  ]);
  expect(report.directorySize).toBeNull();
  expect(report.results[1].matches).toEqual(["lead:1"]);
  await expect(
    search(query, 1, async () => new Response(null, { status: 403 })),
  ).rejects.toThrow("403");
});

test("directory checks cover names, linked repos, sources and nonpublic rows", async () => {
  const db = createClient({ url: "file::memory:" });
  try {
    await seedDirectory(db);
    await db.execute("UPDATE projects SET revoked=1 WHERE id='sample-2'");
    await db.execute(
      "UPDATE projects SET source_order=NULL WHERE id='sample-3'",
    );
    const report = await check(
      [
        {
          name: "Renamed",
          urls: ["https://github.com/Example/SAMPLE/tree/main"],
        },
        {
          name: "Other",
          urls: ["https://www.example.org/source/?utm_source=showcase"],
        },
        { name: "Different", urls: ["https://example.org/old"] },
        { name: "Third", urls: ["https://example.org/3"] },
        { name: "SAMPLE.04", urls: ["https://example.org/profile"] },
        { name: "Fresh", urls: ["https://example.org/4?id=2"] },
      ],
      db,
    );
    expect(report.directorySize).toBe(40);
    expect(report.results.map((r) => r.matches)).toEqual([
      ["directory:sample-1"],
      ["directory:sample-1"],
      ["nonpublic"],
      ["nonpublic"],
      ["directory:sample-4"],
      [],
    ]);
  } finally {
    db.close();
  }
});

test("reject malformed batches and credential-bearing links", async () => {
  await expect(check({})).rejects.toThrow();
  await expect(
    check([{ name: "Demo", urls: ["https://user@example.org"] }]),
  ).rejects.toThrow();
});

test("club galleries preserve text and project links without executing scripts", async () => {
  const page = new Response(`<body><style>css</style><script>private()</script>
    <h2>2026</h2><a href="project">Sample</a><a href="mailto:test@example.org">Contact</a></body>`);
  Object.defineProperty(page, "url", { value: "https://example.org/archive/" });
  expect(await extract(page)).toEqual({
    text: "2026 Sample Contact",
    links: ["https://example.org/archive/project"],
  });
});

test("club repository search keeps recent work on older projects and reports partial coverage", async () => {
  const repo = {
    name: "Sample",
    html_url: "https://github.com/example/sample",
    created_at: "2024-01-01T00:00:00Z",
    pushed_at: "2026-01-01T12:00:00Z",
  };
  const result = await repositories("example", "2026-01-01", async (url) => {
    if (url.endsWith("page=2")) throw new Error("rate limit");
    return Response.json([repo], { headers: { link: '<next>; rel="next"' } });
  });
  expect(result.repos.map((r) => r.name)).toEqual(["Sample"]);
  expect(result.error).toContain("rate limit");
});

test("club scans include gallery data and event pages exactly once", () => {
  for (const club of clubs) {
    const urls = sourceUrls(club);
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) expect(new URL(url).protocol).toBe("https:");
  }
  const swecc = clubs.find((club) => club.github === "swecc-uw")!;
  expect(sourceUrls(swecc)).toContain(
    "https://labs.swecc.org/data/projects.json",
  );
  const acm = clubs.find((club) => club.name === "ACM at UW Bothell")!;
  expect(sourceUrls(acm)).toContain(
    "https://uwb-hacks-the-future.devpost.com/project-gallery",
  );
});

test("gallery data survives extraction without HTML markup", async () => {
  for (const response of [
    Response.json([{ name: "Planner" }]),
    new Response("Planner", { headers: { "Content-Type": "text/plain" } }),
  ]) {
    expect((await extract(response)).text).toContain("Planner");
  }
});
