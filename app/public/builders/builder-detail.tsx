import { useCanGoBack, useHydrated } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BuilderInitials } from "@/components/builders/builder-initials";
import { Connections } from "@/components/shared/details/connections";
import { BackButton } from "@/components/shared/navigation/back-button";
import { Link } from "@/components/shared/navigation/link";
import type { getBuilder } from "@/lib/services/projects";
import { ActivityYear } from "../updates/activity-year";
import { BuilderProject } from "./builder-project";
import { Collaborators } from "./collaborators";
import { ProfileLinks } from "./profile-links";

export function BuilderDetail({
  builder,
}: {
  builder: NonNullable<Awaited<ReturnType<typeof getBuilder>>>;
}) {
  const hydrated = useHydrated();
  const canGoBack = useCanGoBack();
  const { projects, clubs, events } = builder;
  const collaborators = new Map(
    projects.flatMap((p) => p.people.map((b) => [b.id, b] as const)),
  );
  collaborators.delete(builder.id);

  return (
    <div className="mx-auto min-h-[80svh] w-[91%] max-w-3xl pt-2 pb-10 sm:pt-12 sm:pb-16 lg:max-w-[1080px]">
      {hydrated && canGoBack ? (
        <BackButton />
      ) : (
        <Link
          href="/builders"
          className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline sm:mb-7 sm:min-h-0"
        >
          <ArrowLeft size={16} aria-hidden /> All Builders
        </Link>
      )}
      <div className="grid items-start gap-y-7 lg:grid-cols-[28%_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-[7%] lg:gap-y-9">
        <header className="min-w-0">
          <div className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-5">
            <BuilderInitials
              name={builder.name}
              avatar={builder.avatar_url}
              large
            />
            <h1 className="text-[1.75rem] text-balance sm:text-4xl">
              {builder.name}
            </h1>
          </div>
          <ProfileLinks builder={builder} />
        </header>
        <div className="min-w-0 space-y-8 sm:space-y-10 lg:col-start-2 lg:row-span-2">
          {builder.activity && (
            <ActivityYear
              stats={builder.activity}
              title="Commits Across Dub Things"
            />
          )}
          <section>
            <h2 className="mb-3 flex items-baseline gap-2 text-xl sm:mb-4">
              Projects
              <span className="text-base font-normal tracking-normal text-muted-foreground tabular-nums">
                {projects.length}
              </span>
            </h2>
            {projects.map((project) => (
              <BuilderProject key={project.id} project={project} />
            ))}
          </section>
        </div>
        {(collaborators.size > 0 || clubs.length > 0 || events.length > 0) && (
          <aside className="min-w-0 space-y-6 lg:col-start-1">
            <Collaborators
              key={builder.id}
              people={Array.from(collaborators.values())}
            />
            <Connections title="Clubs" items={clubs} />
            <Connections title="Events" items={events} />
          </aside>
        )}
      </div>
    </div>
  );
}
