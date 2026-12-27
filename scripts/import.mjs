import { readFileSync, writeFileSync, renameSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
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
const path = "data/projects.sqlite";
rmSync(path + ".tmp", { force: true });
const db = new DatabaseSync(path + ".tmp");
db.exec(readFileSync("data/schema.sql", "utf8"));
db.exec("BEGIN");
const insert = (table) => {
  const fields = db.prepare("PRAGMA table_info(" + table + ")").all();
  return db.prepare(
    "INSERT INTO " +
      table +
      " VALUES (" +
      fields.map(() => "?").join(",") +
      ")",
  );
};
const project = insert("projects"),
  person = insert("people"),
  repo = insert("repositories"),
  credit = insert("project_people"),
  code = insert("project_repositories"),
  link = insert("links");
const identities = new Map();
for (const r of rows) {
  const id = slug(r.Project);
  const profiles = urls(r.Profiles);
  project.run(
    id,
    r.Project,
    r.Category,
    r.Campus,
    r.Format,
    r["What it does"],
    r.Builders,
    urls(r["Project URL"])[0] ?? null,
    r["Date shown"],
    r["Date basis"],
    r.Scope,
    r["Evidence group"],
    r["Evidence type"],
    r["Traction evidence"],
    r.Confidence,
    r["Score out of 10"],
  );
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
      person.run(identity.id, name);
    }
    credit.run(id, identity.id);
  }
  for (const url of urls(r["Public GitHub"])) {
    const key = new URL(url).pathname.slice(1);
    if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(url)) throw Error(url);
    if (!db.prepare("SELECT 1 FROM repositories WHERE id=?").get(key))
      repo.run(
        key,
        url,
        r["License identifier"] || null,
        r.Stars || null,
        r.Forks || null,
        r["Repository created"] || null,
      );
    code.run(id, key);
  }
  for (const [kind, values] of Object.entries({
    profile: profiles,
    source: urls(r["Discovery and evidence URLs"]),
    unavailable: urls(r["Unavailable code link"]),
  })) {
    for (const url of new Set(values)) link.run(id, kind, url);
  }
}
db.exec("COMMIT");
const people = db.prepare(
  "SELECT id,name FROM people JOIN project_people ON id=person_id WHERE project_id=? ORDER BY project_people.rowid",
);
const repos = db.prepare(
  "SELECT * FROM repositories JOIN project_repositories ON id=repository_id WHERE project_id=?",
);
const links = db.prepare(
  "SELECT kind,url FROM links WHERE project_id=? ORDER BY rowid",
);
const directory = db
  .prepare("SELECT * FROM projects ORDER BY rowid")
  .all()
  .map((p) => ({
    ...p,
    people: people.all(p.id),
    repos: repos.all(p.id),
    links: links.all(p.id),
  }));
console.log(
  directory.length,
  "projects,",
  db.prepare("SELECT count(*) n FROM people").get().n,
  "builders,",
  db.prepare("SELECT count(*) n FROM repositories").get().n,
  "repositories",
);
db.close();
renameSync(path + ".tmp", path);
writeFileSync("data/directory.json", JSON.stringify(directory));
