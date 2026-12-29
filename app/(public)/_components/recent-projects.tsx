import { Link } from "@/components/shared/navigation/link";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { newestFirst } from "@/components/projects/project-order";
import type { Summary } from "@/lib/services/projects";
import { ListHeading } from "./list-heading";
import { RelativeDate } from "./relative-date";

export function RecentProjects({ projects }: { projects: Summary[] }) {
  const recent = [...projects].sort(newestFirst).slice(0, 5);
  return (
    <section aria-label="Recent Projects">
      <ListHeading title="Recent Projects" sort="Newest" />
      <div className="divide-y">
        {recent.map((p) => (
          <Link
            key={p.id}
            analytics={["project_open", { project: p.id, source: "recent" }]}
            href={"/projects/" + p.id}
            prefetch="intent"
            className="group flex items-start gap-3 py-3.5"
          >
            <ProjectMark p={p} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[15px]/5 font-semibold tracking-tight wrap-anywhere group-hover:text-primary">
                  {p.name}
                </h3>
                <RelativeDate value={p.date_shown} />
              </div>
              <p className="text-xs/5 wrap-anywhere text-description">
                {p.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
