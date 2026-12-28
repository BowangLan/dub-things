import { AdminForm } from "@/components/admin/forms/admin-form";
import { Field } from "@/components/admin/forms/field";
import { panel, type AdminData } from "@/components/admin/panels/shared";
import { projectCampuses } from "@/lib/project-campuses";
import { projectCategories } from "@/lib/project-categories";
import { displayLabel } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const grid = "grid gap-4 sm:grid-cols-2";

export function ProjectEditor({ data }: { data: AdminData }) {
  const { project: p, builders, repos, teams, assigned, resources } = data;
  return (
    <>
      <Link className="inline-flex gap-2 text-primary" href="/admin">
        <ArrowLeft size={17} />
        All Projects
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2>{p?.name ?? "New Project"}</h2>
        {p && !p.revoked && (
          <Link className="text-primary" href={"/projects/" + p.id}>
            View Public Page ↗
          </Link>
        )}
      </div>
      <AdminForm
        action={p ? "save" : "create"}
        id={p?.id}
        label={p ? "Save Changes" : "Create Project"}
      >
        <section className={panel}>
          <h2>Listing</h2>
          {p ? (
            <p className="text-muted-foreground">Project ID · {p.id}</p>
          ) : (
            <Field name="id" label="Project ID (URL slug)" required />
          )}
          <div className={grid}>
            <Field name="name" label="Name" value={p?.name} required />
            <Field
              name="category"
              label="Category"
              value={p?.category}
              required
            />
            <datalist id="categories">
              {projectCategories.map((c) => (
                <option key={c} value={c}>
                  {displayLabel(c)}
                </option>
              ))}
            </datalist>
            <label className="block min-w-0 font-medium">
              Campus
              <select
                name="campus"
                defaultValue={p?.campus ?? ""}
                className="mt-1.5 block h-8 w-full border border-input bg-background px-2 text-xs font-normal focus-visible:border-ring"
              >
                <option value="">Unspecified</option>
                {projectCampuses.map((campus) => (
                  <option key={campus}>{campus}</option>
                ))}
              </select>
            </label>
            <Field name="format" label="Format" value={p?.format} />
            <Field name="url" label="Project URL" type="url" value={p?.url} />
            <Field
              name="source_order"
              label="Featured order (starts at 0)"
              value={p?.source_order}
              type="number"
            />
          </div>
          <Field
            name="description"
            label="Description"
            multi
            required
            value={p?.description}
          />
          <Field name="credits" label="Public credits" value={p?.credits} />
          <Field
            name="builders"
            label="Builders · one ID | name per line"
            multi
            value={builders.map((b) => b.id + " | " + b.name).join("\n")}
          />
          <p className="text-muted-foreground">
            Builder names and repository details are shared across projects with
            the same IDs.
          </p>
        </section>
        <section className={panel}>
          <h2>Teams And Takedowns</h2>
          <Link href="/admin?tab=teams" className="text-primary">
            Manage Teams And Users ↗
          </Link>
          <div className={grid}>
            {teams.map((t) => (
              <label key={t.id}>
                <input
                  type="checkbox"
                  name="team"
                  value={t.id}
                  defaultChecked={assigned.includes(t.id)}
                />{" "}
                {t.name} ({t.id})
              </label>
            ))}
          </div>
          <p>Linking a team claims the project and clears its revoke code.</p>
          {!p?.revoked && (
            <Field
              name="code"
              type="password"
              label={
                p?.has_code
                  ? "Replace Revoke Code (leave blank to keep)"
                  : "Set Revoke Code For An Unclaimed Project"
              }
            />
          )}
          {!!p?.has_code && (
            <label>
              <input type="checkbox" name="clear" /> Clear Current Code
            </label>
          )}
        </section>
        <section className={panel}>
          <h2>Links And Repositories</h2>
          <Field
            name="repos"
            multi
            label="One GitHub URL | license | stars | forks | creation date per line"
            value={repos
              .map((r) =>
                [r.url, r.license, r.stars, r.forks, r.created].join(" | "),
              )
              .join("\n")}
          />
          {(["profile", "source", "unavailable"] as const).map((kind) => (
            <Field
              key={kind}
              name={kind}
              label={kind + " links · one HTTPS URL per line"}
              multi
              value={resources
                .filter((r) => r.kind === kind)
                .map((r) => r.url)
                .join("\n")}
            />
          ))}
        </section>
        <section className={panel}>
          <h2>Project Notes</h2>
          <div className={grid}>
            {(
              [
                "date_shown",
                "date_basis",
                "scope",
                "evidence_group",
                "evidence_type",
                "confidence",
                "score",
              ] as const
            ).map((key) => (
              <Field
                key={key}
                name={key}
                label={key[0].toUpperCase() + key.slice(1).replaceAll("_", " ")}
                value={p?.[key] ?? (key === "scope" ? "Main" : "")}
              />
            ))}
          </div>
          <Field name="traction" label="Traction" multi value={p?.traction} />
        </section>
      </AdminForm>
      {p && (
        <section className={panel}>
          <h2>Visibility</h2>
          <p>
            {p.revoked
              ? "Hidden from the directory."
              : "Published. Taking down the listing clears its revoke code."}
          </p>
          <AdminForm
            action={p.revoked ? "restore" : "hide"}
            id={p.id}
            label={p.revoked ? "Restore Project" : "Take Down Project"}
          />
          <details>
            <summary className="cursor-pointer text-destructive">
              Permanently Delete
            </summary>
            <AdminForm action="delete" id={p.id} label="Delete Project" danger>
              <Field
                name="confirm"
                label={"Type " + p.id + " to confirm"}
                required
              />
            </AdminForm>
          </details>
        </section>
      )}
    </>
  );
}
