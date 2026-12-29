import { useFilters } from "./change-filter";
import { track } from "@/lib/analytics";
import { useCallback, useEffect, useRef } from "react";
import { useLocation } from "@tanstack/react-router";
import { Button } from "@/components/ui/controls/button";

export function MoreProjects({ page }: { page: number }) {
  const { replaceParams } = useFilters();
  const button = useRef<HTMLButtonElement>(null);
  const search = useLocation({ select: (l) => l.searchStr });
  const showMore = useCallback(
    (trigger: "button" | "scroll") => {
      const next = new URLSearchParams(window.location.search);
      // Ignore queued intersections after a filter or page change.
      if (next.toString() !== new URLSearchParams(search).toString()) return;
      next.set("page", String(page + 1));
      replaceParams(next);
      void track("directory_more", { page: page + 1, trigger });
    },
    [page, search, replaceParams],
  );

  useEffect(() => {
    if (!button.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) showMore("scroll");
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
      onClick={() => showMore("button")}
    >
      Show More Projects
    </Button>
  );
}
