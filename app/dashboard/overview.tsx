import {
  ArrowUpRight,
  ChevronRight,
  Mail,
  Pencil,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { Button } from "@/components/ui/controls/button";
import type { DashboardData } from "@/lib/db/dashboard";
import { submitProjectUrl } from "@/lib/site";
import { PlacementLink } from "./placement-link";
import { Reviews } from "./reviews";
import { DashboardForm } from "./form";

const link = "font-medium text-primary hover:underline underline-offset-4";
const sectionHeader = "flex min-h-10 items-center justify-between gap-2 mb-3";
const action = "h-10 px-3 text-[13px]";

export function Overview({ data }: { data: DashboardData }) {
  const { groups, listings, invitations } = data;
  const projects = [...new Map(listings.map((p) => [p.id, p])).values()];
  const submit = (
    <Button asChild className={action}>
      <Link href={submitProjectUrl}>
        <Plus />
        Submit Project
      </Link>
    </Button>
  );
  return (
    <div className="space-y-8">
      {invitations.length > 0 && (
        <section aria-label="Team Invitations">
          <ul className="divide-y divide-primary/15 bg-accent px-5">
            {invitations.map((i) => (
              <li
                key={i.team}
                className="flex flex-wrap items-center gap-3 py-4"
              >
                <Mail className="text-primary" size={18} />
                <p className="mr-auto flex-1 basis-52">
                  {i.inviter || "A team owner"} invited you to join{" "}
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
      <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-14">
        <div className="min-w-0 space-y-9">
          {!projects.length && <Reviews data={data} />}
          <section>
            <div className={sectionHeader}>
              <h2 className="text-xl">My Projects</h2>
              {projects.length > 0 && submit}
            </div>
            {projects.length ? (
              <>
                <ul className="divide-y border-y">
                  {projects.map((p) => {
                    const id = encodeURIComponent(p.id);
                    const teams = listings
                      .filter((l) => l.id === p.id)
                      .map((l) => l.team);
                    return (
                      <li
                        key={p.id}
                        className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 py-5 sm:gap-x-4"
                      >
                        <ProjectMark p={p} />
                        <div className="min-w-0">
                          {p.hidden ? (
                            <strong>{p.name}</strong>
                          ) : (
                            <Link
                              className="group text-base font-semibold tracking-tight hover:text-primary"
                              href={"/projects/" + id}
                            >
                              {p.name}{" "}
                              <ArrowUpRight
                                aria-hidden
                                className="inline text-muted-foreground group-hover:text-primary"
                                size={15}
                              />
                            </Link>
                          )}
                          <p className="mt-0.5 text-[13px] text-muted-foreground">
                            {groups
                              .filter((t) => teams.includes(t.id))
                              .map((t) => t.name)
                              .join(", ")}
                          </p>
                        </div>
                        {p.hidden ? (
                          <span className="text-muted-foreground">Hidden</span>
                        ) : (
                          <>
                            <Button
                              asChild
                              variant="outline"
                              className={action}
                            >
                              <Link href={"/dashboard?edit=" + id}>
                                <Pencil />
                                Edit Project
                              </Link>
                            </Button>
                            <div className="col-span-full sm:col-start-2">
                              <PlacementLink
                                project={p.id}
                                requests={data.requests}
                              />
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
                  Missing a project?{" "}
                  <Link className={link} href="/projects">
                    Find It In The Directory
                  </Link>{" "}
                  and select <strong>Claim Project</strong>.
                </p>
              </>
            ) : (
              <div className="border bg-card">
                <div className="space-y-3 p-5 sm:p-6">
                  <h3 className="text-base font-semibold tracking-tight">
                    Add A New Project
                  </h3>
                  <p className="max-w-md leading-relaxed text-muted-foreground">
                    Submit your project for review. Once approved, you and your
                    teammates can edit its public listing here.
                  </p>
                  {submit}
                </div>
                <Link
                  href="/projects"
                  className="group flex items-center gap-4 border-t p-5 hover:bg-muted sm:px-6"
                >
                  <Search size={19} className="shrink-0 text-primary" />
                  <div className="flex-1">
                    <h3 className="font-semibold group-hover:text-primary">
                      Already Listed?
                    </h3>
                    <p className="mt-1 text-muted-foreground">
                      Find your project and select{" "}
                      <strong>Claim Project</strong>.
                    </p>
                  </div>
                  <ChevronRight size={16} />
                </Link>
              </div>
            )}
          </section>
          {projects.length > 0 && <Reviews data={data} />}
        </div>
        <section>
          <div className={sectionHeader}>
            <h2 className="text-xl">My Teams</h2>
            <Button asChild variant="outline" className={action}>
              <Link href="/dashboard?new=1">
                <Plus />
                Create Team
              </Link>
            </Button>
          </div>
          {groups.length ? (
            <ul className="divide-y border-y">
              {groups.map((t) => {
                const count = data.members.filter(
                  (m) => m.team === t.id,
                ).length;
                return (
                  <li key={t.id}>
                    <Link
                      className="group flex items-center gap-3 py-5 hover:text-primary"
                      href={"/dashboard?team=" + encodeURIComponent(t.id)}
                    >
                      <span
                        aria-hidden
                        className="grid size-10 shrink-0 place-items-center bg-accent text-base font-semibold text-accent-foreground"
                      >
                        {Array.from(t.name)[0]?.toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <strong className="font-semibold">{t.name}</strong>
                        <p className="mt-1 text-[13px] text-muted-foreground">
                          {t.owner ? "Owner" : "Member"} · {count}{" "}
                          {count === 1 ? "Member" : "Members"}
                        </p>
                      </div>
                      <ChevronRight
                        size={16}
                        className="shrink-0 text-muted-foreground group-hover:text-primary"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex gap-3 border-t py-5 leading-relaxed text-muted-foreground">
              <Users size={20} className="mt-0.5 shrink-0 text-primary" />
              <p>
                Every project needs a team. Working solo? Use your name and
                invite others later.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
