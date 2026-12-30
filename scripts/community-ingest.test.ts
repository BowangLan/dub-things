import { createClient, type Client } from "@libsql/client";
import { afterEach, beforeEach, expect, test } from "bun:test";
import {
  match,
  manifest,
} from "../.agents/skills/source-projects/scripts/match";
import { ingest } from "../.agents/skills/source-projects/scripts/ingest";
import { seedDirectory } from "./fixtures.mjs";

let db: Client;
beforeEach(async () => {
  db = createClient({ url: "file::memory:" });
  await seedDirectory(db);
  await db.execute(
    "UPDATE people SET github_profile_url=NULL,linkedin_url=NULL,website_url=NULL WHERE id='example'",
  );
});
afterEach(() => db.close());

const source = "https://example.org/showcase";
const person = { id: "example", name: "Example Builder", decision: "reuse" };
const batch = {
  people: [person, { id: "new", name: "New Builder" }],
  clubs: [
    {
      id: "robotics",
      name: "Robotics Club",
      decision: "reuse",
      url: "https://example.org/bots",
    },
    {
      id: "new",
      name: "New Club",
      husky_search_url: "https://huskysearch.fyi/clubs/new",
    },
  ],
  events: [{ id: "new", name: "New Event", url: source }],
  project_people: [
    { project: "sample-4", person: "new", source },
    { project: "sample-4", person: "example", source },
  ],
  person_clubs: [
    { person: "example", club: "robotics", source },
    { person: "new", club: "new", source },
  ],
  person_events: [{ person: "new", event: "new", source }],
  project_events: [{ project: "sample-4", event: "new", source }],
};

test("matching finds aliases, namesakes and batch duplicates without hidden project IDs", async () => {
  await db.execute("UPDATE projects SET revoked=1 WHERE id='sample-1'");
  const results = await match(
    manifest.parse({
      people: [
        { id: "other", name: "Example-Builder" },
        { id: "second", name: "example builder" },
      ],
      clubs: [
        {
          id: "test",
          name: "Rebranded",
          husky_search_url: "https://huskysearch.fyi/clubs/code/",
        },
      ],
      events: [
        {
          id: "year",
          name: "Renamed",
          url: "https://example.org/expo?utm_source=test",
        },
      ],
    }),
    db,
  );
  expect(results[0].batch[0].record.id).toBe("second");
  expect(results[0].directory[0].record).toMatchObject({
    id: "example",
    public_projects: "sample-2,sample-3",
  });
  expect(results[2].directory[0].by).toEqual(["husky_search_url"]);
  expect(results[3].directory[0].by).toEqual(["url"]);
});

test("preview, apply and reuse preserve credits, links and prior evidence", async () => {
  const preview = await ingest(batch, db);
  expect(preview.changes.length).toBeGreaterThan(0);
  expect(
    (await db.execute("SELECT * FROM people WHERE id='new'")).rows,
  ).toHaveLength(0);
  expect((await ingest(batch, db, true)).changes).toEqual(preview.changes);
  const read = async (sql: string) => (await db.execute(sql)).rows[0][0];
  expect(
    await read("SELECT count(*) FROM links WHERE project_id='sample-4'"),
  ).toBe(1);
  expect(
    await read(
      "SELECT count(*) FROM project_people WHERE project_id='sample-4'",
    ),
  ).toBe(2);
  expect(await read("SELECT credits FROM projects WHERE id='sample-4'")).toBe(
    "",
  );
  expect(await read("SELECT url FROM clubs WHERE id='robotics'")).toBe(
    "https://example.org/bots",
  );
  expect(await read("SELECT husky_search_url FROM clubs WHERE id='new'")).toBe(
    "https://huskysearch.fyi/clubs/new",
  );
  expect(
    await read(
      "SELECT source_url FROM person_clubs WHERE club_id='robotics' AND person_id='example'",
    ),
  ).toBe(source);
  expect(
    await read("SELECT source_url FROM person_events WHERE person_id='new'"),
  ).toBe(source);
  expect(
    await read("SELECT source_url FROM project_events WHERE event_id='new'"),
  ).toBe(source);
  const reuse = manifest.parse(batch);
  for (const item of [...reuse.people, ...reuse.events, ...reuse.clubs])
    item.decision = "reuse";
  reuse.clubs[0].url = "https://other.example.org";
  reuse.person_events[0].source = "https://other.example.org";
  const again = await ingest(reuse, db, true);
  expect(again.changes).toEqual([]);
  expect(again.preserved).toHaveLength(2);
  expect(
    await read("SELECT source_url FROM person_events WHERE person_id='new'"),
  ).toBe(source);
});

const profiles = {
  github_profile_url: "https://github.com/Builder",
  linkedin_url: "https://www.linkedin.com/in/example-builder/",
  website_url: "https://builder.github.io",
};

test("assign profiles by person ID, preview new links and preserve existing values", async () => {
  const other = {
    github_profile_url: "https://github.com/new-builder",
    linkedin_url: "https://www.linkedin.com/in/new-builder/",
    website_url: "https://new-builder.example.org",
  };
  const input = {
    people: [
      { ...person, ...profiles },
      { ...batch.people[1], ...other },
    ],
    project_people: batch.project_people,
  };
  const read = async () =>
    (
      await db.execute(
        "SELECT id,github_profile_url,linkedin_url,website_url FROM people WHERE id IN ('example','new') ORDER BY id",
      )
    ).rows.map(({ id, github_profile_url, linkedin_url, website_url }) => ({
      id,
      github_profile_url,
      linkedin_url,
      website_url,
    }));
  const preview = await ingest(input, db);
  expect(preview.changes.join(" ")).toContain(other.github_profile_url);
  expect((await read())[0].github_profile_url).toBeNull();
  expect((await ingest(input, db, true)).changes).toEqual(preview.changes);
  const expected = [
    { id: person.id, ...profiles },
    { id: "new", ...other },
  ];
  expect(await read()).toEqual(expected);
  expect(
    (
      await db.execute("SELECT url FROM links WHERE project_id='sample-4'")
    ).rows.map((row) => row.url),
  ).toEqual([source]);
  const replay = await ingest(
    {
      people: [
        {
          ...person,
          github_profile_url: null,
          linkedin_url: "https://www.linkedin.com/in/a-different-user/",
        },
        { ...input.people[1], decision: "reuse" },
      ],
    },
    db,
    true,
  );
  expect(replay.changes).toEqual([]);
  expect(replay.preserved).toEqual(["people/example linkedin_url"]);
  expect(await read()).toEqual(expected);
});

test("match normalized profile aliases and block different IDs claiming one social account", async () => {
  const alias = {
    id: "another",
    name: "Another Builder",
    decision: "reuse",
    github_profile_url: "https://github.com/builder",
    linkedin_url: "https://www.linkedin.com/in/Example-Builder/",
    website_url: "https://builder.github.io/?utm_source=gallery",
  };
  const first = { ...person, ...profiles };
  const incoming = { people: [first, alias] };
  const hits = await match(manifest.parse(incoming), db);
  const fields = ["linkedin_url", "github_profile_url", "website_url"];
  expect(hits[0].batch[0].by).toEqual(fields);
  await expect(ingest(incoming, db, true)).rejects.toThrow("Profile shared");
  await ingest({ people: [first] }, db, true);
  const [existing] = await match(manifest.parse({ people: [alias] }), db);
  expect(
    existing.directory.find((hit) => hit.record.id === person.id)?.by,
  ).toEqual(fields);
  await expect(ingest({ people: [alias] }, db, true)).rejects.toThrow(
    "Profile shared",
  );
  for (const field of ["github_profile_url", "linkedin_url"] as const)
    await expect(
      ingest(
        {
          people: [
            { ...batch.people[1], decision: "distinct", [field]: alias[field] },
          ],
          project_people: [batch.project_people[0]],
        },
        db,
        true,
      ),
    ).rejects.toThrow("Profile shared");
});

test("reject repositories, swapped profile fields and social profiles used as project credit sources", async () => {
  for (const fields of [
    { github_profile_url: "https://github.com/owner/repo" },
    { github_profile_url: "https://www.github.com/owner/" },
    { linkedin_url: "https://linkedin.com/in/example" },
    { linkedin_url: "https://www.linkedin.com/in/---/" },
    { linkedin_url: "https://linkedin.com/company/club" },
    { website_url: profiles.github_profile_url },
    { website_url: "http://example.org" },
  ])
    await expect(
      ingest({ people: [{ ...person, ...fields }] }, db),
    ).rejects.toThrow();
  for (const source of [profiles.github_profile_url, profiles.linkedin_url])
    await expect(
      ingest(
        {
          people: [person],
          project_people: [{ person: person.id, project: "sample-4", source }],
        },
        db,
      ),
    ).rejects.toThrow("project credit evidence");
  expect(() =>
    manifest.parse({ events: [{ id: "e", name: "E", ...profiles }] }),
  ).toThrow();
});

test("reject ambiguous matches, invalid evidence, missing IDs and duplicate relationships", async () => {
  for (const invalid of [
    { people: [{ ...person, decision: "create", id: "other" }] },
    { people: [{ ...person, name: "Renamed" }] },
    { people: [person, person] },
    {
      ...batch,
      person_events: [
        { person: "new", event: "new", source: "http://example.org" },
      ],
    },
    { ...batch, person_events: [{ person: "unknown", event: "new", source }] },
    {
      ...batch,
      person_events: [...batch.person_events, ...batch.person_events],
    },
    {
      ...batch,
      clubs: [
        {
          id: "new",
          name: "New",
          husky_search_url: "https://example.org/club",
        },
      ],
    },
  ])
    await expect(ingest(invalid, db, true)).rejects.toThrow();
  await ingest(
    {
      people: [{ ...person, id: "other", decision: "distinct" }],
      project_people: [{ person: "other", project: "sample-1", source }],
    },
    db,
    true,
  );
  expect(
    (await db.execute("SELECT * FROM people WHERE name='Example Builder'"))
      .rows,
  ).toHaveLength(2);
});

test("reject restricted projects and roll back the whole batch on a later database error", async () => {
  await db.executeMultiple(`
    UPDATE projects SET revoked=1 WHERE id='sample-1';
    UPDATE projects SET source_order=NULL WHERE id='sample-2';
    INSERT INTO teams(id,name) VALUES ('t','Test');
    INSERT INTO project_teams VALUES ('sample-3','t');
  `);
  for (const project of ["sample-1", "sample-2", "sample-3", "missing"]) {
    await expect(
      ingest(
        { ...batch, project_events: [{ project, event: "new", source }] },
        db,
        true,
      ),
    ).rejects.toThrow("unclaimed");
  }
  await db.execute(
    "CREATE TRIGGER fail BEFORE INSERT ON project_events BEGIN SELECT RAISE(ABORT, 'failed'); END",
  );
  await expect(ingest(batch, db, true)).rejects.toThrow("failed");
  expect(
    (await db.execute("SELECT * FROM people WHERE id='new'")).rows,
  ).toHaveLength(0);
});
