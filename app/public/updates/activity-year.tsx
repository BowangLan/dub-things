import { memo, useState } from "react";
import { addDays } from "@/lib/feature-dates";
import type { ActivityStats } from "@/lib/services/activity";

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const colors = [
  "fill-muted",
  "fill-primary/25",
  "fill-primary/50",
  "fill-primary/75",
  "fill-primary",
];

export const ActivityYear = memo(function ActivityYear({
  stats,
  title = "Past Year",
}: {
  stats: Pick<ActivityStats, "today" | "daily">;
  title?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const start = addDays(stats.today, -364);
  const offset = new Date(start).getUTCDay();
  // Five SVG paths keep a full year of cells out of the DOM.
  const paths = colors.map(() => "");
  let total = 0;
  let active = 0;
  let streak = 0;
  let longest = 0;
  let peak = 0;
  let busiest = start;
  for (let i = 0; i < 365; i++) {
    const date = addDays(start, i);
    const n = stats.daily[date] ?? 0;
    if (n) active++;
    streak = n ? streak + 1 : 0;
    longest = Math.max(longest, streak);
    if (n > peak) {
      peak = n;
      busiest = date;
    }
    total += n;
    const index = n >= 40 ? 4 : n >= 15 ? 3 : n >= 5 ? 2 : n ? 1 : 0;
    const pos = offset + i;
    paths[index] += `M${Math.floor(pos / 7) * 7} ${(pos % 7) * 7}h6v6h-6z`;
  }
  const day = hover === null ? null : addDays(start, hover);
  const count = day ? (stats.daily[day] ?? 0) : 0;
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl">{title}</h2>
        <span className="text-sm text-muted-foreground">
          {total.toLocaleString("en-US")} {total === 1 ? "commit" : "commits"}{" "}
          in 365 days
        </span>
      </div>
      <svg
        viewBox="0 0 371 49"
        role="img"
        aria-label="Daily Commits Over The Past Year"
        className="w-full"
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const i =
            Math.floor(((e.clientX - box.left) * 53) / box.width) * 7 +
            Math.floor(((e.clientY - box.top) * 7) / box.height) -
            offset;
          setHover(i >= 0 && i < 365 ? i : null);
        }}
      >
        {paths.map((d, i) => (
          <path key={colors[i]} className={colors[i]} d={d} />
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>{dateLabel.format(new Date(start))}</span>
        {day && (
          <span className="text-primary">
            {dateLabel.format(new Date(day))} · {count}{" "}
            {count === 1 ? "commit" : "commits"}
          </span>
        )}
        <span>{dateLabel.format(new Date(stats.today))}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {["0", "1–4", "5–14", "15–39", "40+"].map((range, i) => (
          <span key={range} className="flex items-center gap-1.5">
            <svg width="10" height="10" aria-hidden>
              <rect width="10" height="10" className={colors[i]} />
            </svg>
            {range}
          </span>
        ))}
        <span>Commits Per Day</span>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-2 border-t pt-4">
        {[
          ["Active Days", active.toLocaleString("en-US")],
          ["Longest Streak", longest + (longest === 1 ? " day" : " days")],
          ["Busiest Day", peak ? dateLabel.format(new Date(busiest)) : "—"],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground sm:text-sm">
              {label}
            </dt>
            <dd className="mt-1 text-lg font-semibold tracking-tight tabular-nums sm:text-xl">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
});
