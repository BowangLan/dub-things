import type { Client, InStatement, Transaction } from "@libsql/client";
import { directory } from "./directory";
import {
  kinds,
  manifest,
  match,
  urlFields,
  type Identity,
  type Manifest,
} from "./match";

const nouns = { people: "person", clubs: "club", events: "event" } as const;
type Entity = (typeof nouns)[keyof typeof nouns];

function relationships(data: Manifest) {
  function links<L extends "person" | "project", R extends Entity>(
    table: keyof Omit<Manifest, keyof typeof nouns>,
    left: L,
    right: R,
    rows: Array<Record<L | R | "source", string>>,
  ) {
    return rows.map((row) => ({
      table,
      left,
      right,
      a: row[left],
      b: row[right],
      source: row.source,
    }));
  }
  return [
    ...links("project_people", "project", "person", data.project_people),
    ...links("person_clubs", "person", "club", data.person_clubs),
    ...links("person_events", "person", "event", data.person_events),
    ...links("project_events", "project", "event", data.project_events),
  ];
}

type Plan = { writes: InStatement[]; changes: string[]; preserved: string[] };
type Edges = ReturnType<typeof relationships>;

export async function ingest(input: unknown, db: Client, apply = false) {
  const data = manifest.parse(input);
  const edges = relationships(data);
  const plan: Plan = { writes: [], changes: [], preserved: [] };
  const tx = await db.transaction(apply ? "write" : "read");
  try {
    await planEntities(data, edges, tx, plan);
    await planLinks(data, edges, tx, plan);
    if (apply && plan.writes.length) await tx.batch(plan.writes);
    await tx.commit();
    return {
      mode: apply ? "applied" : "preview",
      changes: plan.changes,
      preserved: plan.preserved,
    };
  } finally {
    tx.close();
  }
}

async function planEntities(
  data: Manifest,
  edges: Edges,
  tx: Transaction,
  { writes, changes, preserved }: Plan,
) {
  const matches = await match(data, tx);
  for (const kind of kinds) {
    for (const entry of data[kind]) {
      const item: Identity = entry;
      const label = `${kind}/${item.id}`;
      const hits = matches.find((m) => m.kind === kind && m.id === item.id)!;
      if (hits.batch.some((h) => h.by.includes("id")))
        throw new Error(`Duplicate ID: ${label}`);
      const collision = [...hits.directory, ...hits.batch].find(
        ({ by, record }) =>
          record.id !== item.id &&
          (by.includes("github_profile_url") || by.includes("linkedin_url")),
      );
      if (collision)
        throw new Error(
          `Profile shared by ${label} and people/${collision.record.id}. Verify the owner.`,
        );
      const existing = hits.directory.find(
        (h) => h.record.id === item.id,
      )?.record;
      if (entry.decision === "reuse") {
        if (!existing || existing.name !== item.name)
          throw new Error(`Verify existing ID and exact name: ${label}`);
        for (const key of urlFields) {
          const value = item[key];
          if (!value) continue;
          if (existing[key]) {
            if (existing[key] !== value) preserved.push(`${label} ${key}`);
          } else {
            changes.push(`Fill ${label} ${key} with ${value}`);
            writes.push({
              sql: `UPDATE ${kind} SET ${key}=? WHERE id=? AND ${key} IS NULL`,
              args: [value, item.id],
            });
          }
        }
      } else {
        if (
          existing ||
          (entry.decision === "create" &&
            (hits.directory.length || hits.batch.length))
        )
          throw new Error(`Resolve possible duplicate with match.ts: ${label}`);
        if (
          !edges.some(
            (r) =>
              (r.left === "person" && kind === "people" && r.a === item.id) ||
              (r.right === nouns[kind] && r.b === item.id),
          )
        )
          throw new Error(`Missing sourced relationship: ${label}`);
        changes.push(`Create ${label} (${item.name})`);
        const { id, name } = item;
        if (kind === "people") {
          for (const key of urlFields)
            if (item[key]) changes.push(`Set ${label} ${key} to ${item[key]}`);
          writes.push({
            sql: "INSERT INTO people(id,name,linkedin_url,github_profile_url,website_url) VALUES (?,?,?,?,?)",
            args: [
              id,
              name,
              item.linkedin_url ?? null,
              item.github_profile_url ?? null,
              item.website_url ?? null,
            ],
          });
        } else if (kind === "clubs")
          writes.push({
            sql: "INSERT INTO clubs(id,name,url,husky_search_url) VALUES (?,?,?,?)",
            args: [id, name, item.url ?? null, item.husky_search_url ?? null],
          });
        else
          writes.push({
            sql: `INSERT INTO ${kind}(id,name,url) VALUES (?,?,?)`,
            args: [id, name, item.url ?? null],
          });
      }
    }
  }
}

async function planLinks(
  data: Manifest,
  edges: Edges,
  tx: Transaction,
  { writes, changes, preserved }: Plan,
) {
  const ids = {
    person: new Set(data.people.map((p) => p.id)),
    club: new Set(data.clubs.map((c) => c.id)),
    event: new Set(data.events.map((e) => e.id)),
  };
  const seen = new Set<string>();
  const projects = new Set<string>();
  for (const { table, left, a, right, b } of edges) {
    if (!ids[right].has(b) || (left === "person" && !ids.person.has(a)))
      throw new Error(`Undeclared reference in ${table}: ${a}, ${b}`);
    if (left === "project") projects.add(a);
    const key = JSON.stringify([table, a, b]);
    if (seen.has(key)) throw new Error(`Repeated relationship: ${key}`);
    seen.add(key);
  }
  if (projects.size) {
    const allowed = await tx.execute({
      sql: `SELECT id FROM projects WHERE revoked=0 AND source_order IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM project_teams WHERE project_id=projects.id)
          AND id IN (SELECT value FROM json_each(?))`,
      args: [JSON.stringify([...projects])],
    });
    if (allowed.rows.length !== projects.size)
      throw new Error("Only existing public unclaimed projects can be linked.");
  }

  const current = edges.length
    ? await tx.batch(
        edges.map(({ table, left, a, right, b, source }) => ({
          sql:
            table === "project_people"
              ? `SELECT EXISTS(SELECT 1 FROM project_people WHERE project_id=? AND person_id=?) AS linked,
            EXISTS(SELECT 1 FROM links WHERE project_id=? AND kind='source' AND url=?) AS cited`
              : `SELECT source_url FROM ${table} WHERE ${left}_id=? AND ${right}_id=?`,
          args: table === "project_people" ? [a, b, a, source] : [a, b],
        })),
      )
    : [];
  edges.forEach(({ table, left, a, right, b, source }, i) => {
    const row = current[i].rows[0];
    const label = `${table} ${a} / ${b}`;
    if (table === "project_people") {
      if (!row.linked) {
        changes.push(`Link ${label}`);
        writes.push({
          sql: "INSERT INTO project_people(project_id,person_id) VALUES (?,?)",
          args: [a, b],
        });
      }
      if (!row.cited && !seen.has(JSON.stringify(["source", a, source]))) {
        seen.add(JSON.stringify(["source", a, source]));
        changes.push(`Cite ${a} ${source}`);
        writes.push({
          sql: "INSERT INTO links(project_id,kind,url) VALUES (?,'source',?)",
          args: [a, source],
        });
      }
    } else if (!row || row.source_url === null) {
      changes.push(`Link ${label} ${source}`);
      writes.push({
        sql: `INSERT INTO ${table}(${left}_id,${right}_id,source_url) VALUES (?,?,?)
            ON CONFLICT(${left}_id,${right}_id) DO UPDATE SET source_url=excluded.source_url WHERE source_url IS NULL`,
        args: [a, b, source],
      });
    } else if (row.source_url !== source) preserved.push(`${label} source_url`);
  });
}

if (import.meta.main) {
  const args = Bun.argv.slice(2);
  if (args.length && args.join(" ") !== "--apply")
    throw new Error("Usage: bun ingest.ts [--apply] < community.json");
  const input = await Bun.stdin.json();
  const db = await directory();
  try {
    console.log(
      JSON.stringify(await ingest(input, db, args.length === 1), null, 2),
    );
  } finally {
    db.close();
  }
}
