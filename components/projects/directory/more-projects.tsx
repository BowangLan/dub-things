import { track } from "@/lib/analytics";
import { useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/controls/button";

export function MoreProjects({ page }: { page: number }) {
  const button = useRef<HTMLButtonElement>(null);
  const params = useSearchParams();
  const showMore = useCallback(
    (trigger: "button" | "scroll") => {
      const next = new URLSearchParams(window.location.search);
      // Ignore queued intersections after a filter or page change.
      if (next.toString() !== params.toString()) return;
      next.set("page", String(page + 1));
      window.history.replaceState(null, "", "?" + next);
      void track("directory_more", { page: page + 1, trigger });
    },
    [page, params],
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
