"use client";

import { track } from "@/lib/analytics";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useProjectSearch } from "./use-project-search";
import { cn } from "@/lib/utils";
import { useSearchParams } from "next/navigation";
import { SearchBox } from "@/components/shared/search-box";
import { Grid2X2, List, X } from "lucide-react";
import { Button } from "@/components/ui/controls/button";
import { categories } from "@/components/projects/categories/categories";
import { Selection } from "@/components/shared/motion/selection";
import type { Summary } from "@/lib/services/projects";
import { ProjectCard } from "@/components/projects/cards/project-card";
import { newestFirst, mostStarsFirst, lastCommitFirst } from "../project-order";
import { MoreProjects } from "./more-projects";
import {
  allCampuses,
  allPlatforms,
  platforms,
  campuses,
  sorts,
} from "./filter-options";
import { DirectoryFilters } from "./directory-filters";
import { CategoryFilter } from "./category-filter";
import { changeFilter } from "./change-filter";

const pageSize = 18;

export function Directory({ projects }: { projects: Summary[] }) {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const search = useProjectSearch();
  const pendingSearch = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pendingSearch.current), []);

  function recordSearch() {
    if (pendingSearch.current === undefined) return;
    window.clearTimeout(pendingSearch.current);
    pendingSearch.current = undefined;
    void track("project_search", { source: "directory" });
  }

  function updateSearch(value: string) {
    setQuery(value);
    changeFilter("q", value);
    window.clearTimeout(pendingSearch.current);
    pendingSearch.current = value.trim()
      ? window.setTimeout(recordSearch, 500)
      : undefined;
    if (!value && query.trim())
      void track("directory_reset", { scope: "search" });
  }

  const selected = <T extends string>(name: string, items: readonly T[]) =>
    items.find((x) => x === params.get(name)) ?? items[0];
  const category = selected("category", categories),
    campus = selected("campus", campuses),
    platform = selected("platform", platforms),
    sort = selected("sort", sorts);
  const list = params.get("view") === "list";
  const searchTerm = useDeferredValue(query.trim().toLowerCase());
  const matching = useMemo(
    () =>
      projects.filter(
        (p) =>
          (campus === allCampuses || p.campus === campus) &&
          (platform === allPlatforms || p.platforms.includes(platform)) &&
          (!searchTerm ||
            [
              p.name,
              p.description,
              p.credits,
              p.category,
              p.url,
              p.repo,
              ...p.platforms,
              p.campus,
            ]
              .join(" ")
              .toLowerCase()
              .includes(searchTerm)),
      ),
    [projects, campus, platform, searchTerm],
  );
  const results = useMemo(() => {
    const filtered = matching.filter(
      (p) => category === categories[0] || p.category === category,
    );
    if (sort === "Newest") filtered.sort(newestFirst);
    if (sort === "Recently updated") filtered.sort(lastCommitFirst);
    if (sort === "Name A–Z")
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "Most stars") filtered.sort(mostStarsFirst);
    return filtered;
  }, [matching, category, sort]);
  const resultLabel = `${results.length} ${results.length === 1 ? "Project" : "Projects"}`;
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const limit = pageSize * page;
  function clear() {
    void track("directory_reset", { scope: "all" });
    setQuery("");
    window.history.replaceState(null, "", window.location.pathname);
  }
  return (
    <>
      <h1 className="sr-only">UW Student Projects</h1>
      <div className="catalog page-width min-h-[70vh] pt-(--catalog-inset) pb-15 grid-cols-[var(--sidebar-width)_minmax(0,1fr)] gap-(--catalog-gap) lg:grid">
        <CategoryFilter category={category} matching={matching} />
        <section className="min-w-0">
          <div className="toolbar sticky top-(--controls-top) z-2 flex items-center gap-2 pb-(--toolbar-gap)">
            <SearchBox
              variant="projects"
              ref={search}
              aria-label="Search Projects"
              placeholder="Search projects or builders…"
              className="max-[440px]:placeholder:!text-transparent"
              value={query}
              onChange={(e) => updateSearch(e.target.value)}
              onBlur={recordSearch}
            >
              {query ? (
                <button
                  aria-label="Clear Search"
                  onClick={() => updateSearch("")}
                >
                  <X size={15} />
                </button>
              ) : (
                <>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-8 text-[13px] min-[440px]:hidden"
                  >
                    Search projects
                  </span>
                  <kbd className="border bg-muted px-1.5 font-sans text-[12px]/[18px] [@media(width<=1130px)]:hidden">
                    /
                  </kbd>
                </>
              )}
            </SearchBox>
            <DirectoryFilters
              category={category}
              campus={campus}
              platform={platform}
              sort={sort}
              resultLabel={resultLabel}
            />
            <h2
              className="text-xs font-medium whitespace-nowrap text-muted-foreground max-sm:sr-only lg:sr-only"
              aria-live="polite"
            >
              {resultLabel}
            </h2>
            <div className="frosted-glass isolate flex">
              <Button
                variant="toggle"
                className="relative size-(--control-height) not-first:-ml-px"
                size="icon"
                aria-label="Grid View"
                aria-pressed={!list}
                onClick={() => changeFilter("view", "")}
              >
                {!list && <Selection group="view" />}
                <Grid2X2 />
              </Button>
              <Button
                variant="toggle"
                className="relative size-(--control-height) not-first:-ml-px"
                size="icon"
                aria-label="List View"
                aria-pressed={list}
                onClick={() => changeFilter("view", "list")}
              >
                {list && <Selection group="view" />}
                <List />
              </Button>
            </div>
          </div>
          <div
            className={cn(
              "isolate grid gap-3 [@media(width>1250px)]:gap-3.5",
              list
                ? "grid-cols-1"
                : "grid-cols-2 compact:grid-cols-1 [@media(width>1130px)]:grid-cols-3",
            )}
          >
            {results.slice(0, limit).map((p) => (
              <ProjectCard
                key={p.id}
                p={p}
                list={list}
                showCommit={sort === "Recently updated"}
              />
            ))}
          </div>
          <div className="sr-only" role="status">
            {page > 1 &&
              results.length > pageSize &&
              `Showing ${Math.min(limit, results.length)} of ${results.length} projects`}
          </div>
          {limit < results.length && <MoreProjects page={page} />}
          {!results.length && (
            <div className="py-20 text-center">
              <h2 className="mb-4">No Matching Projects</h2>
              <Button onClick={clear}>Clear Filters</Button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
