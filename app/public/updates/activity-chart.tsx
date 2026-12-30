import { useState } from "react";
import { addDays } from "@/lib/feature-dates";
import type { ActivityStats, Period } from "@/lib/services/activity";
import { cn } from "@/lib/utils";

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const number = new Intl.NumberFormat("en-US");
const metrics = [
  ["total", "Commits", "daily"],
  ["unique", "Contributors", "dailyAuthors"],
  ["active", "Projects", "dailyProjects"],
] as const;

export function ActivityChart({
  stats,
  period,
}: {
  stats: ActivityStats;
  period: Period;
}) {
  const [metric, setMetric] = useState(0);
  const [selected, select] = useState<number | null>(null);
  const values = stats.windows[period];
  const [, label, series] = metrics[metric];
  const days = Array.from({ length: period }, (_, i) => {
    const date = addDays(stats.today, 1 - period + i);
    return {
      date: dateLabel.format(new Date(date)),
      count: stats[series][date] ?? 0,
    };
  });
  const peak = Math.max(...days.map((d) => d.count));
  const unit = Math.max(
    1,
    Math.floor(10 ** Math.floor(Math.log10(Math.max(1, peak / 4))) / 4),
  );
  const step = Math.max(1, Math.ceil(peak / 4 / unit)) * unit;
  const day = days[Math.min(selected ?? period - 1, period - 1)];
  const reading =
    day.date +
    " · " +
    number.format(day.count) +
    " " +
    (day.count === 1 ? label.slice(0, -1) : label).toLowerCase();
  const spacing =
    period === 90
      ? "gap-px sm:gap-0.5"
      : period === 30
        ? "gap-0.5 sm:gap-1.5"
        : "gap-3 sm:gap-6";
  const ticks =
    period === 7
      ? [0, 1, 2, 3, 4, 5, 6]
      : [0, 1, 2, 3, 4].map((i) => Math.round(((period - 1) * i) / 4));
  return (
    <>
      <div
        role="group"
        aria-label="Activity Metric"
        className="mt-4 grid grid-cols-3 border-y"
      >
        {metrics.map(([field, title], index) => {
          const diff = values[field] - values.previous[field];
          return (
            <button
              key={field}
              aria-pressed={metric === index}
              onClick={() => setMetric(index)}
              className="group -mb-px border-b-2 border-transparent py-3 text-left tabular-nums hover:text-primary aria-pressed:border-primary sm:py-4"
            >
              <span className="block text-xs font-medium text-muted-foreground group-aria-pressed:text-primary sm:text-sm">
                {title}
              </span>
              <span className="mt-0.5 flex flex-col items-baseline gap-x-2 sm:flex-row">
                <span className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  {number.format(values[field])}
                </span>
                <span
                  title={
                    number.format(values.previous[field]) +
                    " in the previous period"
                  }
                  className={cn(
                    "text-xs font-medium",
                    diff > 0 ? "text-success" : "text-muted-foreground",
                  )}
                >
                  {diff > 0 ? "+" : ""}
                  {number.format(diff)}
                  <span className="sr-only">
                    {" "}
                    Compared With Previous {period} Days
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Changes compared with the previous {period} days
      </p>
      <div className="relative mt-7 ml-9 h-36 sm:h-44">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="absolute w-full border-t border-dashed border-foreground/15"
            style={{ bottom: i * 25 + "%" }}
          >
            <span className="absolute right-full mr-2 -translate-y-1/2 text-[11px] text-muted-foreground tabular-nums">
              {number.format(step * i)}
            </span>
          </div>
        ))}
        <div
          className={cn(
            "absolute inset-0 flex items-end has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-primary",
            spacing,
          )}
        >
          {days.map(({ date, count }, index) => (
            <div
              key={date}
              className={cn(
                "min-h-0.5 flex-1 bg-primary",
                count === 0 && "bg-border",
                selected !== null && selected !== index && "opacity-40",
              )}
              style={{ height: (count / (step * 4)) * 100 + "%" }}
            />
          ))}
          <input
            type="range"
            min={0}
            max={period - 1}
            value={Math.min(selected ?? period - 1, period - 1)}
            aria-label={"Daily " + label}
            aria-valuetext={reading}
            onChange={(e) => select(e.target.valueAsNumber)}
            onFocus={() => select(selected ?? period - 1)}
            onBlur={() => select(null)}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              select(
                Math.max(
                  0,
                  Math.min(
                    period - 1,
                    Math.floor(((e.clientX - box.left) / box.width) * period),
                  ),
                ),
              );
            }}
            onPointerLeave={(e) => {
              if (!e.currentTarget.matches(":focus-visible")) select(null);
            }}
            className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
          />
          {selected !== null && (
            <span
              className="pointer-events-none absolute -top-4 bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background"
              style={{
                left: `clamp(4rem,${((selected + 0.5) / period) * 100}%,100% - 4rem)`,
                transform: "translateX(-50%)",
              }}
            >
              {reading}
            </span>
          )}
        </div>
      </div>
      <div
        className={cn(
          "mt-2 ml-9 grid text-xs whitespace-nowrap text-muted-foreground",
          spacing,
        )}
        style={{ gridTemplateColumns: `repeat(${period}, minmax(0,1fr))` }}
      >
        {ticks.map((index) => (
          <span
            key={index}
            style={{ gridColumnStart: index + 1 }}
            className={cn(
              "justify-self-center",
              index === 0 && "justify-self-start",
              index === period - 1 && "justify-self-end",
              period === 7 && "sm:justify-self-center",
              index !== 0 &&
                index !== period - 1 &&
                index !== Math.round((period - 1) / 2) &&
                "hidden sm:inline",
            )}
          >
            {days[index].date}
          </span>
        ))}
      </div>
    </>
  );
}
