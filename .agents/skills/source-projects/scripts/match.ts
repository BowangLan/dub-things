import type { Transaction } from "@libsql/client";
import { z } from "zod";
import { url } from "../../../../lib/db/edit";
import { validatePersonLinks } from "../../../../lib/db/person-links";
import { directory, nameKey, urlKey } from "./directory";

const id = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^|\r\n]+$/);
const source = z.string().transform(url);
const creditSource = source.refine(
  (value) => !/^(github\.com|linkedin\.com\/in)\/[^/]+$/.test(urlKey(value)),
  "Use project credit evidence here. Store social profiles on the builder.",
);
const entity = z.strictObject({
  id,
  name: id,
  decision: z.enum(["create", "reuse", "distinct"]).default("create"),
});
const person = entity
  .extend({
    linkedin_url: z.string().nullish(),
    github_profile_url: z.string().nullish(),
    website_url: z.string().nullish(),
  })
  .superRefine(validatePersonLinks);
const event = entity.extend({ url: source.optional() });
const club = event.extend({
  husky_search_url: source
    .pipe(z.string().regex(/^https:\/\/huskysearch\.fyi\/clubs\/[^/?#]+/))
    .optional(),
});

export const manifest = z.strictObject({
  people: z.array(person).default([]),
  clubs: z.array(club).default([]),
  events: z.array(event).default([]),
  project_people: z
    .array(z.strictObject({ project: id, person: id, source: creditSource }))
    .default([]),
  person_clubs: z
    .array(z.strictObject({ person: id, club: id, source }))
    .default([]),
  person_events: z
    .array(z.strictObject({ person: id, event: id, source }))
    .default([]),
  project_events: z
    .array(z.strictObject({ project: id, event: id, source }))
    .default([]),
});
export type Manifest = z.infer<typeof manifest>;
export const kinds = ["people", "clubs", "events"] as const;
export const urlFields = [
  "url",
  "husky_search_url",
  "linkedin_url",
  "github_profile_url",
  "website_url",
] as const;

export type Identity = {
  id: string;
  name: string;
} & Partial<Record<(typeof urlFields)[number], string | null>>;
function reasons(a: Identity, b: Identity) {
  const hits: string[] = [];
  if (a.id.toLowerCase() === b.id.toLowerCase()) hits.push("id");
  if (nameKey(a.name) === nameKey(b.name)) hits.push("name");
  for (const field of urlFields) {
    if (a[field] && b[field] && urlKey(a[field]) === urlKey(b[field]))
      hits.push(field);
  }
  return hits;
}

// Keep the same identity checks in discovery and the write transaction.
export async function match(data: Manifest, db: Pick<Transaction, "batch">) {
  const rows = await db.batch([
    `SELECT b.id,b.name,b.github_id,b.linkedin_url,b.github_profile_url,b.website_url,
      (SELECT group_concat(p.id) FROM project_people pp
      JOIN projects p ON p.id=pp.project_id WHERE pp.person_id=b.id
      AND p.revoked=0 AND p.source_order IS NOT NULL) AS public_projects FROM people b`,
    "SELECT id,name,url,husky_search_url FROM clubs",
    "SELECT id,name,url FROM events",
  ]);
  return kinds.flatMap((kind, i) => {
    const existing = rows[i].rows.map((row) => ({
      ...row,
      id: String(row.id),
      name: String(row.name),
    }));
    const incoming: Identity[] = data[kind];
    return incoming.map((item, index) => {
      const candidates = (records: Identity[]) =>
        records.flatMap((record) => {
          const by = reasons(item, record);
          return by.length ? [{ by, record }] : [];
        });
      return {
        kind,
        id: item.id,
        directory: candidates(existing),
        batch: candidates(incoming.filter((_, j) => j !== index)),
      };
    });
  });
}

if (import.meta.main) {
  if (Bun.argv.length > 2)
    throw new Error("Usage: bun match.ts < community.json");
  const data = manifest.parse(await Bun.stdin.json());
  const db = await directory();
  try {
    console.log(
      JSON.stringify(
        await match(data, {
          batch: (statements) => db.batch(statements, "read"),
        }),
        null,
        2,
      ),
    );
  } finally {
    db.close();
  }
}
