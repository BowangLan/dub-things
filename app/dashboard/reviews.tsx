import { Link } from "@/components/shared/navigation/link";
import type { DashboardData } from "@/lib/db/dashboard";
import { DashboardForm } from "./form";

export function Reviews({ data }: { data: DashboardData }) {
  const reviews = [
    ...data.submissions.map((s) => ({ ...s, project: null })),
    ...data.claims,
  ].sort((a, b) => Number(a.declined) - Number(b.declined));
  if (!reviews.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-xl">Submissions And Claims</h2>
      <ul className="divide-y border-y">
        {reviews.map((r) => {
          const group = data.groups.find((t) => t.id === r.team);
          const claim = r.project !== null;
          return (
            <li
              key={(claim ? "claim" : "submission") + r.id}
              className="flex flex-wrap items-center gap-3 py-4"
            >
              <div className="mr-auto">
                <strong className="font-semibold">{r.name}</strong>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {claim ? "Project Claim" : "New Project"} ·{" "}
                  {group?.name ?? "Solo"} ·{" "}
                  {r.declined ? "Declined" : "Pending Review"}
                </p>
              </div>
              {claim ? (
                group?.owner && (
                  <>
                    {r.declined && (
                      <Link
                        className="font-medium text-primary underline-offset-4 hover:underline"
                        href={
                          "/dashboard?claim=" + encodeURIComponent(r.project)
                        }
                      >
                        Try Again
                      </Link>
                    )}
                    <DashboardForm
                      action="withdraw"
                      secondary
                      fields={{ team: group.id, request: r.id }}
                      label={r.declined ? "Dismiss" : "Withdraw"}
                    />
                  </>
                )
              ) : (
                <DashboardForm
                  action="withdraw-submission"
                  label={r.declined ? "Dismiss" : "Withdraw"}
                  secondary
                  fields={{ request: r.id }}
                  confirm={
                    r.declined
                      ? undefined
                      : "Withdraw this submission? Your project details will be deleted."
                  }
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
