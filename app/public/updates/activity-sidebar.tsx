import { useState } from "react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Link } from "@/components/shared/navigation/link";
import type { Activity } from "@/lib/services/activity";
import { cn } from "@/lib/utils";

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const format = (n: number) => n.toLocaleString("en-US");

export function ActivitySidebar({ stats }: { stats: Activity["stats"] }) {
  const { days, total, active, contributors, topProjects } = stats;
  const peak = Math.max(1, ...days.map((d) => d.count));
  const [selected, select] = useState<number | null>(null);
  const day = days[selected ?? days.length - 1];
  const label =
    dateLabel.format(new Date(day.date)) +
    " · " +
    format(day.count) +
    (day.count === 1 ? " commit" : " commits");
  return (
    <aside
      id="activity"
      aria-label="Activity And Rankings"
      className="frosted-glass min-w-0 scroll-mt-5 divide-y border px-4 sm:px-6 [&>section]:py-5"
    >
      <section>
        <h2 className="text-xl">Past 30 Days</h2>
        <p className="mt-1 text-sm text-prose">
          {format(total)} {total === 1 ? "commit" : "commits"} across {active}{" "}
          {active === 1 ? "project" : "projects"}
        </p>
        <div className="relative mt-5 flex h-24 items-end has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-primary gap-0.5 sm:gap-1">
          {days.map(({ date, count }, i) => (
            <div
              key={date}
              className={cn(
                "min-h-0.5 flex-1 bg-primary",
                !count && "bg-border",
                selected !== null && i !== selected && "opacity-40",
              )}
              style={{ height: (100 * count) / peak + "%" }}
            />
          ))}
          <input
            type="range"
            min={0}
            max={days.length - 1}
            value={selected ?? days.length - 1}
            aria-label="Daily Commits"
            aria-valuetext={label}
            onChange={(e) => select(e.target.valueAsNumber)}
            onFocus={() => select(selected ?? days.length - 1)}
            onBlur={() => select(null)}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              select(
                Math.max(
                  0,
                  Math.min(
                    days.length - 1,
                    Math.floor(
                      ((e.clientX - box.left) / box.width) * days.length,
                    ),
                  ),
                ),
              );
            }}
            onPointerLeave={(e) => {
              if (!e.currentTarget.matches(":focus-visible")) select(null);
            }}
            className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
          />
        </div>
        <div className="mt-2 flex justify-between gap-1 text-xs text-muted-foreground tabular-nums">
          <span>{dateLabel.format(new Date(days[0].date))}</span>
          <span className="font-medium text-primary">
            {selected !== null && label}
          </span>
          <span>Today</span>
        </div>
      </section>
      <section>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2>Most Active Contributors</h2>
          <span className="text-xs text-muted-foreground">Commits</span>
        </div>
        <ol>
          {contributors.map(([login, count], i) => (
            <li key={login}>
              <ExternalLink
                href={"https://github.com/" + login}
                className="flex items-center gap-3 py-2.5 text-sm font-medium hover:text-primary"
              >
                <span className="w-4 text-center font-normal text-muted-foreground tabular-nums">
                  {i + 1}
                </span>
                <img
                  src={"https://github.com/" + login + ".png?size=64"}
                  alt=""
                  width={28}
                  height={28}
                  className="rounded-full bg-muted"
                />
                <span className="wrap-anywhere">{login}</span>
                <span className="ml-auto tabular-nums">{format(count)}</span>
              </ExternalLink>
            </li>
          ))}
        </ol>
        {!contributors.length && (
          <p className="text-sm text-muted-foreground">
            No commits linked to GitHub users in the past 30 days.
          </p>
        )}
      </section>
      <section>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2>Most Active Projects</h2>
          <span className="text-xs text-muted-foreground">Commits</span>
        </div>
        <ol>
          {topProjects.map((p, i) => (
            <li key={p.id}>
              <Link
                href={"/projects/" + p.id}
                className="flex items-center gap-3 py-2.5 text-sm font-medium hover:text-primary"
              >
                <span className="w-4 text-center font-normal text-muted-foreground tabular-nums">
                  {i + 1}
                </span>
                <ProjectMark p={p} variant="bare" />
                <span className="wrap-anywhere">{p.name}</span>
                <span className="ml-auto tabular-nums">{format(p.count)}</span>
              </Link>
            </li>
          ))}
        </ol>
        {!topProjects.length && (
          <p className="text-sm text-muted-foreground">
            No project commits in the past 30 days.
          </p>
        )}
      </section>
    </aside>
  );
}
