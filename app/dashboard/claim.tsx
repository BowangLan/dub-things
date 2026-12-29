import { Link } from "@/components/shared/navigation/link";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { Textarea } from "@/components/ui/controls/textarea";
import type { DashboardData } from "@/lib/db/dashboard";
import type { Project } from "@/lib/services/projects";
import { DashboardForm } from "./form";
import { NewTeam } from "./new-team";

const field =
  "mt-2 h-11 w-full border border-input bg-card px-3 text-base font-normal md:text-sm";
const area = "mt-2 min-h-24 bg-card font-normal text-base md:text-sm";

export function Claim({
  project,
  data,
}: {
  project: Project;
  data: DashboardData;
}) {
  const owners = data.groups.filter((t) => t.owner);
  const available = owners.filter(
    (t) =>
      !data.claims.some(
        (c) => c.team === t.id && c.project === project.id && !c.declined,
      ),
  );
  return (
    <div className="space-y-6">
      <Link
        href={"/projects/" + encodeURIComponent(project.id)}
        className="flex items-center gap-3 font-semibold text-lg hover:text-primary"
      >
        <ProjectMark p={project} />
        {project.name}
      </Link>
      {project.claimed ? (
        <p>This project has already been claimed.</p>
      ) : (
        <>
          <p>
            Directory admins review each claim. Once approved, every member of
            your team can edit this listing.
          </p>
          {available.length > 0 ? (
            <DashboardForm
              action="claim"
              fields={{ project: project.id }}
              label="Submit Claim"
            >
              <label className="block font-medium">
                Team
                <select name="team" className={field} required>
                  {available.map((t) => (
                    <option value={t.id} key={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block font-medium">
                Proof Of Ownership
                <Textarea
                  name="evidence"
                  className={area}
                  maxLength={2000}
                  required
                  placeholder="Share a repository, project site or other evidence that connects you to the project."
                />
              </label>
              <p className="text-sm text-muted-foreground">
                Admins will see your verified email and this message. Leave out
                passwords, revoke codes and other secrets.
              </p>
            </DashboardForm>
          ) : owners.length > 0 ? (
            <p>
              Your claim is pending review. You can track it in My Dashboard.
            </p>
          ) : (
            <>
              <h2>Create A Team To Claim This Project</h2>
              <NewTeam claim={project.id} />
            </>
          )}
        </>
      )}
    </div>
  );
}
