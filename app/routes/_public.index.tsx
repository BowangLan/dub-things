import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { featuredIds } from "@/lib/db/directory";
import { featureToday } from "@/lib/feature-dates";
import { Link } from "@/components/shared/navigation/link";
import { Fragment } from "react";
import { communityCounts, listProjects } from "@/lib/services/projects";
import { homeMetadata } from "@/lib/seo";
import {
  newestFirst,
  lastCommitFirst,
  mostStarsFirst,
} from "@/components/projects/project-order";
import type { Summary } from "@/lib/services/projects";
import { HomeSearch } from "../public/components/home-search";
import { FeaturedProjects } from "../public/components/featured-projects";
import { RecentProjects } from "../public/components/recent-projects";
import { GitHubActivity } from "../public/components/github-activity";
import { TopCategories } from "../public/components/top-categories";

const loadHome = createServerFn().handler(async () => {
  const [projects, { builders, clubs, events }, ids] = await Promise.all([
    listProjects(),
    communityCounts(),
    featuredIds(featureToday()),
  ]);
  const counts = new Map<Summary["category"], number>();
  for (const { category } of projects)
    counts.set(category, (counts.get(category) ?? 0) + 1);
  return {
    total: projects.length,
    builders,
    clubs,
    events,
    featured: ids.flatMap((id) => projects.find((p) => p.id === id) ?? []),
    recent: [...projects].sort(newestFirst).slice(0, 5),
    updates: projects
      .filter((p) => p.latestCommit)
      .sort(lastCommitFirst)
      .slice(0, 5),
    starred: projects
      .filter((p) => p.stars > 0)
      .sort(mostStarsFirst)
      .slice(0, 5),
    categories: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
});
export const Route = createFileRoute("/_public/")({
  head: ({ loaderData }) =>
    homeMetadata(loaderData?.featured ?? [], loaderData?.recent ?? []),
  loader: () => loadHome(),
  component: Home,
});
function Home() {
  const {
    total,
    builders,
    clubs,
    events,
    featured,
    recent,
    updates,
    starred,
    categories,
  } = Route.useLoaderData();
  const totals = [
    ["Projects", total, "/projects"],
    ["Builders", builders, "/builders"],
    ["Clubs", clubs, "/clubs"],
    ["Events", events, "/events"],
  ] as const;

  return (
    <div className="page-width pt-7 pb-16 sm:pt-12">
      <section className="mb-8 grid grid-cols-1 items-center gap-y-3 sm:mb-11 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-x-12">
        <h1 className="text-[clamp(1.75rem,4vw,3.25rem)]">
          Cool Stuff Huskies Made
        </h1>
        <div className="flex items-center justify-between sm:justify-start sm:gap-4">
          {totals.map(([label, count, href], index) => (
            <Fragment key={href}>
              {index > 0 && (
                <span
                  aria-hidden
                  className="h-8 w-px bg-foreground/20 sm:h-5"
                />
              )}
              <Link
                href={href}
                analytics={["home_total", { destination: href }]}
                className="group inline-flex flex-col items-start text-sm font-medium text-prose hover:text-primary sm:flex-row sm:items-baseline sm:gap-1.5 sm:text-base"
              >
                <span className="text-xl text-foreground group-hover:text-primary sm:text-2xl">
                  {count}
                </span>
                {label}
              </Link>
            </Fragment>
          ))}
        </div>
        <HomeSearch />
        <p className="text-sm text-prose lg:col-span-2">
          Explore software built by University of Washington students in
          Seattle, Bothell, and Tacoma.
        </p>
      </section>
      {total ? (
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-12">
          <div className="min-w-0 space-y-10">
            {featured.length > 0 && <FeaturedProjects projects={featured} />}
            <RecentProjects projects={recent} />
          </div>
          <div className="grid min-w-0 gap-10 md:grid-cols-2 lg:grid-cols-1">
            <GitHubActivity updates={updates} starred={starred} />
            <TopCategories top={categories} />
          </div>
        </div>
      ) : (
        <p>No projects have been published yet.</p>
      )}
    </div>
  );
}
