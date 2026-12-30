import { ActivityYear } from "./activity-year";
import { useState } from "react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Link } from "@/components/shared/navigation/link";
import { addDays, featureToday } from "@/lib/feature-dates";
import { avatarUrl } from "./avatar";
import type { ActivityStats } from "@/lib/services/activity";
import { cn } from "@/lib/utils";

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const format = (n: number) => n.toLocaleString("en-US");

export function ActivitySidebar({ stats }: { stats: ActivityStats }) {
  const [period, setPeriod] = useState<7 | 30 | 90>(30);
  const [growthPeriod, setGrowthPeriod] = useState<7 | 30>(7);
  const growth = stats.growth[growthPeriod];
  const { total, active, unique, contributors, topProjects } =
    stats.windows[period];
  const days = Array.from({ length: period }, (_, i) => {
    const date = addDays(stats.today, i - period + 1);
    return { date, count: stats.daily[date] ?? 0 };
  });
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl">GitHub Activity</h2>
          <div className="flex gap-1" role="group" aria-label="Activity Period">
            {([7, 30, 90] as const).map((n) => (
              <button
                key={n}
                aria-label={`Past ${n} Days`}
                aria-pressed={period === n}
                onClick={() => {
                  select(null);
                  setPeriod(n);
                }}
                className="px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
              >
                {n}d
              </button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-sm text-prose">
          {format(total)} {total === 1 ? "commit" : "commits"} across {active}{" "}
          {active === 1 ? "project" : "projects"} · {unique}{" "}
          {unique === 1 ? "contributor" : "contributors"}
        </p>
        <div
          className={cn(
            "relative mt-5 flex h-24 items-end has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-primary",
            period === 90 ? "gap-px" : "gap-0.5 sm:gap-1",
          )}
        >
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
          <span>
            {stats.today === featureToday()
              ? "Today"
              : dateLabel.format(new Date(stats.today))}
          </span>
        </div>
      </section>
      <section>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2>Most Active Contributors</h2>
          <span className="text-xs text-muted-foreground">Commits</span>
        </div>
        <ol>
          {contributors.map(({ login, count, avatar }, i) => (
            <li key={login}>
              <ExternalLink
                href={"https://github.com/" + login}
                className="flex items-center gap-3 py-2.5 text-sm font-medium hover:text-primary"
              >
                <span className="w-4 text-center font-normal text-muted-foreground tabular-nums">
                  {i + 1}
                </span>
                <img
                  src={avatarUrl(avatar)}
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
            No commits linked to GitHub users in the past {period} days.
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
            No project commits in the past {period} days.
          </p>
        )}
      </section>
      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2>Trending By Stars</h2>
          <div
            role="group"
            aria-label="Star Growth Period"
            className="flex gap-1"
          >
            {([7, 30] as const).map((n) => (
              <button
                key={n}
                aria-label={`Star Growth Over ${n} Days`}
                aria-pressed={growthPeriod === n}
                onClick={() => setGrowthPeriod(n)}
                className="px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
              >
                {n}d
              </button>
            ))}
          </div>
        </div>
        {growth?.length ? (
          <ol>
            {growth.map((p, i) => (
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
                  <span className="ml-auto shrink-0 text-primary tabular-nums">
                    +{format(p.count)} <span className="sr-only">Stars</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">
            {growth === null
              ? `Collecting daily star counts for the ${growthPeriod}-day comparison.`
              : `No projects gained stars in the past ${growthPeriod} days.`}
          </p>
        )}
      </section>
      <ActivityYear stats={stats} />
    </aside>
  );
}
