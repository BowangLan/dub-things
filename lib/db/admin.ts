import { decodePlatforms, selectedPlatforms } from "./platforms";
import { linkRepositories, repositoryLinks } from "./project-links";
import { check, edit, url } from "./edit";
import { type PersonLinks, validatePersonLinks } from "./person-links";
export { Invalid } from "./edit";
import type { ResultSet } from "@libsql/client";
import { projectCampuses } from "../project-campuses";
import { projectCategories } from "../project-categories";
import { database } from "./client";
import type {
  projects,
  repositories,
  people,
  links,
  projectSubmissions,
  revokeRequests,
} from "./schema";

type Raw<T> = Omit<T, "platforms"> & { platforms: string };

type RecordRow = Omit<typeof projects.$inferSelect, "revoke_code_hash"> & {
  has_code: number;
  team_names: string | null;
};
function records<T>(result: ResultSet): T[] {
  return result.rows.map((row) => ({ ...row }) as T);
}

type RevokeRequest = typeof revokeRequests.$inferSelect & { project: string };

export async function revokeRequestHistory() {
  return records<RevokeRequest>(
    await database().execute(
      `SELECT r.*,p.name AS project FROM revoke_requests r JOIN projects p ON p.id=r.project_id
     WHERE r.resolution IS NOT NULL ORDER BY r.resolved_at DESC, r.rowid DESC`,
    ),
  );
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
    claimsResult,
    revokeResult,
    submissionsResult,
    usersResult,
  ] = await database().batch(
    [
      `SELECT p.id, p.name, category, campus, platforms, description, credits, url,
 date_shown, date_basis, scope, evidence_group, evidence_type, traction,
 confidence, score, source_order, revoked, revoke_code_hash IS NOT NULL AS has_code,
 (SELECT group_concat(name, ', ') FROM teams JOIN project_teams ON team_id=teams.id WHERE project_id=p.id) AS team_names
 FROM projects p WHERE source_order IS NOT NULL ORDER BY source_order`,
      includeMembers
        ? `SELECT teams.*,group_concat(user_id, ', ') members, max(CASE WHEN owner THEN user_id END) owner FROM teams LEFT JOIN team_members ON teams.id=team_id GROUP BY teams.id ORDER BY name`
        : "SELECT id,name,NULL AS members,NULL AS owner FROM teams ORDER BY name",
      related(
        "SELECT people.* FROM people JOIN project_people ON person_id=id WHERE project_id=? ORDER BY project_people.rowid",
      ),
      related(
        "SELECT repositories.* FROM repositories JOIN project_repositories ON repository_id=id WHERE project_id=? ORDER BY project_repositories.rowid",
      ),
      related("SELECT * FROM links WHERE project_id=? ORDER BY rowid"),
      related("SELECT team_id FROM project_teams WHERE project_id=?"),
      `SELECT c.id,c.project_id,p.name AS project,t.name AS team,c.team_id,c.email,c.evidence FROM project_claims c
        JOIN teams t ON c.team_id=t.id JOIN projects p ON p.id=c.project_id
        WHERE NOT c.declined AND NOT p.revoked AND p.source_order IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM project_teams WHERE project_id=p.id) ORDER BY c.rowid`,
      `SELECT r.*,p.name AS project FROM revoke_requests r JOIN projects p ON p.id=r.project_id
        WHERE r.resolution IS NULL AND NOT p.revoked AND p.source_order IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM project_teams WHERE project_id=p.id) ORDER BY r.rowid`,
      `SELECT s.*,t.name AS team FROM project_submissions s LEFT JOIN teams t ON s.team_id=t.id WHERE NOT s.declined ORDER BY s.rowid`,
      ...(includeMembers ? ["SELECT id FROM users ORDER BY id"] : []),
    ],
    "read",
  );
  const rows = records<Raw<RecordRow>>(projectsResult).map(decodePlatforms);
  return {
    rows,
    project: rows.find((row) => row.id === id),
    teams: records<{
      id: string;
      name: string;
      members: string | null;
      owner: string | null;
    }>(teamsResult),
    claims: records<{
      id: string;
      project_id: string;
      project: string;
      team: string;
      team_id: string;
      email: string;
      evidence: string;
    }>(claimsResult),
    revokeRequests: records<RevokeRequest>(revokeResult),
    submissions: records<
      Raw<typeof projectSubmissions.$inferSelect> & { team: string | null }
    >(submissionsResult).map(decodePlatforms),
    users: usersResult ? records<{ id: string }>(usersResult) : [],
    builders: records<typeof people.$inferSelect>(peopleResult),
    repos: records<typeof repositories.$inferSelect>(repoResult),
    resources: records<typeof links.$inferSelect>(linksResult),
    assigned: assignedResult.rows.map((row) => String(row.team_id)),
  };
}

export const profileFields = [
  "linkedin_url",
  "github_profile_url",
  "website_url",
] as const;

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
        !form.has("team"),
      "Only unclaimed project changes are allowed.",
    );
  check(
    !form.has("code") && !form.has("clear"),
    "Manage revoke codes separately from project edits.",
  );
  return edit(async (getRow, run) => {
    function closeRevokeRequests(projectId: string) {
      run(
        `UPDATE revoke_requests SET resolution='closed', resolved_at=unixepoch()
        WHERE project_id=? AND resolution IS NULL`,
        projectId,
      );
    }

    if (action === "user" || action === "remove-user") {
      if (action === "user") run("INSERT INTO users (id) VALUES (?)", id);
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
      if (action === "remove-team") {
        run("DELETE FROM team_members WHERE team_id=?", id);
        run("DELETE FROM project_teams WHERE team_id=?", id);
        run("DELETE FROM teams WHERE id=?", id);
      } else {
        check(get("name"), "Enter a team name.");
        run(
          "INSERT INTO teams VALUES (?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name",
          id,
          get("name"),
        );
        const members = [
          ...new Set(
            get("members")
              .split(/[,\s]+/)
              .filter(Boolean),
          ),
        ];
        const owner = get("owner");
        check(
          !owner || members.includes(owner),
          "The owner must be a team member.",
        );
        run(
          "DELETE FROM team_members WHERE team_id=? AND user_id NOT IN (SELECT value FROM json_each(?))",
          id,
          JSON.stringify(members),
        );
        run(
          "DELETE FROM team_invites WHERE team_id=? AND invited_by<>?",
          id,
          owner,
        );
        run(
          "DELETE FROM project_claims WHERE team_id=? AND requested_by<>?",
          id,
          owner,
        );
        for (const member of members) {
          run("INSERT OR IGNORE INTO users (id) VALUES (?)", member);
          run(
            "INSERT INTO team_members(team_id,user_id,owner) VALUES (?,?,?) ON CONFLICT(team_id,user_id) DO UPDATE SET owner=excluded.owner",
            id,
            member,
            Number(member === owner),
          );
        }
      }
      return "/admin?tab=teams";
    }
    if (action === "approve-submission" || action === "decline-submission") {
      const submission = await getRow(
        "SELECT * FROM project_submissions WHERE id=? AND NOT declined",
        id,
      );
      check(submission, "This submission is no longer pending.");
      if (action === "decline-submission") {
        run("UPDATE project_submissions SET declined=1 WHERE id=?", id);
        return "/admin?tab=submissions";
      }
      const project = get("project_id");
      check(
        /^[a-zA-Z0-9_-]{1,100}$/.test(project),
        "Use letters, numbers, hyphens or underscores for the project ID.",
      );
      check(
        !(await getRow("SELECT 1 FROM projects WHERE id=?", project)),
        "This project ID is already in use.",
      );
      const team = submission.team_id ?? crypto.randomUUID();
      if (!submission.team_id) {
        run("INSERT INTO teams(id,name) VALUES (?,?)", team, submission.name);
        run(
          "INSERT INTO team_members(team_id,user_id,owner) VALUES (?,?,1)",
          team,
          submission.submitted_by,
        );
      }
      run(
        `INSERT INTO projects(id,name,category,campus,platforms,description,credits,url,date_shown,date_basis,scope,evidence_group,evidence_type,traction,confidence,score,source_order)
        SELECT ?,name,category,campus,platforms,description,credits,url,date('now'),'Listed','Main','','','','',0,
        (SELECT coalesce(max(source_order),-1)+1 FROM projects) FROM project_submissions WHERE id=?`,
        project,
        id,
      );
      run(
        "INSERT INTO project_teams(project_id,team_id) VALUES (?,?)",
        project,
        team,
      );
      linkRepositories(run, project, repositoryLinks(String(submission.repos)));
      run("DELETE FROM project_submissions WHERE id=?", id);
      return "/admin?tab=submissions";
    }
    if (action === "approve-claim" || action === "decline-claim") {
      const claim = await getRow(
        `SELECT c.project_id,c.team_id FROM project_claims c
        JOIN team_members m ON m.team_id=c.team_id AND m.user_id=c.requested_by
        JOIN projects p ON p.id=c.project_id
        WHERE c.id=? AND NOT c.declined AND m.owner AND NOT p.revoked AND p.source_order IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM project_teams WHERE project_id=p.id)`,
        id,
      );
      check(claim, "This request is no longer available.");
      if (action === "approve-claim") {
        run(
          "INSERT INTO project_teams VALUES (?,?)",
          claim.project_id,
          claim.team_id,
        );
        run(
          "UPDATE projects SET revoke_code_hash=NULL WHERE id=?",
          claim.project_id,
        );
        run("DELETE FROM project_claims WHERE project_id=?", claim.project_id);
        closeRevokeRequests(String(claim.project_id));
      } else run("UPDATE project_claims SET declined=1 WHERE id=?", id);
      return "/admin?tab=claims";
    }
    const fields = [
      "name",
      "category",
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
    const scalarColumns = [...fields, "campus", "score", "url", "source_order"];
    const columns = [...scalarColumns, "platforms"];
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
        for (const field of scalarColumns)
          if (!form.has(field)) form.set(field, String(existing[field] ?? ""));
      }
    }
    if (action === "create")
      check(!existing, "This project ID already exists.");
    else check(existing, "Project no longer exists.");
    if (action === "hide" || action === "restore") {
      run("DELETE FROM project_claims WHERE project_id=?", id);
      closeRevokeRequests(id);
      run(
        "UPDATE projects SET revoked=?,revoke_code_hash=NULL WHERE id=?",
        Number(action === "hide"),
        id,
      );
      return "/admin?edit=" + id;
    }
    check(["delete", "create", "save"].includes(action), "Unknown operation.");
    const replaceAll = !restricted || action === "delete";
    if (replaceAll || form.has("people") || form.has("builders"))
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
    const platforms =
      restricted && existing && !form.has("platforms")
        ? existing.platforms
        : selectedPlatforms(form);
    run(
      `INSERT INTO projects(id,${columns.join(",")}) VALUES (?,${columns.map(() => "?").join(",")}) ON CONFLICT(id) DO UPDATE SET ${columns.map((k) => k + "=excluded." + k).join(",")}`,
      id,
      ...fields.map(get),
      campus,
      score,
      get("url") ? url(get("url")) : null,
      order,
      platforms,
    );
    const teams = form.getAll("team");
    if (teams.length) {
      run("DELETE FROM project_claims WHERE project_id=?", id);
      closeRevokeRequests(id);
      run("UPDATE projects SET revoke_code_hash=NULL WHERE id=?", id);
      for (const team of teams)
        run("INSERT INTO project_teams VALUES (?,?)", id, String(team));
    }
    if (!restricted)
      run(
        `UPDATE feature_requests SET status='withdrawn' WHERE project_id=? AND status='pending'
      AND NOT EXISTS (SELECT 1 FROM project_teams WHERE project_id=? AND team_id=feature_requests.team_id)`,
        id,
        id,
      );
    const names = form.getAll("builder_name");
    const builders = form
      .getAll("builder_id")
      .map((key, i) => [String(key).trim(), String(names[i] ?? "").trim()]);
    // Older admin forms submitted only IDs and names.
    for (const line of lines("builders"))
      builders.push(line.split("|").map((value) => value.trim()));
    for (const [i, [key, name]] of builders.entries()) {
      check(key && name, "Enter a builder ID and name.");
      const links: PersonLinks = {};
      for (const field of profileFields) {
        const input = `${field}.${i}`;
        if (form.has(input)) links[field] = get(input) || null;
      }
      validatePersonLinks(links);
      const fields = ["name", ...Object.keys(links)];
      const values = [name, ...Object.values(links)];
      if (restricted)
        check(
          !(await getRow(
            `SELECT 1 FROM people p JOIN project_people pp ON p.id=pp.person_id
          JOIN project_teams t ON t.project_id=pp.project_id WHERE p.id=? AND
          (${fields.map((field) => "p." + field + " IS NOT ?").join(" OR ")})`,
            key,
            ...values,
          )),
          "Cannot edit a builder on a claimed project.",
        );
      run(
        `INSERT INTO people (id,${fields.join(",")}) VALUES (?,${fields.map(() => "?").join(",")})
         ON CONFLICT(id) DO UPDATE SET ${fields.map((field) => field + "=excluded." + field).join(",")}`,
        key,
        ...values,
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
