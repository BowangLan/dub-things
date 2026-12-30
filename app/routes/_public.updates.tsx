import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ChartNoAxesColumn, ChevronDown, Search, X } from "lucide-react";
import { Fragment, useState } from "react";
import { Button } from "@/components/ui/controls/button";
import { readActivity } from "@/lib/db/directory";
import { projectActivity } from "@/lib/services/activity";
import { addDays, featureToday } from "@/lib/feature-dates";
import { homeUrl } from "@/lib/seo";
import { RelativeDate } from "../public/components/relative-date";
import { ActivitySidebar } from "../public/updates/activity-sidebar";
import { ProjectUpdate } from "../public/updates/project-update";

const loadUpdates = createServerFn().handler(async () =>
  projectActivity(await readActivity()),
);

export const Route = createFileRoute("/_public/updates")({
  loader: () => loadUpdates(),
  head: () => ({
    links: [{ rel: "canonical", href: homeUrl + "updates" }],
    meta: [
      { title: "Latest Updates · Dub Things" },
      {
        name: "description",
        content:
          "Follow GitHub commits to UW student projects and see the most active contributors and projects over the past 30 days.",
      },
    ],
  }),
  component: Updates,
});

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const pageSize = 12;

function Updates() {
  const { updates, synced, stats, today } = Route.useLoaderData();
  const [limit, setLimit] = useState(pageSize);
  const [query, setQuery] = useState("");
  function search(value: string) {
    setQuery(value);
    setLimit(pageSize);
  }
  const term = query.trim().toLowerCase();
  const matches = updates.filter((p) =>
    (p.name + " " + p.latest.repo).toLowerCase().includes(term),
  );
  const yesterday = addDays(today, -1);
  const dates = matches
    .slice(0, limit)
    .map((p) => featureToday(new Date(p.latest.date)));

  return (
    <div className="page-width min-h-[80vh] pt-7 pb-16 sm:pt-12">
      <div className="grid items-center gap-y-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-x-12">
        <div>
          <h1>Latest Updates</h1>
          <p className="mt-2 text-sm text-prose">
            Latest GitHub commits across UW student projects.
          </p>
        </div>
        <div className="frosted-glass flex h-11 min-w-0 items-center gap-3 border px-3.5 text-muted-foreground focus-within:border-primary focus-within:outline focus-within:outline-search-outline">
          <Search size={18} aria-hidden />
          <input
            aria-label="Search Updates"
            placeholder="Search projects or repositories…"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") search("");
            }}
            className="min-w-0 flex-1 text-base text-foreground outline-none placeholder:text-sm sm:text-sm"
          />
          {query && (
            <button
              aria-label="Clear Search"
              onClick={() => search("")}
              className="p-1 hover:text-primary"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>
      <a
        href="#activity"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary lg:hidden"
      >
        <ChartNoAxesColumn size={16} /> Activity And Rankings
      </a>
      <div className="mt-6 grid items-start gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-12">
        <section aria-label="Project Updates" className="min-w-0">
          {matches.slice(0, limit).map((project, index) => {
            const day = dates[index];
            const heading = day !== dates[index - 1];
            return (
              <Fragment key={project.id}>
                {heading && (
                  <div
                    className={
                      "flex items-baseline justify-between gap-3 border-b pb-3 " +
                      (index ? "mt-6" : "")
                    }
                  >
                    <h2 className="text-xl">
                      {day === today
                        ? "Today"
                        : day === yesterday
                          ? "Yesterday"
                          : dateLabel.format(new Date(day))}
                    </h2>
                    {!index && synced && (
                      <span className="text-xs text-muted-foreground">
                        Synced <RelativeDate value={synced} />
                      </span>
                    )}
                  </div>
                )}
                <ProjectUpdate project={project} />
              </Fragment>
            );
          })}
          {!matches.length && (
            <p role="status" className="py-5 text-sm text-muted-foreground">
              {updates.length
                ? "No matching projects or repositories."
                : "No GitHub commits recorded yet."}
            </p>
          )}
          {matches.length > limit && (
            <Button
              variant="outline"
              size="lg"
              className="mt-5 w-full"
              onClick={() => setLimit(limit + pageSize)}
            >
              Show More Updates <ChevronDown />
            </Button>
          )}
        </section>
        <ActivitySidebar stats={stats} />
      </div>
    </div>
  );
}
