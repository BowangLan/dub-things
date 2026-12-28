import { FeatureRequest } from "./feature-request";
import { Link } from "@/components/shared/navigation/link";
import { ChevronRight, Plus, Users } from "lucide-react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { Button } from "@/components/ui/controls/button";
import type { DashboardData } from "@/lib/db/dashboard";
import { submitProjectUrl } from "@/lib/site";
import { DashboardForm } from "./form";

const row = "flex items-center gap-3 px-4 py-4";
const list = "mt-3 border bg-card divide-y";
const link = "font-medium text-primary hover:underline";

export function Overview({ data }: { data: DashboardData }) {
  const { groups, listings, invitations, claims } = data;
  const projects = [...new Map(listings.map((p) => [p.id, p])).values()];
  return (
    <div className="grid gap-9 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:gap-12">
      <div className="min-w-0 space-y-9">
        {invitations.length > 0 && (
          <section>
            <h2>Team Invitations</h2>
            <ul className={list}>
              {invitations.map((i) => (
                <li key={i.team} className={row + " flex-wrap"}>
                  <p className="mr-auto">
                    {i.inviter || "A team owner"} invited you to{" "}
                    <strong>{i.name}</strong>.
                  </p>
                  <div className="flex gap-2">
                    <DashboardForm
                      action="accept"
                      label="Accept"
                      fields={{ team: i.team }}
                    />
                    <DashboardForm
                      action="decline"
                      label="Decline"
                      secondary
                      fields={{ team: i.team }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <div className="flex items-center justify-between gap-3">
            <h2>My Projects</h2>
            <Link
              href={submitProjectUrl}
              className={link + " inline-flex items-center gap-1 text-xs"}
            >
              <Plus size={14} /> Submit Project
            </Link>
          </div>
          {projects.length > 0 && (
            <ul className={list}>
              {projects.map((p) => (
                <li key={p.id}>
                  <div className={row}>
                    <ProjectMark p={p} />
                    <div className="min-w-0 flex-1">
                      {p.hidden ? (
                        <strong>{p.name}</strong>
                      ) : (
                        <Link
                          className="font-semibold hover:text-primary"
                          href={"/projects/" + encodeURIComponent(p.id)}
                        >
                          {p.name}
                        </Link>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {groups
                          .filter((t) =>
                            listings.some(
                              (l) => l.id === p.id && l.team === t.id,
                            ),
                          )
                          .map((t) => t.name)
                          .join(" · ")}
                      </p>
                    </div>
                    {p.hidden ? (
                      <span className="text-muted-foreground">Hidden</span>
                    ) : (
                      <Button asChild variant="outline">
                        <Link
                          href={"/dashboard?edit=" + encodeURIComponent(p.id)}
                        >
                          Edit Project
                        </Link>
                      </Button>
                    )}
                  </div>
                  {!p.hidden && <FeatureRequest project={p.id} data={data} />}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 leading-relaxed text-muted-foreground">
            {!projects.length && "No projects linked yet. "}To claim a listing,{" "}
            <Link className={link} href="/">
              find your project
            </Link>{" "}
            and choose <strong>Claim Project</strong> on its detail page.
          </p>
        </section>
        {data.submissions.length > 0 && (
          <section>
            <h2>My Submissions</h2>
            <ul className={list}>
              {data.submissions.map((s) => (
                <li key={s.id} className={row + " flex-wrap"}>
                  <div className="mr-auto">
                    <strong>{s.name}</strong>
                    <p className="text-muted-foreground">
                      {groups.find((t) => t.id === s.team)?.name ?? "Solo"} ·{" "}
                      {s.declined ? "Declined" : "Pending Review"}
                    </p>
                  </div>
                  <DashboardForm
                    action="withdraw-submission"
                    label={s.declined ? "Dismiss" : "Withdraw"}
                    secondary
                    fields={{ request: s.id }}
                    confirm={
                      s.declined
                        ? undefined
                        : "Withdraw this submission? Your project details will be deleted."
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
        {claims.length > 0 && (
          <section>
            <h2>Project Claims</h2>
            <ul className={list}>
              {claims.map((c) => {
                const group = groups.find((t) => t.id === c.team);
                return (
                  <li key={c.id} className={row + " flex-wrap"}>
                    <div className="mr-auto">
                      <strong>{c.name}</strong>
                      <p className="text-muted-foreground">
                        {group?.name} ·{" "}
                        {c.declined ? "Declined" : "Pending Review"}
                      </p>
                    </div>
                    {group?.owner && (
                      <>
                        {c.declined && (
                          <Link
                            className={link}
                            href={
                              "/dashboard?claim=" +
                              encodeURIComponent(c.project)
                            }
                          >
                            Try Again
                          </Link>
                        )}
                        <DashboardForm
                          action="withdraw"
                          secondary
                          fields={{ team: c.team, request: c.id }}
                          label={c.declined ? "Dismiss" : "Withdraw"}
                        />
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
      <section className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h2>My Teams</h2>
          {groups.length > 0 && (
            <Link
              className={link + " inline-flex items-center gap-1 text-xs"}
              href="/dashboard?new=1"
            >
              <Plus size={14} />
              Create Team
            </Link>
          )}
        </div>
        {groups.length ? (
          <ul className={list}>
            {groups.map((t) => {
              const count = data.members.filter((m) => m.team === t.id).length;
              return (
                <li key={t.id}>
                  <Link
                    className={row + " hover:bg-accent"}
                    href={"/dashboard?team=" + encodeURIComponent(t.id)}
                  >
                    <Users size={19} className="shrink-0 text-primary" />
                    <div className="flex-1">
                      <strong>{t.name}</strong>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t.owner ? "Owner" : "Member"} · {count}{" "}
                        {count === 1 ? "Member" : "Members"}
                      </p>
                    </div>
                    <ChevronRight size={16} />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-3 space-y-4 border bg-card p-5">
            <Users className="text-primary" size={24} />
            <p className="text-muted-foreground">
              Create a team to claim projects or work with other builders.
            </p>
            <Button asChild>
              <Link href="/dashboard?new=1">
                <Plus />
                Create Team
              </Link>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
