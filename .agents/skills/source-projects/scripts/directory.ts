import { database } from "../../../../lib/db/client";

export function nameKey(name: string) {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export function urlKey(value: string) {
  const u = new URL(value);
  const host = u.host.replace(/^www\./, "");
  const path = u.pathname.replace(/\/+$/, "");
  if (host === "linkedin.com" && /^\/in\/[^/]+$/i.test(path))
    return host + path.toLowerCase();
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

export async function directory() {
  const target = process.env.TURSO_DATABASE_URL;
  if (
    target?.startsWith("file:") &&
    !(await Bun.file(target.slice(5)).exists())
  )
    throw new Error("Directory database file does not exist.");
  return database();
}
