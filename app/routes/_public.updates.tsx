import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { GitCommitHorizontal, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/controls/button";
import { database } from "@/lib/db/client";
import { activityPage } from "@/lib/services/activity";
import { homeUrl } from "@/lib/seo";
import { RelativeDate } from "../public/components/relative-date";
import { GlobalActivity } from "../public/updates/global-activity";
import { CommitRow } from "../public/updates/commit-row";

const loadUpdates = createServerFn()
  .validator(
    z.object({
      query: z.string().trim().max(128),
      cursor: z
        .object({ date: z.string().max(40), sha: z.string().max(64) })
        .nullable(),
    }),
  )
  .handler(({ data }) => activityPage(database(), data.query, data.cursor));

const firstPage = { query: "", cursor: null };
export const Route = createFileRoute("/_public/updates")({
  loader: () => loadUpdates({ data: firstPage }),
  head: () => ({
    links: [{ rel: "canonical", href: homeUrl + "updates" }],
    meta: [
      { title: "Latest Updates · Dub Things" },
      {
        name: "description",
        content:
          "Follow GitHub commits to UW student projects and see the most active contributors and projects over the past 7, 30, or 90 days.",
      },
    ],
  }),
  component: Updates,
});

function Updates() {
  const initial = Route.useLoaderData();
  const [page, setPage] = useState(initial);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"ready" | "loading" | "error">("ready");
  const request = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      request.current++;
    },
    [],
  );

  async function fetchPage(
    value: string,
    cursor: typeof initial.cursor,
    version: number,
  ) {
    try {
      const result = await loadUpdates({ data: { query: value, cursor } });
      if (request.current !== version) return;
      if (cursor && page.revision !== result.revision) {
        await fetchPage(value, null, version);
        return;
      }
      setPage(
        cursor
          ? {
              ...result,
              stats: page.stats,
              commits: [...page.commits, ...result.commits],
            }
          : result,
      );
      setStatus("ready");
    } catch {
      if (request.current === version) setStatus("error");
    }
  }

  function search(value: string) {
    setQuery(value);
    clearTimeout(timer.current);
    const version = ++request.current;
    if (!value.trim()) {
      setPage(initial);
      setStatus("ready");
      return;
    }
    setStatus("loading");
    timer.current = setTimeout(() => void fetchPage(value, null, version), 220);
  }
  const { commits, synced } = page;
  const stats = page.stats ?? initial.stats;
  return (
    <div className="page-width min-h-[80vh] pt-7 pb-16 sm:pt-12">
      <div className="mb-7 flex flex-wrap items-baseline justify-between gap-3 sm:mb-10">
        <h1>Latest Updates</h1>
        <a
          href="#recent-commits"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary lg:hidden"
        >
          <GitCommitHorizontal size={17} aria-hidden /> Recent Commits
        </a>
        {synced && (
          <span className="hidden text-xs text-muted-foreground lg:block">
            Synced With GitHub <RelativeDate value={synced} />
          </span>
        )}
      </div>
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] xl:gap-16">
        {stats ? (
          <GlobalActivity stats={stats} />
        ) : (
          <p className="text-sm text-muted-foreground">
            No GitHub activity recorded yet.
          </p>
        )}
        <aside
          id="recent-commits"
          aria-label="Recent Commits"
          className="min-w-0 scroll-mt-5"
        >
          <div className="flex min-h-8 items-center justify-between gap-2">
            <h2 className="text-xl">Recent Commits</h2>
            {synced && (
              <span className="text-xs text-muted-foreground lg:hidden">
                Synced <RelativeDate value={synced} />
              </span>
            )}
          </div>
          <div className="mt-4 flex h-10 items-center gap-2 border-b border-input text-muted-foreground focus-within:border-primary">
            <Search size={16} aria-hidden />
            <input
              aria-label="Search Commits"
              maxLength={128}
              placeholder="Search commits, users, or projects…"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") search("");
              }}
              className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-sm sm:text-sm"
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
          <div className="divide-y" aria-busy={status === "loading"}>
            {commits.map((commit) => (
              <CommitRow key={commit.sha} commit={commit} />
            ))}
          </div>
          {status === "loading" && (
            <p role="status" className="py-5 text-sm text-muted-foreground">
              Loading commits…
            </p>
          )}
          {status === "ready" && !commits.length && (
            <p role="status" className="py-5 text-sm text-muted-foreground">
              {query.trim()
                ? "No matching commits."
                : "No GitHub commits recorded yet."}
            </p>
          )}
          {status === "error" && (
            <p role="alert" className="py-4 text-sm">
              Couldn’t load commits.{" "}
              <button
                className="text-primary"
                onClick={() => {
                  setStatus("loading");
                  void fetchPage(query, null, ++request.current);
                }}
              >
                Try Again
              </button>
            </p>
          )}
          {page.cursor && status === "ready" && (
            <Button
              variant="outline"
              size="lg"
              className="mt-5 w-full"
              onClick={() => {
                setStatus("loading");
                void fetchPage(query, page.cursor, ++request.current);
              }}
            >
              Show More Commits <ChevronDown />
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
