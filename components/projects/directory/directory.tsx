"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Grid2X2, List, Search, X } from "lucide-react";
import { Button } from "@/components/ui/controls/button";
import { categories } from "@/components/projects/categories/categories";
import { Selection } from "@/components/shared/motion/selection";
import type { Summary } from "@/lib/services/projects";
import { ProjectCard } from "@/components/projects/cards/project-card";
import { MoreProjects } from "./more-projects";
import { allCampuses, allFormats, campuses, sorts } from "./filter-options";
import { DirectoryFilters } from "./directory-filters";
import { CategoryFilter } from "./category-filter";
import { changeFilter } from "./change-filter";

const pageSize = 18;

export function Directory({ projects }: { projects: Summary[] }) {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function focus(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        document.activeElement === document.body
      ) {
        e.preventDefault();
        search.current?.focus();
      }
    }
    document.addEventListener("keydown", focus);
    return () => document.removeEventListener("keydown", focus);
  }, []);
  const formats = useMemo(
    () => [allFormats, ...[...new Set(projects.map((p) => p.format))].sort()],
    [projects],
  );
  const selected = <T extends string>(name: string, items: readonly T[]) =>
    items.find((x) => x === params.get(name)) ?? items[0];
  const category = selected("category", categories),
    campus = selected("campus", campuses),
    format = selected("format", formats),
    sort = selected("sort", sorts);
  const list = params.get("view") === "list";
  const searchTerm = query.trim().toLowerCase();
  const matching = useMemo(
    () =>
      projects.filter(
        (p) =>
          (campus === allCampuses || p.campus === campus) &&
          (format === allFormats || p.format === format) &&
          [
            p.name,
            p.description,
            p.credits,
            p.category,
            p.repo,
            p.format,
            p.campus,
          ]
            .join(" ")
            .toLowerCase()
            .includes(searchTerm),
      ),
    [projects, campus, format, searchTerm],
  );
  const results = useMemo(() => {
    const filtered = matching.filter(
      (p) => category === categories[0] || p.category === category,
    );
    if (sort === "Newest")
      filtered.sort((a, b) => b.date_shown.localeCompare(a.date_shown));
    if (sort === "Name A–Z")
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "Most stars") filtered.sort((a, b) => b.stars - a.stars);
    return filtered;
  }, [matching, category, sort]);
  const resultLabel = `${results.length} ${results.length === 1 ? "Project" : "Projects"}`;
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const limit = pageSize * page;
  function clear() {
    setQuery("");
    window.history.replaceState(null, "", "/");
  }
  return (
    <>
      <h1 className="sr-only">UW Student Projects</h1>
      <div className="wrap catalog">
        <CategoryFilter category={category} matching={matching} />
        <section className="min-w-0">
          <div className="toolbar">
            <div className="searchbox glass-surface relative">
              <Search size={15} />
              <input
                ref={search}
                aria-label="Search Projects"
                placeholder="Search projects or builders…"
                className="max-[440px]:placeholder:!text-transparent"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  changeFilter("q", e.target.value);
                }}
              />
              {query ? (
                <button
                  aria-label="Clear Search"
                  onClick={() => {
                    setQuery("");
                    changeFilter("q", "");
                  }}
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
                  <kbd>/</kbd>
                </>
              )}
            </div>
            <DirectoryFilters
              category={category}
              campus={campus}
              format={format}
              formats={formats}
              sort={sort}
              resultLabel={resultLabel}
            />
            <h2
              className="text-xs font-medium whitespace-nowrap text-muted-foreground max-sm:sr-only lg:sr-only"
              aria-live="polite"
            >
              {resultLabel}
            </h2>
            <div className="views glass-surface">
              <Button
                variant="outline"
                size="icon"
                aria-label="Grid View"
                aria-pressed={!list}
                onClick={() => changeFilter("view", "")}
              >
                {!list && <Selection group="view" />}
                <Grid2X2 />
              </Button>
              <Button
                variant="outline"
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
          <div className={list ? "cards rows" : "cards"}>
            {results.slice(0, limit).map((p) => (
              <ProjectCard key={p.id} p={p} />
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
