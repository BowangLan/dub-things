"use client";

import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { SearchBox } from "@/components/shared/search-box";
import { BuilderLink } from "@/components/builders/links/builder-link";
import { builderQueryLimit, builderPageSize } from "@/lib/builder-pagination";
import type { Builder } from "@/lib/builder-profiles";

export function Builders({
  people,
  page,
  total,
  query,
  onQueryChange,
  searching,
  pagination,
  children,
}: {
  people: Builder[];
  page: number;
  total: number;
  query: string;
  onQueryChange: (value: string) => void;
  searching: boolean;
  pagination: ReactNode;
  children: ReactNode;
}) {
  const search = useRef<HTMLInputElement>(null);
  const filtered = query.trim().replace(/^@/, "").length > 0;
  const offset = (page - 1) * builderPageSize;
  const noun = filtered ? "result" : "builder";

  function clearSearch() {
    onQueryChange("");
    search.current?.focus();
  }

  return (
    <div className="page-width min-h-screen py-8 sm:py-12">
      <div className="mb-4 flex items-center justify-between gap-4 compact:flex-col compact:items-stretch [&_.search-box]:my-0">
        <div className="flex items-baseline gap-3">
          <h1>Builders</h1>
          <p
            role="status"
            className="text-sm text-muted-foreground tabular-nums"
          >
            {searching ? (
              "Searching…"
            ) : (
              <>
                {people.length < total && (
                  <>
                    {offset + 1}–{offset + people.length} of{" "}
                  </>
                )}
                {total.toLocaleString("en-US")}{" "}
                <span className={filtered ? undefined : "sr-only"}>
                  {noun}
                  {total === 1 ? "" : "s"}
                </span>
              </>
            )}
          </p>
        </div>
        <SearchBox
          ref={search}
          variant="builders"
          placeholder="Search by name or handle"
          aria-label="Search Builders"
          maxLength={builderQueryLimit}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) clearSearch();
          }}
        >
          {query && (
            <button
              type="button"
              aria-label="Clear Search"
              className="transition-link -mr-3 grid size-11 place-items-center hover:text-foreground"
              onClick={clearSearch}
            >
              <X size={16} />
            </button>
          )}
        </SearchBox>
      </div>
      {pagination}
      {people.length > 0 ? (
        <ul
          aria-busy={searching}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {people.map((builder) => (
            <li key={builder.id}>
              <BuilderLink builder={builder} />
            </li>
          ))}
        </ul>
      ) : !searching && total === 0 ? (
        <div className="frosted-glass border px-5 py-14 text-center">
          <h2>{filtered ? "No Builders Found" : "No Builders Yet"}</h2>
          {filtered && (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                Try a different name or handle.
              </p>
              <button
                type="button"
                className="mt-3 min-h-11 px-3 text-sm font-medium text-primary underline-offset-4 hover:underline"
                onClick={clearSearch}
              >
                Show All Builders
              </button>
            </>
          )}
        </div>
      ) : null}
      {children}
    </div>
  );
}
