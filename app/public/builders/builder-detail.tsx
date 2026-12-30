import { useCanGoBack, useHydrated } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, FolderOpen, Users } from "lucide-react";
import { BuilderInitials } from "@/components/builders/builder-initials";
import { BuilderProfiles } from "@/components/builders/links/builder-profiles";
import { BuilderRow } from "@/components/builders/links/builder-row";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ProjectActions } from "@/components/projects/project-actions";
import { ProjectMetadata } from "@/components/projects/project-metadata";
import { Connections } from "@/components/shared/details/connections";
import { BackButton } from "@/components/shared/navigation/back-button";
import { Link } from "@/components/shared/navigation/link";
import { githubLogin } from "@/lib/profile-urls";
import { projectUrl } from "@/lib/seo";
import type { getBuilder } from "@/lib/services/projects";
import { cn } from "@/lib/utils";
import { ActivityYear } from "../updates/activity-year";

export function BuilderDetail({
  builder,
}: {
  builder: NonNullable<Awaited<ReturnType<typeof getBuilder>>>;
}) {
  const hydrated = useHydrated();
  const canGoBack = useCanGoBack();
  const { projects, clubs, events } = builder;
  const handle =
    builder.github_profile_url && githubLogin(builder.github_profile_url);
  const collaborators = new Map(
    projects.flatMap((p) => p.people.map((b) => [b.id, b] as const)),
  );
  collaborators.delete(builder.id);
  const hasPanel =
    clubs.length > 0 || events.length > 0 || collaborators.size > 0;

  return (
    <div
      className={cn(
        "mx-auto min-h-[80svh] w-[91%] pt-2 pb-10 sm:pt-12 sm:pb-16",
        hasPanel ? "max-w-[1080px]" : "max-w-3xl",
      )}
    >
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
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-5 sm:mb-8 sm:pb-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <BuilderInitials
            name={builder.name}
            avatar={builder.avatar_url}
            large
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-2xl/7 text-balance sm:text-[clamp(1.75rem,3.25vw,2.625rem)] sm:leading-[1.12]">
                {builder.name}
              </h1>
              {handle && (
                <span className="text-sm wrap-anywhere text-muted-foreground sm:text-base">
                  @{handle}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem] text-muted-foreground tabular-nums sm:mt-2 sm:gap-x-4 sm:text-sm">
              <span className="flex items-center gap-1.5">
                <FolderOpen size={15} aria-hidden />
                {projects.length}{" "}
                {projects.length === 1 ? "Project" : "Projects"}
              </span>
              {collaborators.size > 0 && (
                <span className="flex items-center gap-1.5">
                  <Users size={15} aria-hidden />
                  {collaborators.size}{" "}
                  {collaborators.size === 1 ? "Collaborator" : "Collaborators"}
                </span>
              )}
            </div>
          </div>
        </div>
        <BuilderProfiles
          builder={builder}
          className="w-full gap-2 text-sm *:grid *:min-h-11 *:flex-1 *:place-items-center *:border *:bg-card *:px-3 *:hover:border-primary sm:w-auto sm:*:px-4"
        />
      </header>
      <div
        className={cn(
          "grid items-start gap-y-8 lg:gap-x-14",
          hasPanel && "lg:grid-cols-[minmax(0,1fr)_20rem]",
        )}
      >
        <div className="min-w-0 divide-y">
          {builder.activity && (
            <div className="pb-6 sm:pb-8">
              <ActivityYear
                stats={builder.activity}
                title="Commits Across Dub Things"
              />
            </div>
          )}
          {projects.map((p) => (
            <article key={p.id} className="py-5 first:pt-0 last:pb-0 sm:py-7">
              <h2>
                <Link
                  href={projectUrl(p.id)}
                  className="group transition-link flex min-h-11 items-center gap-2.5 text-lg/6 font-semibold hover:text-primary sm:gap-3 sm:text-2xl"
                >
                  <ProjectMark p={p} />
                  {p.name}
                  <ArrowRight
                    className="ml-auto shrink-0 text-primary fine-motion:transition-transform fine-motion:duration-150 fine-motion:ease-(--ease-out) fine-motion:group-hover:translate-x-1"
                    size={20}
                    aria-hidden
                  />
                </Link>
              </h2>
              <ProjectMetadata project={p} className="mt-3 sm:mt-4" />
              <p className="mt-2.5 max-w-prose text-sm/5.5 text-pretty wrap-anywhere text-foreground/85 sm:mt-4 sm:text-base/7">
                {p.description}
              </p>
              <ProjectActions p={p} />
            </article>
          ))}
        </div>
        {hasPanel && (
          <aside className="frosted-glass min-w-0 divide-y border px-4 sm:px-6 [&>section]:py-4 sm:[&>section]:py-5">
            <Connections title="Clubs" items={clubs} />
            <Connections title="Events" items={events} />
            {collaborators.size > 0 && (
              <section>
                <h2>Collaborators</h2>
                {Array.from(collaborators.values(), (b) => (
                  <BuilderRow key={b.id} {...b} />
                ))}
              </section>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
