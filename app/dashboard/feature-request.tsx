import { addDays } from "@/lib/feature-dates";
import type { DashboardData } from "@/lib/db/dashboard";
import { DashboardForm } from "./form";

function dates(json: string) {
  const days: string[] = JSON.parse(json);
  const ranges: { start: string; end: string }[] = [];
  for (const day of days.sort()) {
    const last = ranges.at(-1);
    if (last && addDays(last.end, 1) === day) last.end = day;
    else ranges.push({ start: day, end: day });
  }
  return ranges
    .map(({ start, end }) => (start === end ? start : start + " – " + end))
    .join(", ");
}

export function FeatureRequest({
  project,
  data,
}: {
  project: string;
  data: DashboardData;
}) {
  const teams = data.groups.filter((t) =>
    data.listings.some((l) => l.id === project && l.team === t.id),
  );
  const requests = data.requests.filter((r) => r.project === project);
  const pending = requests.find((r) => r.status === "pending");
  return (
    <div className="px-4 pb-4 text-xs">
      {requests.map((r) => (
        <p key={r.id} className="mb-2 text-muted-foreground">
          {teams.find((t) => t.id === r.team)?.name} · Feature Request ·{" "}
          {r.status === "accepted"
            ? "Accepted · " + (dates(r.dates) || "Unscheduled")
            : r.status[0].toUpperCase() + r.status.slice(1)}
        </p>
      ))}
      {pending ? (
        <DashboardForm
          action="withdraw-feature"
          label="Withdraw Request"
          secondary
          fields={{ project, team: pending.team, request: pending.id }}
        />
      ) : (
        <details key={requests.length}>
          <summary className="cursor-pointer font-medium text-primary">
            Request A Feature
          </summary>
          <div className="mt-3">
            <DashboardForm
              action="request-feature"
              label="Submit Request"
              fields={{ project }}
            >
              <label className="block">
                Requesting Team
                <select
                  name="team"
                  className="mt-1 block w-full border bg-background p-2"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                Pitch (Optional)
                <textarea
                  name="message"
                  maxLength={1000}
                  rows={3}
                  className="mt-1 block w-full border bg-background p-2 text-sm"
                  placeholder="What’s new or worth highlighting on the homepage?"
                />
              </label>
            </DashboardForm>
          </div>
        </details>
      )}
    </div>
  );
}
