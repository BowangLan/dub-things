import { Input } from "@/components/ui/controls/input";
import { Textarea } from "@/components/ui/controls/textarea";
import type { Project } from "@/lib/services/projects";
import { projectCampuses } from "@/lib/project-campuses";
import { projectCategories } from "@/lib/project-categories";
import { displayLabel } from "@/lib/utils";
import { DashboardForm } from "./form";

const field =
  "mt-2 h-10 w-full border border-input bg-card px-2.5 text-sm font-normal";
const area = "mt-2 min-h-24 bg-card font-normal text-sm md:text-sm";

export function EditProject({ project: p }: { project: Project }) {
  return (
    <DashboardForm
      action="save-project"
      fields={{ project: p.id }}
      label="Save Changes"
    >
      <label className="block font-medium">
        Project Name
        <Input
          name="name"
          required
          maxLength={150}
          className={field}
          defaultValue={p.name}
        />
      </label>
      <label className="block font-medium">
        Description
        <Textarea
          name="description"
          required
          maxLength={4000}
          className={area}
          defaultValue={p.description}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="min-w-0 font-medium">
          Category
          <select
            name="category"
            required
            className={field}
            defaultValue={p.category}
          >
            {projectCategories.map((c) => (
              <option value={c} key={c}>
                {displayLabel(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 font-medium">
          Campus
          <select name="campus" className={field} defaultValue={p.campus ?? ""}>
            <option value="">Unspecified</option>
            {projectCampuses.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block font-medium">
        Platform
        <Input
          name="format"
          required
          maxLength={100}
          className={field}
          defaultValue={p.format}
        />
      </label>
      <label className="block font-medium">
        Project URL
        <Input
          name="url"
          type="url"
          placeholder="https://"
          className={field}
          defaultValue={p.url ?? ""}
        />
      </label>
      <label className="block font-medium">
        GitHub Repositories
        <Textarea
          name="repos"
          className={area}
          defaultValue={p.repos.map((r) => r.url).join("\n")}
          placeholder="One https://github.com/owner/repository URL per line"
        />
      </label>
      <label className="block font-medium">
        Credits
        <Textarea
          name="credits"
          maxLength={2000}
          className={area}
          defaultValue={p.credits}
        />
      </label>
      <p className="text-muted-foreground">
        Changes go live immediately. Directory admins manage linked builder
        profiles and listing visibility.
      </p>
    </DashboardForm>
  );
}
