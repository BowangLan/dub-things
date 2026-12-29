import { featuredIds } from "@/lib/db/directory";
import { featureToday } from "@/lib/feature-dates";
import { Link } from "@/components/shared/navigation/link";
import { connection } from "next/server";
import { Fragment } from "react";
import { communityCounts, listProjects } from "@/lib/services/projects";
import {
  directoryDescription,
  directoryTitle,
  directoryUrl,
  homeUrl,
  JsonLd,
  pageMetadata,
} from "@/lib/seo";
import { HomeSearch } from "./_components/home-search";
import { FeaturedProjects } from "./_components/featured-projects";
import { RecentProjects } from "./_components/recent-projects";
import { GitHubActivity } from "./_components/github-activity";
import { TopCategories } from "./_components/top-categories";

export const metadata = pageMetadata(
  homeUrl,
  directoryTitle,
  directoryDescription,
);

export default async function Home() {
  await connection();
  const [projects, { builders, clubs, events }, ids] = await Promise.all([
    listProjects(),
    communityCounts(),
    featuredIds(featureToday()),
  ]);
  const featured = ids.flatMap((id) => projects.find((p) => p.id === id) ?? []);
  const totals = [
    ["Projects", projects.length, "/projects"],
    ["Builders", builders, "/builders"],
    ["Clubs", clubs, "/clubs"],
    ["Events", events, "/events"],
  ] as const;

  return (
    <div className="page-width pt-7 pb-16 sm:pt-12">
      <JsonLd
        data={{
          "@type": "WebSite",
          name: "Dub Things",
          url: homeUrl,
          description: directoryDescription,
          hasPart: {
            "@type": "CollectionPage",
            name: "Project Directory",
            url: directoryUrl,
          },
        }}
      />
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
      </section>
      {projects.length ? (
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-12">
          <div className="min-w-0 space-y-10">
            {featured.length > 0 && <FeaturedProjects projects={featured} />}
            <RecentProjects projects={projects} />
          </div>
          <div className="grid min-w-0 gap-10 md:grid-cols-2 lg:grid-cols-1">
            <GitHubActivity projects={projects} />
            <TopCategories projects={projects} />
          </div>
        </div>
      ) : (
        <p>No projects have been published yet.</p>
      )}
    </div>
  );
}
