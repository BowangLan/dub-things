import { z } from "zod";
import type { Client, Transaction } from "@libsql/client";
import { database } from "@/lib/db/client";
import { check } from "@/lib/db/edit";
import { featureToday } from "@/lib/feature-dates";
import { MAX_FEATURED_PROJECTS, preview, rank } from "./schedule";

const position = z.int().min(1).max(MAX_FEATURED_PROJECTS);
const range = z.object({ start: z.iso.date(), end: z.iso.date() });
const interval = range.extend({ position, project: z.string().min(1) });
const change = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("remove"), original: interval }),
  z.object({
    kind: z.literal("book"),
    target: interval,
    request: z.string().min(1).nullable(),
    original: interval.optional(),
    replace: z.string().min(1).optional(),
  }),
  range.extend({
    kind: z.literal("fill"),
    duration: z.int(),
    cooldown: z.int(),
    skip: z.array(z.string()).optional(),
  }),
]);
const command = z.union([
  z.object({ deny: z.string().min(1) }),
  z.object({ change, expected: z.string() }),
]);

const projectRows = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    stars: z.number().nullable(),
    updated: z.string().nullable(),
  }),
);
const placements = z.array(
  z.object({
    date: z.string(),
    position: z.number(),
    project: z.string(),
    request: z.string().nullable(),
    source: z.enum(["manual", "auto", "request"]),
  }),
);
const requestRows = z.array(
  z.object({
    id: z.string(),
    project: z.string(),
    team: z.string(),
    message: z.string(),
    created: z.number(),
    status: z.enum(["pending", "accepted", "denied", "withdrawn"]),
  }),
);
const published = "NOT p.revoked AND p.source_order IS NOT NULL";

const queries = [
  `SELECT p.id,p.name,max(r.stars) stars,
    nullif(max(coalesce(p.updated_at,''),coalesce(max(r.latest_commit_at),'')),'') updated
    FROM projects p LEFT JOIN project_repositories pr ON pr.project_id=p.id
    LEFT JOIN repositories r ON r.id=pr.repository_id WHERE ${published} GROUP BY p.id`,
  `SELECT f.date,f.position,f.project_id project,f.request_id request,f.source
    FROM featured_projects f JOIN projects p ON p.id=f.project_id WHERE ${published}
    ORDER BY f.date,f.position`,
  `SELECT f.id,f.project_id project,t.name team,f.message,f.status,f.created_at created
    FROM feature_requests f JOIN projects p ON p.id=f.project_id JOIN teams t ON t.id=f.team_id
    JOIN project_teams pt ON pt.project_id=f.project_id AND pt.team_id=f.team_id
    WHERE ${published} ORDER BY f.rowid DESC`,
];

export async function featureData(db: Client | Transaction = database()) {
  const today = featureToday();
  const [projects, rows, requests] =
    "transaction" in db
      ? await db.batch(queries, "read")
      : await db.batch(queries);
  return {
    today,
    projects: rank(projectRows.parse(projects.rows), today),
    rows: placements.parse(rows.rows),
    requests: requestRows.parse(requests.rows),
  };
}
export type FeatureData = Awaited<ReturnType<typeof featureData>>;

export async function saveFeatures(admin: string, input: unknown) {
  const parsed = command.safeParse(input);
  check(parsed.success, "Check the dates and slot number.");
  const action = parsed.data;
  const tx = await database().transaction("write");
  try {
    const data = await featureData(tx);
    const id =
      "deny" in action
        ? action.deny
        : action.change.kind === "book"
          ? action.change.request
          : null;
    const statements = [];
    if (id) {
      const pending = data.requests.find(
        (r) => r.id === id && r.status === "pending",
      );
      check(
        pending &&
          ("deny" in action ||
            (action.change.kind === "book" &&
              pending.project === action.change.target.project)),
        "This request is no longer available for this project.",
      );
      statements.push({
        sql: "UPDATE feature_requests SET status=?,reviewed_at=unixepoch(),reviewed_by=? WHERE id=?",
        args: ["deny" in action ? "denied" : "accepted", admin, id],
      });
    }
    if ("change" in action) {
      // Recompute under the write lock. Never trust preview rows sent by the browser.
      const plan = preview(data, action.change);
      if (typeof plan === "string") check(false, plan);
      check(
        JSON.stringify(plan) === action.expected,
        "The schedule changed. Refresh and review the new placements.",
      );
      check(plan.add.length + plan.remove.length > 0, "No placements to save.");
      if (plan.remove.length)
        statements.push({
          sql: `DELETE FROM featured_projects WHERE (date,position) IN
          (SELECT json_extract(value,'$.date'), json_extract(value,'$.position') FROM json_each(?))`,
          args: [JSON.stringify(plan.remove)],
        });
      if (plan.add.length) {
        const rows = JSON.stringify(plan.add);
        // Hidden listings don't reserve capacity. Clear only the slots being reclaimed.
        statements.push({
          sql: `DELETE FROM featured_projects WHERE (date,position) IN
          (SELECT json_extract(value,'$.date'), json_extract(value,'$.position') FROM json_each(?))
          AND project_id IN (SELECT id FROM projects WHERE revoked OR source_order IS NULL)`,
          args: [rows],
        });
        statements.push({
          sql: `INSERT INTO featured_projects(date,position,project_id,source,request_id,created_by)
          SELECT json_extract(value,'$.date'),json_extract(value,'$.position'),json_extract(value,'$.project'),json_extract(value,'$.source'),json_extract(value,'$.request'),?
          FROM json_each(?)`,
          args: [admin, rows],
        });
      }
    }
    await tx.batch(statements);
    await tx.commit();
  } finally {
    tx.close();
  }
}
