import Link from "next/link";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { newestFirst } from "@/components/projects/project-order";
import type { Summary } from "@/lib/services/projects";
import { ListHeading } from "./list-heading";

const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function RecentProjects({ projects }: { projects: Summary[] }) {
  const recent = [...projects].sort(newestFirst).slice(0, 5);
  return (
    <section aria-label="Recent Projects">
      <ListHeading title="Recent Projects" sort="Newest" />
      <div className="divide-y">
        {recent.map((p) => (
          <Link
            key={p.id}
            href={"/projects/" + p.id}
            prefetch={false}
            className="group flex items-start gap-3 py-4"
          >
            <ProjectMark p={p} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-semibold tracking-tight wrap-anywhere group-hover:text-primary">
                  {p.name}
                </h3>
                <time
                  dateTime={p.date_shown}
                  className="shrink-0 text-xs text-muted-foreground"
                >
                  {p.date_shown.length === 10 &&
                  Number.isFinite(Date.parse(p.date_shown))
                    ? date.format(Date.parse(p.date_shown))
                    : p.date_shown}
                </time>
              </div>
              <p className="mt-1 text-sm/5.5 wrap-anywhere text-description">
                {p.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
