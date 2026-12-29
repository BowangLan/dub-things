import { PlatformField } from "@/components/projects/platform-field";
import { Link } from "@/components/shared/navigation/link";
import { Button } from "@/components/ui/controls/button";
import { Input } from "@/components/ui/controls/input";
import { Textarea } from "@/components/ui/controls/textarea";
import type { DashboardData } from "@/lib/db/dashboard";
import type { Project } from "@/lib/services/projects";
import { projectCampuses } from "@/lib/project-campuses";
import { projectCategories } from "@/lib/project-categories";
import { displayLabel } from "@/lib/utils";
import { DashboardForm } from "./form";

const field =
  "mt-2 h-11 w-full border border-input bg-card px-3 text-base font-normal md:text-sm";
const area = "mt-2 min-h-24 bg-card font-normal text-base md:text-sm";

export function EditProject({
  project: p,
  groups,
}:
  | { project: Project; groups?: never }
  | { project?: never; groups: DashboardData["groups"] }) {
  if (!p && groups.length === 0)
    return (
      <div className="space-y-4">
        <p>
          Create a team to submit your project. If you’re working solo, you can
          use your own name and invite teammates later.
        </p>
        <Button asChild size="lg" className="min-h-10 sm:min-h-9">
          <Link href="/dashboard?new=1&from=submit">Create Team</Link>
        </Button>
      </div>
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
        <>
          <label className="block font-medium">
            Team
            <select
              name="team"
              className={field}
              required
              defaultValue={groups.length === 1 ? groups[0].id : ""}
            >
              {groups.length > 1 && (
                <option value="" disabled>
                  Choose A Team
                </option>
              )}
              {groups.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <p className="text-muted-foreground">
            Everyone on this team can edit the listing after approval. Include
            only public links and credits you have permission to share.
          </p>
        </>
      )}
      <section className="space-y-4">
        <h2>Public Listing</h2>
        <label className="block font-medium">
          Project Name
          <Input
            name="name"
            required
            maxLength={150}
            className={field}
            defaultValue={p?.name}
          />
        </label>
        <label className="block font-medium">
          Description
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
            Category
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
        <PlatformField selected={p?.platforms} />
      </section>
      <section className="space-y-4 border-t pt-5">
        <h2>Links And Credits</h2>
        {!p && (
          <p className="text-muted-foreground">
            Add a project or demo URL, a public GitHub repository, or both.
          </p>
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
        <label className="block font-medium">
          Credits {optional}
          <Textarea
            name="credits"
            maxLength={2000}
            className={area}
            defaultValue={p?.credits}
          />
        </label>
      </section>
      {p ? (
        <p className="text-muted-foreground">
          Changes go live immediately. Directory admins manage linked builder
          profiles and listing visibility.
        </p>
      ) : (
        <section className="space-y-4 border-t pt-5">
          <h2>Private Review Note</h2>
          <label className="block font-medium">
            UW Connection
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
