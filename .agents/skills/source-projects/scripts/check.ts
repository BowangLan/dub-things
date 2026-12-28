import type { Client } from "@libsql/client";
import { z } from "zod";
import { database } from "../../../../lib/db/client";
import { url } from "../../../../lib/db/edit";

const batch = z.array(
  z.object({
    name: z.string().trim().min(1),
    urls: z.array(z.string().transform(url)).min(1),
  }),
);

function nameKey(name: string) {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function urlKey(value: string) {
  const u = new URL(value);
  const host = u.host.replace(/^www\./, "");
  const path = u.pathname.replace(/\/+$/, "");
  if (host === "github.com") {
    return (
      host +
      path
        .split("/")
        .slice(0, 3)
        .join("/")
        .toLowerCase()
        .replace(/\.git$/, "")
    );
  }
  // Keep meaningful IDs on shared hosts such as app stores.
  for (const key of [...u.searchParams.keys()])
    if (/^(utm_.*|fbclid|gclid)$/i.test(key)) u.searchParams.delete(key);
  u.searchParams.sort();
  return host + path + u.search + u.hash;
}

export async function check(input: unknown, db?: Client) {
  const leads = batch.parse(input);
  const index = new Map<string, Set<string>>();
  function add(key: string, label: string) {
    if (!key) return;
    if (!index.has(key)) index.set(key, new Set());
    index.get(key)!.add(label);
  }
  let directorySize = null;
  if (db) {
    const [projects, links] = await db.batch(
      [
        "SELECT id,name,url,revoked,source_order IS NULL AS unpublished FROM projects",
        `SELECT project_id,url FROM links WHERE kind != 'profile'
       UNION ALL SELECT project_id,r.url FROM project_repositories pr
       JOIN repositories r ON r.id=pr.repository_id`,
      ],
      "read",
    );
    directorySize = projects.rows.length;
    const labels = new Map<string, string>();
    for (const p of projects.rows) {
      const label =
        p.revoked || p.unpublished ? "nonpublic" : `directory:${p.id}`;
      labels.set(String(p.id), label);
      add(nameKey(String(p.id)), label);
      add(nameKey(String(p.name)), label);
      if (p.url) add(urlKey(String(p.url)), label);
    }
    for (const link of links.rows)
      add(urlKey(String(link.url)), labels.get(String(link.project_id))!);
  }
  const results = leads.map(({ name, urls }, i) => {
    const keys = [nameKey(name), ...urls.map(urlKey)];
    const matches = new Set(keys.flatMap((key) => [...(index.get(key) ?? [])]));
    for (const key of keys) add(key, `lead:${i + 1}`);
    return { lead: i + 1, name, matches: [...matches] };
  });
  return { directorySize, results };
}

if (import.meta.main) {
  const args = Bun.argv.slice(2);
  if (args.length && args.join(" ") !== "--directory")
    throw new Error("Usage: bun check.ts [--directory] < leads.json");
  const input = await Bun.stdin.json();
  const target = process.env.TURSO_DATABASE_URL;
  if (
    args.length &&
    target?.startsWith("file:") &&
    !(await Bun.file(target.slice(5)).exists())
  )
    throw new Error("Directory database file does not exist.");
  const db = args.length ? database() : undefined;
  try {
    console.log(JSON.stringify(await check(input, db), null, 2));
  } finally {
    db?.close();
  }
}
