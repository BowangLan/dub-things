import { selectedPlatforms } from "./platforms";
import { and, eq, gt, isNotNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { z } from "zod";
import { projectCampuses } from "../project-campuses";
import { projectCategories } from "../project-categories";
import { submitProjectUrl } from "../site";
import { linkRepositories, repositoryLinks } from "./project-links";
import { orm } from "./client";
import { check, edit, url } from "./edit";
import {
  featureRequests,
  projectClaims,
  projectSubmissions,
  projects,
  projectTeams,
  teamInvites,
  teamMembers,
  teams,
} from "./schema";

export type Identity = { id: string; email: string; name: string };

export async function dashboardData(user: Identity) {
  const db = orm();
  const mine = alias(teamMembers, "mine");
  const membership = and(eq(mine.user_id, user.id), eq(mine.team_id, teams.id));
  const [
    groups,
    members,
    invitations,
    sent,
    listings,
    claims,
    submissions,
    requests,
  ] = await db.batch([
    db
      .select({ id: teams.id, name: teams.name, owner: mine.owner })
      .from(teams)
      .innerJoin(mine, membership)
      .orderBy(teams.name),
    db
      .select({
        team: teams.id,
        id: teamMembers.user_id,
        name: teamMembers.display_name,
        owner: teamMembers.owner,
      })
      .from(teams)
      .innerJoin(mine, membership)
      .innerJoin(teamMembers, eq(teamMembers.team_id, teams.id))
      .orderBy(teamMembers.display_name),
    db
      .select({
        team: teams.id,
        name: teams.name,
        inviter: teamMembers.display_name,
      })
      .from(teamInvites)
      .innerJoin(teams, eq(teams.id, teamInvites.team_id))
      .innerJoin(
        teamMembers,
        and(
          eq(teamMembers.team_id, teams.id),
          eq(teamMembers.user_id, teamInvites.invited_by),
          eq(teamMembers.owner, true),
        ),
      )
      .where(
        and(
          eq(teamInvites.email, user.email),
          gt(teamInvites.expires_at, sql`unixepoch()`),
        ),
      ),
    db
      .select({ team: teamInvites.team_id, email: teamInvites.email })
      .from(teamInvites)
      .where(
        and(
          eq(teamInvites.invited_by, user.id),
          gt(teamInvites.expires_at, sql`unixepoch()`),
        ),
      ),
    db
      .select({
        id: projects.id,
        name: projects.name,
        category: projects.category,
        team: teams.id,
        hidden: projects.revoked,
      })
      .from(teams)
      .innerJoin(mine, membership)
      .innerJoin(projectTeams, eq(projectTeams.team_id, teams.id))
      .innerJoin(projects, eq(projects.id, projectTeams.project_id))
      .where(isNotNull(projects.source_order))
      .orderBy(projects.name),
    db
      .select({
        id: projectClaims.id,
        project: projects.id,
        name: projects.name,
        team: teams.id,
        declined: projectClaims.declined,
      })
      .from(teams)
      .innerJoin(mine, membership)
      .innerJoin(projectClaims, eq(projectClaims.team_id, teams.id))
      .innerJoin(projects, eq(projects.id, projectClaims.project_id))
      .where(
        and(eq(projects.revoked, false), isNotNull(projects.source_order)),
      ),
    db
      .select({
        id: projectSubmissions.id,
        name: projectSubmissions.name,
        team: projectSubmissions.team_id,
        declined: projectSubmissions.declined,
      })
      .from(projectSubmissions)
      .where(eq(projectSubmissions.submitted_by, user.id))
      .orderBy(sql`rowid DESC`),
    db
      .select({
        id: featureRequests.id,
        project: featureRequests.project_id,
        team: featureRequests.team_id,
        status: featureRequests.status,
        dates: sql<string>`(SELECT json_group_array(date) FROM featured_projects WHERE request_id=${featureRequests.id})`,
      })
      .from(featureRequests)
      .innerJoin(
        projectTeams,
        and(
          eq(projectTeams.project_id, featureRequests.project_id),
          eq(projectTeams.team_id, featureRequests.team_id),
        ),
      )
      .innerJoin(
        mine,
        and(
          eq(mine.team_id, featureRequests.team_id),
          eq(mine.user_id, user.id),
        ),
      )
      .orderBy(sql`feature_requests.rowid DESC`),
  ]);
  return {
    groups,
    members,
    invitations,
    sent,
    listings,
    claims,
    submissions,
    requests,
  };
}
export type DashboardData = Awaited<ReturnType<typeof dashboardData>>;

export function updateDashboard(user: Identity, form: FormData) {
  const get = (key: string) => String(form.get(key) ?? "").trim();
  const action = get("action");
  const team = get("team");
  const project = get("project");
  const email = get("email").toLowerCase();
  const name = get("name");
  const home = "/dashboard";
  const teamPage = home + "?team=" + encodeURIComponent(team);
  return edit(async (read, run) => {
    function join(id: string, owner: boolean) {
      run("INSERT OR IGNORE INTO users(id,name,email) VALUES (?,?,?)", user.id, user.name, user.email);
      run(
        "INSERT INTO team_members(team_id,user_id,owner,display_name) VALUES (?,?,?,?)",
        id,
        user.id,
        Number(owner),
        user.name,
      );
    }
    if (action === "create-team" || action === "rename")
      check(
        name && name.length <= 80,
        "Enter a team name of up to 80 characters.",
      );
    if (action === "create-team") {
      const id = crypto.randomUUID();
      run("INSERT INTO teams(id,name) VALUES (?,?)", id, name);
      join(id, true);
      if (get("from") === "submit") return submitProjectUrl;
      return get("claim")
        ? home + "?claim=" + encodeURIComponent(get("claim"))
        : home + "?team=" + id;
    }
    if (action === "request-feature" || action === "withdraw-feature") {
      check(
        await read(
          `SELECT 1 FROM project_teams pt
        JOIN team_members m ON m.team_id=pt.team_id
        JOIN projects p ON p.id=pt.project_id
        WHERE pt.project_id=? AND pt.team_id=? AND m.user_id=? AND NOT p.revoked AND p.source_order IS NOT NULL`,
          project,
          team,
          user.id,
        ),
        "Only a managing team can apply for homepage placement for a published project.",
      );
      const pending = await read(
        "SELECT id,team_id FROM feature_requests WHERE project_id=? AND status='pending'",
        project,
      );
      if (action === "withdraw-feature") {
        check(
          pending && pending.id === get("request") && pending.team_id === team,
          "This request is no longer pending for your team.",
        );
        run(
          "UPDATE feature_requests SET status='withdrawn' WHERE id=?",
          pending.id,
        );
      } else {
        check(!pending, "This project already has a pending application for homepage placement.");
        check(
          get("message").length <= 1000,
          "Keep your note to 1,000 characters or fewer.",
        );
        run(
          "INSERT INTO feature_requests(id,project_id,team_id,requested_by,message) VALUES (?,?,?,?,?)",
          crypto.randomUUID(),
          project,
          team,
          user.id,
          get("message"),
        );
      }
      return home;
    }
    if (action === "withdraw-submission") {
      run(
        "DELETE FROM project_submissions WHERE id=? AND submitted_by=?",
        get("request"),
        user.id,
      );
      return home;
    }
    if (action === "save-project" || action === "submit-project") {
      if (action === "save-project")
        check(
          await read(
            `SELECT 1 FROM project_teams pt JOIN team_members m ON m.team_id=pt.team_id
        JOIN projects p ON p.id=pt.project_id WHERE p.id=? AND m.user_id=? AND NOT p.revoked AND p.source_order IS NOT NULL`,
            project,
            user.id,
          ),
          "You no longer have access to edit this project.",
        );
      const category = get("category"),
        campus = get("campus") || null;
      check(
        name &&
          name.length <= 150 &&
          get("description") &&
          get("description").length <= 4000 &&
          get("credits").length <= 2000,
        "Check the project name, description and credits.",
      );
      check(
        projectCategories.some((c) => c === category) &&
          (!campus || projectCampuses.some((c) => c === campus)),
        "Choose a category and campus from the list.",
      );
      const platforms = selectedPlatforms(form);
      const projectUrl = get("url") ? url(get("url")) : null;
      const repos = repositoryLinks(get("repos"));
      if (action === "submit-project") {
        check(
          projectUrl || repos.length,
          "Add a project URL or a public GitHub repository.",
        );
        check(
          !projectUrl || projectUrl.length <= 2048,
          "Use a shorter project URL.",
        );
        const connection = get("uw_connection");
        check(
          connection && connection.length <= 2000,
          "Describe how your project is connected to UW in up to 2,000 characters.",
        );
        check(
          team &&
            (await read(
              "SELECT 1 FROM team_members WHERE team_id=? AND user_id=?",
              team,
              user.id,
            )),
          "Choose a team you belong to.",
        );
        check(
          !(await read(
            "SELECT 1 FROM project_submissions WHERE submitted_by=? AND name=? COLLATE NOCASE AND NOT declined",
            user.id,
            name,
          )),
          "You already have a pending submission with this name.",
        );
        run("INSERT OR IGNORE INTO users(id,name,email) VALUES (?,?,?)", user.id, user.name, user.email);
        run(
          `INSERT INTO project_submissions (id,submitted_by,team_id,email,name,description,category,campus,platforms,url,repos,credits,uw_connection)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          crypto.randomUUID(),
          user.id,
          team,
          user.email,
          name,
          get("description"),
          category,
          campus,
          platforms,
          projectUrl,
          repos.join("\n"),
          get("credits"),
          connection,
        );
        return home + "?submitted=1";
      }
      run(
        "UPDATE projects SET name=?,category=?,campus=?,platforms=?,description=?,credits=?,url=? WHERE id=?",
        name,
        category,
        campus,
        platforms,
        get("description"),
        get("credits"),
        projectUrl,
        project,
      );
      run("DELETE FROM project_repositories WHERE project_id=?", project);
      linkRepositories(run, project, repos);
      return home;
    }
    const member = await read(
      "SELECT owner FROM team_members WHERE team_id=? AND user_id=?",
      team,
      user.id,
    );
    if (action === "accept" || action === "decline") {
      check(
        await read(
          `SELECT 1 FROM team_invites i JOIN team_members m ON i.team_id=m.team_id AND i.invited_by=m.user_id
        WHERE i.team_id=? AND i.email=? AND m.owner AND i.expires_at>unixepoch()`,
          team,
          user.email,
        ),
        "This invitation is no longer available.",
      );
      run(
        "DELETE FROM team_invites WHERE team_id=? AND email=?",
        team,
        user.email,
      );
      if (action === "accept" && !member) join(team, false);
      return action === "accept" ? teamPage : home;
    }
    check(member, "You are not a member of this team.");
    if (action === "leave") {
      check(!member.owner, "Transfer ownership before leaving.");
      run(
        "DELETE FROM team_members WHERE team_id=? AND user_id=?",
        team,
        user.id,
      );
      return home;
    }
    check(member.owner, "Only the team owner can do that.");
    switch (action) {
      case "rename":
        run("UPDATE teams SET name=? WHERE id=?", name, team);
        break;
      case "invite":
        check(
          z.email().safeParse(email).success &&
            email.length <= 254 &&
            email !== user.email,
          "Enter a teammate’s email address.",
        );
        run(
          `INSERT INTO team_invites(team_id,invited_by,email,expires_at) VALUES (?,?,?,unixepoch()+604800)
          ON CONFLICT(team_id,email) DO UPDATE SET invited_by=excluded.invited_by,expires_at=excluded.expires_at`,
          team,
          user.id,
          email,
        );
        break;
      case "cancel-invite":
        run(
          "DELETE FROM team_invites WHERE team_id=? AND email=?",
          team,
          email,
        );
        break;
      case "remove":
      case "transfer": {
        const target = get("member");
        check(
          target !== user.id &&
            (await read(
              "SELECT 1 FROM team_members WHERE team_id=? AND user_id=?",
              team,
              target,
            )),
          "Choose another member of this team.",
        );
        if (action === "remove") {
          run(
            "DELETE FROM team_members WHERE team_id=? AND user_id=?",
            team,
            target,
          );
        } else {
          run("DELETE FROM team_invites WHERE team_id=?", team);
          run("DELETE FROM project_claims WHERE team_id=?", team);
          run(
            "UPDATE team_members SET owner=(user_id=?) WHERE team_id=?",
            target,
            team,
          );
        }
        break;
      }
      case "delete-team":
        check(
          !(await read("SELECT 1 FROM project_teams WHERE team_id=?", team)),
          "Ask a directory admin to unlink the team’s projects first.",
        );
        run("DELETE FROM team_members WHERE team_id=?", team);
        run("DELETE FROM teams WHERE id=?", team);
        return home;
      case "claim": {
        const evidence = get("evidence");
        check(
          evidence && evidence.length <= 2000,
          "Explain how we can verify your team’s work in up to 2,000 characters.",
        );
        check(
          await read(
            `SELECT 1 FROM projects p WHERE p.id=? AND NOT p.revoked AND p.source_order IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM project_teams WHERE project_id=p.id)`,
            project,
          ),
          "This listing is no longer available to claim.",
        );
        check(
          !(await read(
            "SELECT 1 FROM project_claims WHERE project_id=? AND team_id=? AND NOT declined",
            project,
            team,
          )),
          "This team already has a pending claim.",
        );
        run(
          "DELETE FROM project_claims WHERE project_id=? AND team_id=?",
          project,
          team,
        );
        run(
          "INSERT INTO project_claims(id,project_id,team_id,requested_by,email,evidence) VALUES (?,?,?,?,?,?)",
          crypto.randomUUID(),
          project,
          team,
          user.id,
          user.email,
          evidence,
        );
        return home;
      }
      case "withdraw":
        run(
          "DELETE FROM project_claims WHERE team_id=? AND id=?",
          team,
          get("request"),
        );
        return home;
      default:
        check(false, "Unknown action.");
    }
    return teamPage;
  });
}
