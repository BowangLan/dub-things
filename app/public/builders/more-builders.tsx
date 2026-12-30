import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/controls/button";
import { loadPage, type BuilderPage } from "./pages";

export function MoreBuilders({
  query,
  offset,
  onLoad,
}: {
  query: string;
  offset: number;
  onLoad: (page: BuilderPage) => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  const load = useCallback(async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setStatus("loading");
    try {
      const next = await loadPage({
        data: { query, offset },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      onLoad(next);
      setStatus("idle");
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    } finally {
      request.current = null;
    }
  }, [query, offset, onLoad]);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (
      status !== "idle" ||
      !button.current ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void load();
      },
      { rootMargin: "0px 0px 240px" },
    );
    observer.observe(button.current);
    return () => observer.disconnect();
  }, [load, status]);

  return (
    <div className="mt-7 text-center" role="status">
      {status === "error" && (
        <p className="mb-2 text-sm">Couldn’t load more builders.</p>
      )}
      <Button
        ref={button}
        variant="outline"
        className="h-11 px-5"
        disabled={status === "loading"}
        onClick={load}
      >
        {status === "loading"
          ? "Loading…"
          : status === "error"
            ? "Try Again"
            : "Show More Builders"}
      </Button>
    </div>
  );
}
