import { useState } from "react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { Link } from "@/components/shared/navigation/link";
import type { ActivityStats, Period } from "@/lib/services/activity";
import { ActivityChart } from "./activity-chart";
import { Rankings } from "./rankings";
import { ActivityYear } from "./activity-year";

const format = (n: number) => n.toLocaleString("en-US");

export function GlobalActivity({ stats }: { stats: ActivityStats }) {
  const [period, setPeriod] = useState<Period>(30);
  const [growthPeriod, setGrowthPeriod] = useState<7 | 30>(7);
  const growth = stats.growth[growthPeriod];
  return (
    <section
      aria-label="Global Activity And Rankings"
      className="min-w-0 space-y-10"
    >
      <section aria-label="Global Activity">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl">Global Activity</h2>
          <div role="group" aria-label="Activity Period" className="flex gap-1">
            {([7, 30, 90] as const).map((n) => (
              <button
                key={n}
                aria-label={`Past ${n} Days`}
                aria-pressed={period === n}
                onClick={() => setPeriod(n)}
                className="px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground sm:px-3 sm:text-sm"
              >
                {n}
                <span className="sm:hidden">d</span>
                <span className="hidden sm:inline"> Days</span>
              </button>
            ))}
          </div>
        </div>
        <ActivityChart stats={stats} period={period} />
      </section>
      <Rankings stats={stats} period={period} />
      <ActivityYear stats={stats} />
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
    </section>
  );
}
