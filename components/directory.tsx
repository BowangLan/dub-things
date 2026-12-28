"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownWideNarrow,
  Grid2X2,
  List,
  Search,
  X,
  MapPin,
  Layers,
  Shapes,
} from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "./ui/select";
import { Button } from "./ui/button";
import { categories } from "./marks";
import { Card } from "./card";
import type { Summary } from "@/lib/services/projects";

function filterLabel(value: string) {
  return value.replace(
    /\b[a-z]+\b/g,
    (word) => word[0].toUpperCase() + word.slice(1),
  );
}

function Choice({
  label,
  value,
  items,
  set,
  children,
}: {
  label: string;
  value: string;
  items: string[];
  set: (s: string) => void;
  children: React.ReactNode;
}) {
  return (
    <Select value={value} onValueChange={set}>
      <SelectTrigger aria-label={label}>
        {children}
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {items.map((item) => (
          <SelectItem key={item} value={item}>
            {filterLabel(item)}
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
    next.delete("page");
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
  const limit = 18 * Math.max(1, Number(params.get("page")) || 1);
  function clear() {
    setQuery("");
    window.history.replaceState(null, "", "/");
  }
  return (
    <>
      <section className="hero border-b">
        <div className="wrap relative">
          <h1>
            UW Student <span className="text-primary">Projects</span>
          </h1>
          <p>Discover software built by University of Washington students.</p>
          <div className="searchbox">
            <Search size={17} />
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
                <X size={17} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
        </div>
      </section>
      <div className="wrap catalog">
        <aside>
          <h2>Categories</h2>
          {categories.map(([name, Icon], idx) => (
            <button
              key={name}
              aria-pressed={category === name}
              onClick={() => change("category", idx ? name : "")}
            >
              <Icon size={15} />
              {filterLabel(name)}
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
            <h2 aria-live="polite">
              {results.length} {results.length === 1 ? "Project" : "Projects"}
            </h2>
            <div className="mobile-category">
              <Choice
                label="Category"
                value={category}
                items={cats}
                set={(v) => change("category", v)}
              >
                <Shapes />
              </Choice>
            </div>
            <Choice
              label="Campus"
              value={campus}
              items={camps}
              set={(v) => change("campus", v)}
            >
              <MapPin />
            </Choice>
            <Choice
              label="Format"
              value={format}
              items={formats}
              set={(v) => change("format", v)}
            >
              <Layers />
            </Choice>
            <Choice
              label="Sort By"
              value={sort}
              items={sorts}
              set={(v) => change("sort", v)}
            >
              <ArrowDownWideNarrow />
            </Choice>
            <div className="views">
              <Button
                variant="outline"
                size="icon"
                aria-label="Grid View"
                aria-pressed={!list}
                onClick={() => change("view", "")}
              >
                <Grid2X2 />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="List View"
                aria-pressed={list}
                onClick={() => change("view", "list")}
              >
                <List />
              </Button>
            </div>
          </div>
          <div className={list ? "cards rows" : "cards"}>
            {results.slice(0, limit).map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </div>
          {limit < results.length && (
            <Button
              variant="outline"
              className="mx-auto mt-7 flex"
              onClick={() => {
                const next = new URLSearchParams(window.location.search);
                next.set("page", String(limit / 18 + 1));
                window.history.replaceState(null, "", "?" + next);
              }}
            >
              Show More Projects
            </Button>
          )}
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
