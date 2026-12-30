import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { likeViewer } from "@/lib/like-viewer";
import { Connections } from "@/components/shared/details/connections";
import { ProjectActions } from "@/components/projects/project-actions";
import { ProjectMetadata } from "@/components/projects/project-metadata";
import { ProjectBuilders } from "../public/projects/detail/project-builders";
import { ResourceLinks } from "@/components/shared/details/resource-links";
import { cn, displayLabel } from "@/lib/utils";
import { Link } from "@/components/shared/navigation/link";
import { BackButton } from "@/components/shared/navigation/back-button";
import { CalendarDays } from "lucide-react";
import { projectMetadata, projectUrl } from "@/lib/seo";
import { relatedProjects } from "@/lib/db/directory";
import { getProject } from "@/lib/services/projects";
import { AnimatedProjectMark } from "@/components/projects/cards/animated-project-mark";
import { revokePath } from "@/lib/revoke-path";
import { builderProfiles } from "@/lib/builder-profiles";

import Loading from "../public/projects/detail/loading";
const loadProject = createServerFn()
  .validator(z.string())
  .handler(async ({ data: id }) => {
    const [project, related] = await Promise.all([
      getProject(id, await likeViewer()),
      relatedProjects(id),
    ]);
    if (!project) throw notFound();
    return { project, related };
  });
export const Route = createFileRoute("/_public/projects/$id")({
  loader: ({ params }) => loadProject({ data: params.id }),
  head: ({ loaderData }) =>
    loaderData ? projectMetadata(loaderData.project) : {},
  pendingComponent: Loading,
  component: ProjectPage,
});
function ProjectPage() {
  const { project: p, related } = Route.useLoaderData();
  const id = p.id;
  const destinations = new Set([
    p.url,
    ...p.repos.map(({ url }) => url),
    ...p.people.flatMap(builderProfiles).map(({ url }) => url),
  ]);
  const profiles = p.links.filter(
    (link) => link.kind === "profile" && !destinations.has(link.url),
  );
  const sources = p.links.filter(
    (link) =>
      link.kind === "source" &&
      !destinations.has(link.url) &&
      !p.links.some(
        (other) => other.kind !== "source" && other.url === link.url,
      ),
  );
  const hasBuilders = Boolean(p.people.length || p.credits || profiles.length);
  const unavailable = p.links.some((link) => link.kind === "unavailable");

  return (
    <article className="mx-auto min-h-[80vh] w-[91%] max-w-[1080px] pt-2 pb-10 sm:pt-12 sm:pb-16">
      <BackButton />
      <div
        className={cn(
          "grid items-start gap-y-6 sm:gap-y-8 lg:gap-x-16",
          hasBuilders &&
            "lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]",
        )}
      >
        <div className="min-w-0">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 sm:gap-x-5 sm:gap-y-2">
            <AnimatedProjectMark p={p} />
            <h1 className="text-2xl/7 text-balance sm:text-[clamp(1.75rem,3.25vw,2.625rem)] sm:leading-[1.12]">
              {p.name}
            </h1>
            <ProjectMetadata
              project={p}
              showClaimStatus
              className="col-span-full sm:col-span-1"
            />
          </div>
          <p className="mt-4 max-w-prose text-[0.9375rem]/5.75 text-pretty wrap-anywhere text-foreground/85 sm:mt-6 sm:text-lg/relaxed">
            {p.description}
          </p>
          <ProjectActions p={p} />
        </div>
        {hasBuilders && <ProjectBuilders project={p} profiles={profiles} />}
        <div className="min-w-0 space-y-5 border-t pt-5 text-sm/5.5 sm:space-y-7 sm:pt-7 sm:text-base lg:col-start-1">
          <section>
            {(p.traction || unavailable) && (
              <h2 className="mb-2 sm:mb-3">Project Notes</h2>
            )}
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays size={15} />
              {displayLabel(p.date_basis)} · {p.date_shown}
              {p.scope === "Extra" && p.evidence_group && (
                <> · {displayLabel(p.evidence_group)}</>
              )}
            </div>
            {p.traction && (
              <p className="mt-2 max-w-prose wrap-anywhere text-foreground/80 sm:mt-3 sm:leading-7">
                {p.traction}
              </p>
            )}
            {unavailable && (
              <p className="mt-3 text-muted-foreground">
                The original code link was marked unavailable.
              </p>
            )}
          </section>
          <Connections title="Events" items={p.events} />
          <ResourceLinks title="Sources" links={sources} />
          {related.length > 0 && (
            <nav aria-label="Related Projects" className="space-y-2">
              <strong>More In {displayLabel(p.category)}</strong>
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {related.map(({ id, name }) => (
                  <li key={id} className="wrap-anywhere">
                    <Link
                      href={projectUrl(id)}
                      className="font-medium text-primary hover:underline"
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {!p.claimed && (
            <p className="text-sm text-muted-foreground">
              Did you build this project?{" "}
              <Link
                className="font-medium text-primary hover:underline"
                href={`/dashboard?claim=${encodeURIComponent(id)}`}
              >
                Claim Project
              </Link>
              {" · "}
              <Link
                className="font-medium text-primary hover:underline"
                href={revokePath(id, "request")}
              >
                Request Removal
              </Link>
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
