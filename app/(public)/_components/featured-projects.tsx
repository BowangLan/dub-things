import { Link } from "@/components/shared/navigation/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ProjectMetadata } from "@/components/projects/project-metadata";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import type { Summary } from "@/lib/services/projects";

export function FeaturedProjects({ projects }: { projects: Summary[] }) {
  return (
    <section aria-labelledby="featured">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="featured" className="text-xl">
          Featured Projects
        </h2>
        <Link
          analytics={["home_view_all", { sort: "Featured" }]}
          href="/projects"
          className="flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
        >
          View All<span className="max-[360px]:sr-only"> Projects</span>{" "}
          <ChevronRight size={15} aria-hidden />
        </Link>
      </div>
      <div className="frosted-glass divide-y border">
        {projects.map((p) => (
          <article
            key={p.id}
            className="group relative px-4 py-5 sm:px-6 sm:py-6"
          >
            <div className="flex items-center gap-3">
              <ProjectMark p={p} variant={p.credits ? "default" : "bare"} />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg/6 font-semibold tracking-tight wrap-anywhere sm:text-xl/6">
                  <Link
                    analytics={[
                      "project_open",
                      { project: p.id, source: "featured" },
                    ]}
                    href={"/projects/" + p.id}
                    className="stretched-link after:absolute after:inset-0 group-hover:text-primary"
                    prefetch="intent"
                  >
                    {p.name}
                  </Link>
                </h3>
                {p.credits && (
                  <p className="mt-1 text-[13px] wrap-anywhere text-muted-foreground">
                    {p.credits}
                  </p>
                )}
              </div>
              {p.url && (
                <ExternalLink
                  analytics={[
                    "project_visit",
                    { project: p.id, source: "featured" },
                  ]}
                  href={p.url}
                  aria-label={"Visit " + p.name}
                  className="relative z-10 flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline max-sm:-m-2 max-sm:p-2"
                >
                  <span className="hidden sm:inline">Visit Project</span>
                  <ArrowUpRight size={16} aria-hidden />
                </ExternalLink>
              )}
            </div>
            <p className="mt-3 text-sm/5.5 wrap-anywhere text-description">
              {p.description}
            </p>
            <ProjectMetadata project={p} className="mt-4" />
          </article>
        ))}
      </div>
    </section>
  );
}
