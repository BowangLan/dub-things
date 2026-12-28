"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownAZ,
  Clock,
  Grid2X2,
  List,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/controls/button";
import { categories } from "@/components/projects/categories/categories";
import { Selection } from "@/components/shared/motion/selection";
import type { Summary } from "@/lib/services/projects";
import { ProjectCard } from "@/components/projects/cards/project-card";
import { MoreProjects } from "./more-projects";
import { FilterSelect } from "./filter-select";
import { CategoryFilter } from "./category-filter";
import { changeFilter } from "./change-filter";

const pageSize = 18;
const allCampuses = "All campuses";
const allFormats = "All formats";
const sortIcons = {
  Featured: Sparkles,
  Newest: Clock,
  "Name A–Z": ArrowDownAZ,
  "Most stars": Star,
};
const sorts = Object.keys(sortIcons);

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
  const { camps, formats } = useMemo(() => {
    const options = (key: "campus" | "format") =>
      [...new Set(projects.map((p) => p[key]))].sort();
    return {
      camps: [allCampuses, ...options("campus")],
      formats: [allFormats, ...options("format")],
    };
  }, [projects]);
  const selected = <T extends string>(name: string, items: readonly T[]) =>
    items.find((x) => x === params.get(name)) ?? items[0];
  const category = selected("category", categories),
    campus = selected("campus", camps),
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
            <div className="searchbox glass-surface">
              <Search size={15} />
              <input
                ref={search}
                aria-label="Search Projects"
                placeholder="Search projects or builders…"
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
                <kbd>/</kbd>
              )}
            </div>
            <div className="mobile-category">
              <FilterSelect
                label="Category"
                value={category}
                items={categories}
                name="category"
              />
            </div>
            <FilterSelect
              label="Campus"
              value={campus}
              items={camps}
              name="campus"
            />
            <FilterSelect
              label="Format"
              value={format}
              items={formats}
              name="format"
            />
            <FilterSelect
              label="Sort By"
              value={sort}
              items={sorts}
              icons={sortIcons}
              name="sort"
            />
            <h2 className="min-[1024px]:sr-only" aria-live="polite">
              {results.length} {results.length === 1 ? "Project" : "Projects"}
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
