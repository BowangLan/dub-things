import type { InStatement, InValue, ResultSet, Row } from "@libsql/client";
import { projectCampuses } from "../project-campuses";
import { projectCategories } from "../project-categories";
import { database } from "./client";
import type { projects, repositories, people, links } from "./schema";

type RecordRow = Omit<typeof projects.$inferSelect, "revoke_code_hash"> & {
  has_code: number;
  team_names: string | null;
};
function records<T>(result: ResultSet): T[] {
  return result.rows.map((row) => ({ ...row }) as T);
}

export async function adminData(id?: string, includeMembers = false) {
  const related = (sql: string) => ({ sql, args: [id ?? ""] });
  const [
    projectsResult,
    teamsResult,
    peopleResult,
    repoResult,
    linksResult,
    assignedResult,
    usersResult,
  ] = await database().batch(
    [
      `SELECT p.id, p.name, category, campus, format, description, credits, url,
 date_shown, date_basis, scope, evidence_group, evidence_type, traction,
 confidence, score, source_order, revoked, revoke_code_hash IS NOT NULL AS has_code,
 (SELECT group_concat(name, ', ') FROM teams JOIN project_teams ON team_id=teams.id WHERE project_id=p.id) AS team_names
 FROM projects p WHERE source_order IS NOT NULL ORDER BY source_order`,
      includeMembers
        ? `SELECT teams.*,group_concat(user_id, ', ') members FROM teams LEFT JOIN team_members ON teams.id=team_id GROUP BY teams.id ORDER BY name`
        : "SELECT id,name,NULL AS members FROM teams ORDER BY name",
      related(
        "SELECT id,name FROM people JOIN project_people ON person_id=id WHERE project_id=? ORDER BY project_people.rowid",
      ),
      related(
        "SELECT repositories.* FROM repositories JOIN project_repositories ON repository_id=id WHERE project_id=? ORDER BY project_repositories.rowid",
      ),
      related("SELECT * FROM links WHERE project_id=? ORDER BY rowid"),
      related("SELECT team_id FROM project_teams WHERE project_id=?"),
      ...(includeMembers ? ["SELECT id FROM users ORDER BY id"] : []),
    ],
    "read",
  );
  const rows = records<RecordRow>(projectsResult);
  return {
    rows,
    project: rows.find((row) => row.id === id),
    teams: records<{ id: string; name: string; members: string | null }>(
      teamsResult,
    ),
    users: usersResult ? records<{ id: string }>(usersResult) : [],
    builders: records<typeof people.$inferSelect>(peopleResult),
    repos: records<typeof repositories.$inferSelect>(repoResult),
    resources: records<typeof links.$inferSelect>(linksResult),
    assigned: assignedResult.rows.map((row) => String(row.team_id)),
  };
}

// Keep permission checks and the resulting writes in the same transaction.
async function edit(
  prepare: (
    getRow: (sql: string, ...args: InValue[]) => Promise<Row | undefined>,
    run: (sql: string, ...args: InValue[]) => void,
  ) => Promise<string>,
) {
  const tx = await database().transaction("write");
  try {
    const statements: InStatement[] = [];
    const path = await prepare(
      async (sql, ...args) => (await tx.execute({ sql, args })).rows[0],
      (sql, ...args) => {
        statements.push({ sql, args });
      },
    );
    await tx.batch(statements);
    await tx.commit();
    return path;
  } finally {
    tx.close();
  }
}

export class Invalid extends Error {}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Invalid(message);
}
function url(value: string) {
  check(
    /^https:\/\//i.test(value) &&
      URL.canParse(value) &&
      !new URL(value).username &&
      !new URL(value).password &&
      !/\s/.test(value),
    "Use valid HTTPS links without credentials.",
  );
  return value;
}
function count(value: string) {
  if (!value) return null;
  check(
    /^\d+$/.test(value) && Number.isSafeInteger(Number(value)),
    "Enter a nonnegative whole number.",
  );
  return Number(value);
}
export async function manage(
  form: FormData,
  access: "admin" | "unclaimed" = "admin",
) {
  const restricted = access === "unclaimed";
  const get = (key: string) => String(form.get(key) ?? "").trim();
  const lines = (key: string) =>
    get(key)
      .split(/\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  const id = get("id"),
    action = get("action");
  check(
    /^[a-zA-Z0-9_-]+$/.test(id),
    "Use letters, numbers, hyphens or underscores for the ID.",
  );
  if (restricted)
    check(
      ["create", "save", "hide", "restore", "delete"].includes(action) &&
        !form.has("team") &&
        !form.has("code") &&
        !form.has("clear"),
      "Only unclaimed project changes are allowed.",
    );
  const code = String(form.get("code") ?? "");
  check(
    !code || (code.trim() && code.length <= 256),
    "Enter a code of 1–256 characters.",
  );
  const hash = code
    ? await Bun.password.hash(code, {
        algorithm: "argon2id",
        memoryCost: 32768,
        timeCost: 3,
      })
    : null;
  return edit(async (getRow, run) => {
    if (action === "user" || action === "remove-user") {
      if (action === "user") run("INSERT INTO users VALUES (?)", id);
      else {
        run("DELETE FROM team_members WHERE user_id=?", id);
        run("DELETE FROM users WHERE id=?", id);
      }
      return "/admin?tab=teams";
    }
    if (
      action === "team" ||
      action === "create-team" ||
      action === "remove-team"
    ) {
      if (action === "create-team")
        check(
          !(await getRow("SELECT 1 FROM teams WHERE id=?", id)),
          "That team ID is already in use.",
        );
      run("DELETE FROM team_members WHERE team_id=?", id);
      if (action === "remove-team") {
        run("DELETE FROM project_teams WHERE team_id=?", id);
        run("DELETE FROM teams WHERE id=?", id);
      } else {
        check(get("name"), "Enter a team name.");
        run(
          "INSERT INTO teams VALUES (?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name",
          id,
          get("name"),
        );
        for (const member of new Set(
          get("members")
            .split(/[,\s]+/)
            .filter(Boolean),
        )) {
          run("INSERT OR IGNORE INTO users VALUES (?)", member);
          run("INSERT INTO team_members VALUES (?,?)", id, member);
        }
      }
      return "/admin?tab=teams";
    }
    const fields = [
      "name",
      "category",
      "format",
      "description",
      "credits",
      "date_shown",
      "date_basis",
      "scope",
      "evidence_group",
      "evidence_type",
      "traction",
      "confidence",
    ];
    const columns = [...fields, "campus", "score", "url", "source_order"];
    const existing = await getRow(
      `SELECT ${columns.join(",")}, revoked,
            EXISTS (SELECT 1 FROM project_teams WHERE project_id=projects.id) AS claimed
           FROM projects WHERE id=?`,
      id,
    );
    if (restricted && existing) {
      check(
        !existing.claimed && existing.source_order !== null,
        "Unclaimed project not found.",
      );
      if (action === "save") {
        for (const field of columns)
          if (!form.has(field)) form.set(field, String(existing[field] ?? ""));
      }
    }
    if (action === "create")
      check(!existing, "This project ID already exists.");
    else check(existing, "Project no longer exists.");
    if (action === "hide" || action === "restore") {
      run(
        "UPDATE projects SET revoked=?,revoke_code_hash=NULL WHERE id=?",
        Number(action === "hide"),
        id,
      );
      return "/admin?edit=" + id;
    }
    check(["delete", "create", "save"].includes(action), "Unknown operation.");
    const replaceAll = !restricted || action === "delete";
    if (replaceAll || form.has("builders"))
      run("DELETE FROM project_people WHERE project_id=?", id);
    if (replaceAll || form.has("repos"))
      run("DELETE FROM project_repositories WHERE project_id=?", id);
    if (replaceAll || form.has("links"))
      run("DELETE FROM links WHERE project_id=?", id);
    if (!restricted) run("DELETE FROM project_teams WHERE project_id=?", id);
    if (action === "delete") {
      check(get("confirm") === id, "Type the project ID to confirm deletion.");
      run("DELETE FROM projects WHERE id=?", id);
      return "/admin";
    }
    const category = get("category");
    check(
      get("name") && category && get("description"),
      "Enter a name, category and description.",
    );
    check(
      projectCategories.some((name) => name === category),
      "Choose a category from the list.",
    );
    const campus = get("campus") || null;
    check(
      campus === null || projectCampuses.some((name) => name === campus),
      "Choose a campus from the list.",
    );
    const score = count(get("score")) ?? 0;
    check(score <= 10, "Score must be between 0 and 10.");
    const order =
      count(get("source_order")) ??
      Number(
        (
          await getRow(
            "SELECT coalesce(max(source_order),-1)+1 AS n FROM projects",
          )
        )?.n,
      );
    run(
      `INSERT INTO projects(id,${columns.join(",")}) VALUES (?,${columns.map(() => "?").join(",")}) ON CONFLICT(id) DO UPDATE SET ${columns.map((k) => k + "=excluded." + k).join(",")}`,
      id,
      ...fields.map(get),
      campus,
      score,
      get("url") ? url(get("url")) : null,
      order,
    );
    const teams = form.getAll("team");
    check(
      !hash || (!teams.length && !existing?.revoked),
      "Only visible, unclaimed projects accept a code.",
    );
    for (const team of teams)
      run("INSERT INTO project_teams VALUES (?,?)", id, String(team));
    if (hash || teams.length || form.has("clear"))
      run("UPDATE projects SET revoke_code_hash=? WHERE id=?", hash, id);
    for (const line of lines("builders")) {
      const [key, name] = line.split("|").map((s) => s.trim());
      check(key && name, "Use builder ID | name.");
      if (restricted)
        check(
          !(await getRow(
            `SELECT 1 FROM people p JOIN project_people pp ON p.id=pp.person_id
          JOIN project_teams t ON t.project_id=pp.project_id WHERE p.id=? AND p.name<>?`,
            key,
            name,
          )),
          "Cannot rename a builder on a claimed project.",
        );
      run(
        "INSERT INTO people VALUES (?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name",
        key,
        name,
      );
      run("INSERT INTO project_people VALUES (?,?)", id, key);
    }
    for (const line of lines("repos")) {
      const [link, license, stars, forks, created] = line
        .split("|")
        .map((s) => s.trim());
      check(
        /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(link),
        "Use https://github.com/owner/repository.",
      );
      const key = link.slice(19);
      if (restricted)
        check(
          !(await getRow(
            `SELECT 1 FROM repositories r JOIN project_repositories pr ON r.id=pr.repository_id
          JOIN project_teams t ON t.project_id=pr.project_id WHERE r.id=? AND
          (r.url,r.license,r.stars,r.forks,r.created) IS NOT (?,?,?,?,?)`,
            key,
            link,
            license || null,
            count(stars),
            count(forks),
            created || null,
          )),
          "Cannot edit a repository on a claimed project.",
        );
      run(
        "INSERT INTO repositories (id, url, license, stars, forks, created) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET url=excluded.url,license=excluded.license,stars=excluded.stars,forks=excluded.forks,created=excluded.created",
        key,
        link,
        license || null,
        count(stars),
        count(forks),
        created || null,
      );
      run("INSERT INTO project_repositories VALUES (?,?)", id, key);
    }
    for (const kind of ["profile", "source", "unavailable"])
      for (const link of new Set(lines(kind)))
        run("INSERT INTO links VALUES (?,?,?)", id, kind, url(link));
    return "/admin?edit=" + id;
  });
}
