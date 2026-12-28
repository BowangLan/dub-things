import { Input } from "@/components/ui/controls/input";
import { Textarea } from "@/components/ui/controls/textarea";
import type { DashboardData } from "@/lib/db/dashboard";
import type { Project } from "@/lib/services/projects";
import { projectCampuses } from "@/lib/project-campuses";
import { projectCategories } from "@/lib/project-categories";
import { displayLabel } from "@/lib/utils";
import { DashboardForm } from "./form";

const field =
  "mt-2 h-10 w-full border border-input bg-card px-2.5 text-sm font-normal";
const area = "mt-2 min-h-24 bg-card font-normal text-sm md:text-sm";

export function EditProject({
  project: p,
  groups,
}:
  | { project: Project; groups?: never }
  | { project?: never; groups: DashboardData["groups"] }) {
  const required = !p && (
    <span className="text-xs font-normal text-muted-foreground">
      (Required)
    </span>
  );
  const optional = !p && (
    <span className="text-xs font-normal text-muted-foreground">
      (Optional)
    </span>
  );

  return (
    <DashboardForm
      action={p ? "save-project" : "submit-project"}
      fields={p ? { project: p.id } : undefined}
      label={p ? "Save Changes" : "Submit Project"}
    >
      {!p && (
        <p className="text-muted-foreground">
          Submit a UW student project for directory review. Include only public
          links and credits you have permission to share.
        </p>
      )}
      <label className="block font-medium">
        Project Name {required}
        <Input
          name="name"
          required
          maxLength={150}
          className={field}
          defaultValue={p?.name}
        />
      </label>
      <label className="block font-medium">
        Description {required}
        <Textarea
          name="description"
          required
          maxLength={4000}
          className={area}
          defaultValue={p?.description}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="min-w-0 font-medium">
          Category {required}
          <select
            name="category"
            required
            className={field}
            defaultValue={p?.category ?? ""}
          >
            {!p && (
              <option value="" disabled>
                Choose A Category
              </option>
            )}
            {projectCategories.map((c) => (
              <option value={c} key={c}>
                {displayLabel(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 font-medium">
          Campus {optional}
          <select
            name="campus"
            className={field}
            defaultValue={p?.campus ?? ""}
          >
            <option value="">Unspecified</option>
            {projectCampuses.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block font-medium">
        Platform {required}
        <Input
          name="format"
          placeholder="Web, iOS, Android…"
          required
          maxLength={100}
          className={field}
          defaultValue={p?.format}
        />
      </label>
      <fieldset className="min-w-0 space-y-4">
        {!p && (
          <>
            <legend className="font-medium">
              Project Links (At Least One Required)
            </legend>
            <p className="text-muted-foreground">
              Add a project or demo URL, a public GitHub repository, or both.
            </p>
          </>
        )}
        <label className="block font-medium">
          Project URL
          <Input
            name="url"
            type="url"
            placeholder="https://"
            className={field}
            defaultValue={p?.url ?? ""}
          />
        </label>
        <label className="block font-medium">
          GitHub Repositories
          <Textarea
            name="repos"
            className={area}
            defaultValue={p?.repos.map((r) => r.url).join("\n")}
            placeholder="One https://github.com/owner/repository URL per line"
          />
        </label>
      </fieldset>
      <label className="block font-medium">
        Credits {optional}
        <Textarea
          name="credits"
          maxLength={2000}
          className={area}
          defaultValue={p?.credits}
        />
      </label>
      {p ? (
        <p className="text-muted-foreground">
          Changes go live immediately. Directory admins manage linked builder
          profiles and listing visibility.
        </p>
      ) : (
        <section className="space-y-4 border-t pt-5">
          <h2>For Directory Review</h2>
          {groups.length > 0 && (
            <label className="block font-medium">
              Submitting For {optional}
              <select name="team" className={field}>
                <option value="">Just Me</option>
                {groups.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="text-muted-foreground">
            After approval, your selected team can edit the listing. Solo
            submissions get a new team named after the project.
          </p>
          <label className="block font-medium">
            UW Connection {required}
            <Textarea
              className={area}
              name="uw_connection"
              required
              maxLength={2000}
              placeholder="How is this project connected to UW?"
            />
          </label>
          <p className="text-muted-foreground">
            Only reviewers see this note and your verified email address.
          </p>
        </section>
      )}
    </DashboardForm>
  );
}
