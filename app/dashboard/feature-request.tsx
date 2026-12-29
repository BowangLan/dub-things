import { ProjectMark } from "@/components/projects/cards/project-mark";
import { Textarea } from "@/components/ui/controls/textarea";
import { placementStatus } from "./placement-status";
import type { DashboardData } from "@/lib/db/dashboard";
import { DashboardForm } from "./form";

export function FeatureRequest({
  project,
  data,
}: {
  project: DashboardData["listings"][number];
  data: DashboardData;
}) {
  const teams = data.groups.filter((t) =>
    data.listings.some((l) => l.id === project.id && l.team === t.id),
  );
  const requests = data.requests.filter((r) => r.project === project.id);
  const pending = requests.find((r) => r.status === "pending");
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 text-base font-semibold">
        <ProjectMark p={project} />
        {project.name}
      </div>
      <p className="leading-relaxed text-prose">
        {pending ? "Your team has applied for a spot" : "Apply for a spot"} in{" "}
        <strong>Featured Projects</strong> on the Dub Things homepage. Directory
        admins review each application and choose the dates. You’ll see their
        decision here.
      </p>
      {pending ? (
        <DashboardForm
          action="withdraw-feature"
          label="Withdraw Application"
          secondary
          fields={{
            project: project.id,
            team: pending.team,
            request: pending.id,
          }}
        >
          <p className="border-l-2 border-primary bg-accent p-4 font-medium text-accent-foreground">
            Pending Review · {teams.find((t) => t.id === pending.team)?.name}
          </p>
        </DashboardForm>
      ) : (
        <DashboardForm
          action="request-feature"
          label="Submit Application"
          fields={{ project: project.id }}
        >
          {teams.length === 1 ? (
            <>
              <input type="hidden" name="team" value={teams[0].id} />
              <p className="text-muted-foreground">
                Applying as{" "}
                <strong className="text-foreground">{teams[0].name}</strong>
              </p>
            </>
          ) : (
            <label className="block font-medium">
              Applying Team
              <select
                name="team"
                className="mt-2 block h-11 w-full border border-input bg-card px-3 font-normal"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Choose A Team
                </option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block font-medium">
            Note To Reviewers{" "}
            <span className="font-normal text-muted-foreground">
              (Optional)
            </span>
            <Textarea
              name="message"
              maxLength={1000}
              className="mt-2 min-h-28 bg-card text-base font-normal md:text-sm"
              placeholder="What’s new, or why would UW students find this useful right now?"
            />
          </label>
        </DashboardForm>
      )}
      {requests.some((r) => r !== pending) && (
        <section className="border-t pt-6">
          <h2>Past Applications</h2>
          <ul className="mt-2 divide-y">
            {requests
              .filter((r) => r !== pending)
              .map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap justify-between gap-2 py-3"
                >
                  <span>{teams.find((t) => t.id === r.team)?.name}</span>
                  <span className="text-muted-foreground">
                    {placementStatus(r)}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}
