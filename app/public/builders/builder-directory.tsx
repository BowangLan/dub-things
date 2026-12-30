import { useEffect, useState } from "react";
import { useLocation, useRouter } from "@tanstack/react-router";
import { Builders } from "@/components/builders/directory/builders";
import { BuilderPages } from "@/components/builders/directory/builder-pages";
import { Button } from "@/components/ui/controls/button";
import { MoreBuilders } from "./more-builders";
import type { BuilderPage } from "./pages";

// Keep appended rows for Back while the router still holds the first page.
const scrolled = new WeakMap<
  BuilderPage,
  { key?: string; rows: BuilderPage }
>();

export function BuilderDirectory({
  initial,
  page,
  query,
}: {
  initial: BuilderPage;
  page: number;
  query: string;
}) {
  const router = useRouter();
  const key = useLocation({ select: (location) => location.state.__TSR_key });
  const [input, setInput] = useState(query);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState(() => {
    const saved = scrolled.get(initial);
    return { initial, rows: saved && saved.key === key ? saved.rows : initial };
  });
  if (view.initial !== initial) {
    setView({ initial, rows: initial });
    if (input.trim() !== query) setInput(query);
    setFailed(false);
  }
  const term = input.trim();
  const searching = term !== query;
  useEffect(() => {
    if (!searching || failed) return;
    let current = true;
    // Resolve the new page before navigation so slow searches keep input focus.
    const from = router.latestLocation;
    const timer = setTimeout(async () => {
      const target = {
        to: "/builders",
        search: { q: term || undefined },
      } as const;
      const matches = await router.preloadRoute(target);
      if (!current || router.latestLocation !== from) return;
      if (!matches || matches.some((match) => match.status === "error")) {
        setFailed(true);
        return;
      }
      await router.navigate({ ...target, replace: true, resetScroll: false });
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [router, term, searching, failed]);

  const { rows } = view;
  return (
    <Builders
      people={rows.people}
      total={rows.total}
      page={page}
      query={input}
      onQueryChange={(value) => {
        setFailed(false);
        setInput(value);
      }}
      searching={searching && !failed}
      pagination={
        failed ? (
          <div role="alert" className="mb-4 flex items-center gap-3 text-sm">
            Search failed.
            <Button
              variant="outline"
              className="h-11"
              onClick={() => setFailed(false)}
            >
              Try Again
            </Button>
          </div>
        ) : (
          <BuilderPages page={page} total={rows.total} query={query} />
        )
      }
    >
      {!searching && rows.nextOffset !== null && (
        <MoreBuilders
          key={page + ":" + query}
          query={query}
          offset={rows.nextOffset}
          onLoad={(next) => {
            const ids = new Set(rows.people.map((person) => person.id));
            const people = rows.people.concat(
              next.people.filter((person) => !ids.has(person.id)),
            );
            const combined = { ...next, people };
            scrolled.set(initial, { key, rows: combined });
            setView({ initial, rows: combined });
          }}
        />
      )}
    </Builders>
  );
}
