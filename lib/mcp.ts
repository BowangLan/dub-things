import { decodePlatforms, platformSelection } from "./db/platforms";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { database } from "./db/client";
import { z } from "zod";
import { projectCampuses } from "./project-campuses";
import { projectCategories } from "./project-categories";
import { socialProfiles } from "./profile-urls";
import { Invalid, manage, profileFields } from "./db/admin";

const id = z.string().regex(/^[a-zA-Z0-9_-]+$/);
const text = z.string().trim();
const required = text.min(1);
const cell = required.regex(/^[^|\r\n]+$/);
const count = z.int().nonnegative();
const fields = z
  .strictObject({
    name: required,
    category: z.enum(projectCategories),
    description: required,
    campus: z.enum(projectCampuses).nullable(),
    platforms: platformSelection,
    credits: text,
    url: text.nullable(),
    date_shown: text,
    date_basis: text,
    scope: text,
    evidence_group: text,
    evidence_type: text,
    traction: text,
    confidence: text,
    score: count.max(10),
    source_order: count,
    people: z
      .array(
        z.strictObject({
          id: cell,
          name: cell,
          linkedin_url: required
            .refine(
              socialProfiles.linkedin_url.valid,
              socialProfiles.linkedin_url.message,
            )
            .nullish()
            .describe(socialProfiles.linkedin_url.message),
          github_profile_url: required
            .refine(
              socialProfiles.github_profile_url.valid,
              socialProfiles.github_profile_url.message,
            )
            .nullish()
            .describe(
              socialProfiles.github_profile_url.message +
                " Changing the handle detaches the linked account until the next GitHub sync.",
            ),
          website_url: required
            .nullish()
            .describe("Personal website or portfolio URL"),
        }),
      )
      .describe(
        "Verified builder profiles. Omit a URL to keep it, or send null to clear it. GitHub sync can fill empty website and LinkedIn fields. Each person is shared across listings.",
      ),
    repositories: z.array(
      z.strictObject({
        url: cell,
        license: cell.nullish(),
        stars: count.nullish(),
        forks: count.nullish(),
        created: cell.nullish(),
      }),
    ),
    links: z.array(
      z.strictObject({
        kind: z
          .enum(["profile", "source", "unavailable"])
          .describe(
            "Use profile for organizations or unattributed profiles. Put verified personal URLs on people.",
          ),
        url: cell,
      }),
    ),
  })
  .partial();

const eligible = `source_order IS NOT NULL AND NOT EXISTS
  (SELECT 1 FROM project_teams WHERE project_id=projects.id)`;

async function read(id?: string, search = "", limit = 50, offset = 0) {
  const db = database();
  if (!id) {
    const result = await db.execute({
      sql: `SELECT id,name,category,campus,revoked FROM projects WHERE ${eligible}
      AND (instr(lower(name),lower(?)) OR instr(lower(id),lower(?)) OR EXISTS
        (SELECT 1 FROM project_people pp JOIN people p ON pp.person_id=p.id
         WHERE pp.project_id=projects.id AND instr(lower(p.name),lower(?))))
      ORDER BY source_order,id LIMIT ? OFFSET ?`,
      args: [search, search, search, limit, offset],
    });
    return result.rows;
  }
  const [projects, people, repositories, links] = await db.batch(
    [
      `SELECT id,name,category,campus,platforms,description,credits,url,date_shown,date_basis,
      scope,evidence_group,evidence_type,traction,confidence,score,source_order,revoked
      FROM projects WHERE ${eligible} AND id=?`,
      "SELECT p.id,p.name,p.linkedin_url,p.github_profile_url,p.website_url FROM people p JOIN project_people pp ON p.id=pp.person_id WHERE pp.project_id=? ORDER BY pp.rowid",
      "SELECT r.url,r.license,r.stars,r.forks,r.created FROM repositories r JOIN project_repositories pr ON r.id=pr.repository_id WHERE pr.project_id=? ORDER BY pr.rowid",
      "SELECT kind,url FROM links WHERE project_id=? ORDER BY rowid",
    ].map((sql) => ({ sql, args: [id] })),
    "read",
  );
  const project = projects.rows[0];
  if (!project) throw new Invalid("Unclaimed project not found.");
  return {
    ...decodePlatforms(project),
    people: people.rows,
    repositories: repositories.rows,
    links: links.rows,
  };
}

async function result(run: () => unknown) {
  try {
    return {
      content: [{ type: "text" as const, text: JSON.stringify(await run()) }],
    };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: "text" as const,
          text:
            error instanceof Invalid
              ? error.message
              : "Directory operation failed. Check for duplicate IDs or links.",
        },
      ],
    };
  }
}

export function directoryServer() {
  const server = new McpServer({ name: "Dub Things", version: "1.0.0" });
  server.registerTool(
    "list_projects",
    {
      description:
        "List unclaimed projects including hidden listings (revoked=1). Search by name, ID or person.",
      annotations: { readOnlyHint: true },
      inputSchema: z.strictObject({
        search: text.optional(),
        limit: count.min(1).max(100).optional(),
        offset: count.optional(),
      }),
    },
    ({ search, limit, offset }) =>
      result(() => read(undefined, search, limit, offset)),
  );
  server.registerTool(
    "get_project",
    {
      description:
        "Read an unclaimed project with its people, GitHub repositories and links.",
      annotations: { readOnlyHint: true },
      inputSchema: z.strictObject({ id }),
    },
    ({ id }) => result(() => read(id)),
  );

  function write(
    action: string,
    projectId: string,
    patch: z.infer<typeof fields> = {},
    confirm?: string,
  ) {
    return result(async () => {
      const form = new FormData();
      form.set("action", action);
      form.set("id", projectId);
      if (confirm) form.set("confirm", confirm);
      const { people, repositories, links, platforms, ...values } = patch;
      for (const platform of platforms ?? [])
        form.append("platforms", platform);
      for (const [key, value] of Object.entries(values))
        form.set(key, String(value ?? ""));
      if (people) {
        form.set("people", "1");
        for (const [i, person] of people.entries()) {
          form.append("builder_id", person.id);
          form.append("builder_name", person.name);
          for (const field of profileFields)
            if (person[field] !== undefined)
              form.set(`${field}.${i}`, person[field] ?? "");
        }
      }
      if (repositories)
        form.set(
          "repos",
          repositories
            .map((r) =>
              [r.url, r.license, r.stars, r.forks, r.created].join("|"),
            )
            .join("\n"),
        );
      if (links) {
        form.set("links", "1");
        for (const kind of ["profile", "source", "unavailable"])
          form.set(
            kind,
            links
              .filter((l) => l.kind === kind)
              .map((l) => l.url)
              .join("\n"),
          );
      }
      await manage(form, "unclaimed");
      return { id: projectId, action };
    });
  }
  server.registerTool(
    "create_project",
    {
      description:
        "Create an unclaimed listing. Use HTTPS URLs and https://github.com/owner/repo for repositories. Person IDs and repository URLs are shared across projects.",
      inputSchema: z.strictObject({
        id,
        project: fields.required({
          name: true,
          category: true,
          platforms: true,
          description: true,
        }),
      }),
    },
    ({ id, project }) => write("create", id, project),
  );
  server.registerTool(
    "update_project",
    {
      description:
        "Patch an unclaimed listing. Omitted fields stay unchanged. Each supplied array replaces that collection. At least one platform is required. People and repository edits affect all linked listings and are blocked if shared with a claimed project. Credits are separate text. Use HTTPS URLs.",
      inputSchema: z.strictObject({
        id,
        changes: fields.refine(
          (v) => Object.keys(v).length > 0,
          "Supply at least one change.",
        ),
      }),
    },
    ({ id, changes }) => write("save", id, changes),
  );
  server.registerTool(
    "set_project_visibility",
    {
      description:
        "Hide or restore an unclaimed listing. Clears its takedown code.",
      inputSchema: z.strictObject({ id, visible: z.boolean() }),
    },
    ({ id, visible }) => write(visible ? "restore" : "hide", id),
  );
  server.registerTool(
    "delete_project",
    {
      description:
        "Permanently delete an unclaimed project and its associations. Repeat its ID in confirm.",
      annotations: { destructiveHint: true },
      inputSchema: z.strictObject({ id, confirm: id }),
    },
    ({ id, confirm }) => write("delete", id, {}, confirm),
  );
  return server;
}
