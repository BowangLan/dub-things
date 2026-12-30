import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { builderPageSize } from "@/lib/builder-pagination";
import { cn } from "@/lib/utils";

export function BuilderPages({
  page,
  total,
  query,
}: {
  page: number;
  total: number;
  query: string;
}) {
  const last = Math.ceil(total / builderPageSize);
  if (last < 2) return null;
  const center = Math.max(3, Math.min(page, last - 2));
  const pages = [...new Set([1, center - 1, center, center + 1, last])].filter(
    (n) => n <= last,
  );
  return (
    <nav
      aria-label="Builder Pages"
      className="mb-4 flex flex-wrap items-center text-sm tabular-nums"
    >
      <span className="mr-2 text-muted-foreground max-[360px]:hidden">
        Page
      </span>
      {pages.map((n, index) => (
        <Fragment key={n}>
          {index > 0 && n > pages[index - 1] + 1 && (
            <span aria-hidden className="px-1 text-muted-foreground">
              …
            </span>
          )}
          <Link
            to="/builders"
            activeOptions={{ exact: true }}
            search={{ q: query || undefined, page: n === 1 ? undefined : n }}
            aria-label={`Page ${n}`}
            aria-current={page === n ? "page" : undefined}
            className={cn(
              "transition-link grid size-11 place-items-center",
              n === page
                ? "bg-accent font-semibold text-accent-foreground"
                : "hover:bg-accent",
            )}
          >
            {n}
          </Link>
        </Fragment>
      ))}
    </nav>
  );
}
