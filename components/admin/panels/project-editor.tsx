import { PlatformField } from "@/components/projects/platform-field";
import { Link } from "@/components/shared/navigation/link";
import { ArrowLeft, ArrowUpRight, ChevronDown, Users } from "lucide-react";
import { AdminForm } from "@/components/admin/forms/admin-form";
import { Field } from "@/components/admin/forms/field";
import { RevokeCode } from "@/components/admin/forms/revoke-code";
import type { AdminData } from "@/components/admin/panels/shared";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { Button } from "@/components/ui/controls/button";
import { projectCampuses } from "@/lib/project-campuses";
import { projectCategories } from "@/lib/project-categories";
import { displayLabel } from "@/lib/utils";

const grid = "grid gap-4 sm:grid-cols-2";
const select =
  "mt-1.5 block h-10 w-full border border-input bg-card px-2 font-normal focus-visible:border-ring";
const section = "space-y-4 p-5 sm:p-6";
const summary =
  "flex cursor-pointer items-center justify-between gap-3 text-lg font-semibold tracking-tight [&::-webkit-details-marker]:hidden";

export function ProjectEditor({
  data,
  saved,
}: {
  data: AdminData;
  saved: boolean;
}) {
  const { project: p, builders, repos, teams, assigned, resources } = data;
  return (
    <main className="page-width max-w-6xl space-y-6 py-6 text-sm sm:py-9 [&_input:not([type=checkbox])]:h-10 [&_input]:text-sm [&_textarea]:text-sm [&_label]:scroll-mb-24">
      <div className="flex items-center justify-between gap-2">
        <Link
          className="inline-flex items-center gap-2 font-medium text-muted-foreground hover:text-primary"
          href="/admin"
        >
          <ArrowLeft size={16} />
          All Projects
        </Link>
        {p && !p.revoked && (
          <Button variant="outline" asChild size="lg">
            <Link href={"/projects/" + encodeURIComponent(p.id)}>
              View Public Page <ArrowUpRight />
            </Link>
          </Button>
        )}
      </div>
      <div className="flex items-center gap-4">
        {p && <ProjectMark p={p} large />}
        <div className="min-w-0">
          <h1 className="text-3xl sm:text-4xl">{p?.name ?? "New Project"}</h1>
          {p && (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground sm:text-sm">
              <span className={p.revoked ? "text-destructive" : "text-success"}>
                <span className="mr-1.5 inline-block size-2 rounded-full bg-current" />
                {p.revoked ? "Hidden" : "Published"}
              </span>
              <span>{assigned.length ? "Claimed" : "Unclaimed"}</span>
              <span className="break-all">Project ID · {p.id}</span>
            </div>
          )}
        </div>
      </div>
      {saved && (
        <p role="status" className="bg-success/10 p-3 text-success">
          Changes saved.
        </p>
      )}
      <AdminForm
        action={p ? "save" : "create"}
        id={p?.id}
        label={p ? "Save Changes" : "Create Project"}
        sticky
      >
        <div className="group/access grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr] lg:gap-6">
          {p && !p.revoked && !assigned.length && (
            <RevokeCode id={p.id} project={p.name} hasCode={!!p.has_code} />
          )}
          <div className="min-w-0 divide-y border bg-card lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <section className={section}>
              <h2>Project Details</h2>
              {!p && (
                <Field
                  name="id"
                  label="Project ID"
                  hint="Used in the project URL. Use letters, numbers, hyphens or underscores."
                  required
                />
              )}
              <div className={grid}>
                <Field name="name" label="Name" value={p?.name} required />
                <Field
                  name="url"
                  label="Project URL"
                  type="url"
                  value={p?.url}
                />
                <label className="min-w-0 font-medium">
                  Category
                  <select
                    className={select}
                    name="category"
                    defaultValue={p?.category ?? ""}
                    required
                  >
                    <option value="" disabled>
                      Choose A Category
                    </option>
                    {projectCategories.map((category) => (
                      <option key={category} value={category}>
                        {displayLabel(category)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="min-w-0 font-medium">
                  Campus
                  <select
                    name="campus"
                    defaultValue={p?.campus ?? ""}
                    className={select}
                  >
                    <option value="">Unspecified</option>
                    {projectCampuses.map((campus) => (
                      <option key={campus}>{campus}</option>
                    ))}
                  </select>
                </label>
                <Field
                  name="source_order"
                  label="Featured Order (Starts At 0)"
                  value={p?.source_order}
                  type="number"
                  min={0}
                />
              </div>
              <PlatformField selected={p?.platforms} />
              <Field
                name="description"
                label="Description"
                multi
                required
                value={p?.description}
              />
            </section>
            <section className={section}>
              <h2>Builders And Credits</h2>
              <Field name="credits" label="Public Credits" value={p?.credits} />
              <Field
                name="builders"
                label="Builders"
                hint="Enter one ID | name per line. Name changes apply to all projects with that builder ID."
                multi
                value={builders.map((b) => b.id + " | " + b.name).join("\n")}
              />
            </section>
            <details className={section}>
              <summary className={summary}>
                Links And Repositories
                <ChevronDown size={18} className="in-open:rotate-180" />
              </summary>
              <Field
                name="repos"
                multi
                label="GitHub Repositories"
                hint="Enter one GitHub URL | license | stars | forks | creation date per line. Edits apply to all projects using the repository."
                value={repos
                  .map((r) =>
                    [r.url, r.license, r.stars, r.forks, r.created].join(" | "),
                  )
                  .join("\n")}
              />
              <p className="text-muted-foreground">
                Enter one HTTPS URL per line for each link type.
              </p>
              {(["profile", "source", "unavailable"] as const).map((kind) => (
                <Field
                  key={kind}
                  name={kind}
                  label={displayLabel(kind) + " Links"}
                  multi
                  value={resources
                    .filter((r) => r.kind === kind)
                    .map((r) => r.url)
                    .join("\n")}
                />
              ))}
            </details>
            <details className={section}>
              <summary className={summary}>
                Project Notes
                <ChevronDown size={18} className="in-open:rotate-180" />
              </summary>
              <div className={grid}>
                {(
                  [
                    "date_shown",
                    "date_basis",
                    "scope",
                    "evidence_group",
                    "evidence_type",
                    "confidence",
                  ] as const
                ).map((key) => (
                  <Field
                    key={key}
                    name={key}
                    label={displayLabel(key.replaceAll("_", " "))}
                    value={p?.[key] ?? (key === "scope" ? "Main" : "")}
                  />
                ))}
                <Field
                  name="score"
                  label="Score (0–10)"
                  value={p?.score}
                  type="number"
                  min={0}
                  max={10}
                />
              </div>
              <Field
                name="traction"
                label="Traction"
                multi
                value={p?.traction}
              />
            </details>
          </div>
          <section className="min-w-0 space-y-3 border bg-card p-5">
            <h2 className="flex items-center gap-2">
              <Users size={18} className="text-primary" />
              Team Access
            </h2>
            {teams.length ? (
              <>
                <p className="leading-relaxed text-muted-foreground">
                  Saving a team assignment claims the project and clears its
                  revoke code.
                </p>
                <div className="max-h-64 divide-y overflow-y-auto border-y">
                  {teams.map((team) => (
                    <label
                      key={team.id}
                      className="flex cursor-pointer items-center gap-3 px-2 py-3 hover:bg-muted has-checked:bg-accent"
                    >
                      <input
                        type="checkbox"
                        name="team"
                        className="size-4 shrink-0 accent-primary"
                        value={team.id}
                        defaultChecked={assigned.includes(team.id)}
                      />
                      <span className="min-w-0 wrap-anywhere font-medium">
                        {team.name}
                        <span className="block text-xs font-normal text-muted-foreground">
                          {team.id}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">
                Create a team to assign this project.
              </p>
            )}
            <Link
              href="/admin?tab=teams"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Manage Teams And Users <ArrowUpRight size={16} />
            </Link>
          </section>
        </div>
      </AdminForm>
      {p && (
        <section className="space-y-5 border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2>Visibility</h2>
              <p className="mt-1 text-muted-foreground">
                {p.revoked
                  ? "Restore this project to publish it again."
                  : "Taking down the listing hides it from the directory and clears its revoke code."}
              </p>
            </div>
            <AdminForm
              action={p.revoked ? "restore" : "hide"}
              id={p.id}
              label={p.revoked ? "Restore Project" : "Take Down Project"}
              danger={
                p.revoked
                  ? false
                  : "Take down this project and clear its revoke code?"
              }
            />
          </div>
          <details className="space-y-4 border-t pt-4">
            <summary className="cursor-pointer font-medium text-destructive">
              Permanently Delete
            </summary>
            <AdminForm action="delete" id={p.id} label="Delete Project" danger>
              <Field
                name="confirm"
                label="Confirm Project ID"
                hint={"Type " + p.id + " to confirm deletion."}
                required
              />
            </AdminForm>
          </details>
        </section>
      )}
    </main>
  );
}
