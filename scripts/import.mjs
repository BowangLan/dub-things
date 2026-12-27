import { databasePath as path } from "../lib/db/directory";
import { readFileSync, renameSync, rmSync } from "node:fs";
import { drizzle } from "drizzle-orm/bun-sqlite";
import {
  projects,
  people,
  projectPeople,
  repositories,
  projectRepositories,
  links,
} from "../lib/db/schema";
import { parse } from "csv-parse/sync";

const rows = parse(readFileSync("data/projects.csv"), {
  bom: true,
  columns: true,
  skip_empty_lines: true,
});
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
function urls(value) {
  return value
    .split(" | ")
    .filter(Boolean)
    .map((s) => {
      const url = new URL(s);
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        /\s/.test(s)
      )
        throw Error("Invalid URL: " + s);
      return s;
    });
}
function builders(credit) {
  // Keep aliases, affiliations and unnamed contributors in the original credit only.
  if (
    [
      "Laureata, Inc.",
      "NextStep AI Inc.",
      "UW alumnus behind Hobbyful",
    ].includes(credit)
  )
    return [];
  return credit
    .replace(/^CSS 360 Team D · /, "")
    .split(" · ")[0]
    .split(/, | and /)
    .filter(
      (name) =>
        !/^(other contributors|contributors|collaborators|teammates|four teammates|the .* team|adapting )/.test(
          name,
        ),
    );
}
rmSync(path + ".tmp", { force: true });
const db = drizzle(path + ".tmp");
try {
  db.$client.exec(readFileSync("data/schema.sql", "utf8"));
  db.transaction((tx) => {
    const identities = new Map();
    for (const r of rows) {
      const id = slug(r.Project);
      const profiles = urls(r.Profiles);
      tx.insert(projects)
        .values({
          id,
          name: r.Project,
          category: r.Category,
          campus: r.Campus,
          format: r.Format,
          description: r["What it does"],
          credits: r.Builders,
          url: urls(r["Project URL"])[0] ?? null,
          date_shown: r["Date shown"],
          date_basis: r["Date basis"],
          scope: r.Scope,
          evidence_group: r["Evidence group"],
          evidence_type: r["Evidence type"],
          traction: r["Traction evidence"],
          confidence: r.Confidence,
          score: r["Score out of 10"],
        })
        .run();
      for (const name of builders(r.Builders)) {
        const matches = identities.get(name) ?? [];
        let identity = matches.find((m) =>
          profiles.some((p) => m.profiles.includes(p)),
        );
        if (!identity) {
          identity = {
            id: slug(name) + (matches.length ? "-" + id : ""),
            profiles,
          };
          matches.push(identity);
          identities.set(name, matches);
          tx.insert(people).values({ id: identity.id, name }).run();
        }
        tx.insert(projectPeople)
          .values({ project_id: id, person_id: identity.id })
          .run();
      }
      for (const url of urls(r["Public GitHub"])) {
        const key = new URL(url).pathname.slice(1);
        if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(url))
          throw Error(url);
        tx.insert(repositories)
          .values({
            id: key,
            url,
            license: r["License identifier"] || null,
            stars: r.Stars || null,
            forks: r.Forks || null,
            created: r["Repository created"] || null,
          })
          .onConflictDoNothing({ target: repositories.id })
          .run();
        tx.insert(projectRepositories)
          .values({ project_id: id, repository_id: key })
          .run();
      }
      for (const [kind, values] of Object.entries({
        profile: profiles,
        source: urls(r["Discovery and evidence URLs"]),
        unavailable: urls(r["Unavailable code link"]),
      })) {
        for (const url of new Set(values))
          tx.insert(links).values({ project_id: id, kind, url }).run();
      }
    }
  });
} finally {
  db.$client.close();
}
renameSync(path + ".tmp", path);
console.log(rows.length, "projects imported");
