"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Grid2X2, List, Search, X } from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "./ui/select";
import { Button } from "./ui/button";
import { categories } from "./marks";
import { Selection } from "./selection";
import { Card } from "./card";
import { displayLabel } from "@/lib/utils";
import type { Summary } from "@/lib/services/projects";

const pageSize = 18;

function MoreProjects({ page }: { page: number }) {
  const button = useRef<HTMLButtonElement>(null);
  const params = useSearchParams();
  const showMore = useCallback(() => {
    const next = new URLSearchParams(window.location.search);
    // Ignore queued intersections after a filter or page change.
    if (next.toString() !== params.toString()) return;
    next.set("page", String(page + 1));
    window.history.replaceState(null, "", "?" + next);
  }, [page, params]);

  useEffect(() => {
    if (!button.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) showMore();
      },
      { rootMargin: "0px 0px 240px" },
    );
    observer.observe(button.current);
    return () => observer.disconnect();
  }, [showMore]);

  return (
    <Button
      ref={button}
      variant="outline"
      className="mx-auto mt-7 flex"
      onClick={showMore}
    >
      Show More Projects
    </Button>
  );
}

function Choice({
  label,
  value,
  items,
  set,
}: {
  label: string;
  value: string;
  items: string[];
  set: (s: string) => void;
}) {
  const [pointer, setPointer] = useState(false);
  return (
    <Select value={value} onValueChange={set}>
      <SelectTrigger
        aria-label={label}
        onPointerDownCapture={() => setPointer(true)}
        onKeyDownCapture={() => setPointer(false)}
        className="bg-card/75 hover:bg-muted dark:bg-card/75 dark:hover:bg-muted"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" data-motion={pointer}>
        {items.map((item) => (
          <SelectItem key={item} value={item}>
            {displayLabel(item)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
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
  const options = (key: "campus" | "format") =>
    [...new Set(projects.map((p) => p[key]))].sort();
  const camps = ["All campuses", ...options("campus")];
  const formats = ["All formats", ...options("format")];
  const sorts = ["Featured", "Newest", "Name A–Z", "Most stars"];
  const cats = categories.map((c) => c[0]);
  const selected = (name: string, items: string[]) =>
    items.find((x) => x === params.get(name)) ?? items[0];
  const category = selected("category", cats),
    campus = selected("campus", camps),
    format = selected("format", formats),
    sort = selected("sort", sorts);
  const list = params.get("view") === "list";
  function change(key: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "view") next.delete("page");
    window.history.replaceState(null, "", next.size ? "?" + next : "/");
  }
  const matching = projects.filter(
    (p) =>
      (campus === camps[0] || p.campus === campus) &&
      (format === formats[0] || p.format === format) &&
      [p.name, p.description, p.credits, p.category, p.repo, p.format, p.campus]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const results = matching.filter(
    (p) => category === cats[0] || p.category === category,
  );
  if (sort === sorts[1])
    results.sort((a, b) => b.date_shown.localeCompare(a.date_shown));
  if (sort === sorts[2]) results.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === sorts[3]) results.sort((a, b) => b.stars - a.stars);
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
        <aside>
          <h2>Categories</h2>
          {categories.map(([name, Icon], idx) => (
            <button
              key={name}
              aria-pressed={category === name}
              onClick={() => change("category", idx ? name : "")}
            >
              {category === name && <Selection group="category" />}
              <Icon size={15} />
              {displayLabel(name)}
              <span>
                {idx
                  ? matching.filter((p) => p.category === name).length
                  : matching.length}
              </span>
            </button>
          ))}
        </aside>
        <section className="min-w-0">
          <div className="toolbar">
            <div className="searchbox">
              <Search size={15} />
              <input
                ref={search}
                aria-label="Search Projects"
                placeholder="Search projects or builders…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  change("q", e.target.value);
                }}
              />
              {query ? (
                <button
                  aria-label="Clear Search"
                  onClick={() => {
                    setQuery("");
                    change("q", "");
                  }}
                >
                  <X size={15} />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </div>
            <div className="mobile-category">
              <Choice
                label="Category"
                value={category}
                items={cats}
                set={(v) => change("category", v)}
              />
            </div>
            <Choice
              label="Campus"
              value={campus}
              items={camps}
              set={(v) => change("campus", v)}
            />
            <Choice
              label="Format"
              value={format}
              items={formats}
              set={(v) => change("format", v)}
            />
            <Choice
              label="Sort By"
              value={sort}
              items={sorts}
              set={(v) => change("sort", v)}
            />
            <h2 className="min-[1024px]:sr-only" aria-live="polite">
              {results.length} {results.length === 1 ? "Project" : "Projects"}
            </h2>
            <div className="views">
              <Button
                variant="outline"
                size="icon"
                aria-label="Grid View"
                aria-pressed={!list}
                onClick={() => change("view", "")}
              >
                {!list && <Selection group="view" />}
                <Grid2X2 />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="List View"
                aria-pressed={list}
                onClick={() => change("view", "list")}
              >
                {list && <Selection group="view" />}
                <List />
              </Button>
            </div>
          </div>
          <div className={list ? "cards rows" : "cards"}>
            {results.slice(0, limit).map((p) => (
              <Card key={p.id} p={p} />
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
