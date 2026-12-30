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
}: {
  stats: ActivityStats;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const start = addDays(stats.today, -364);
  const offset = new Date(start).getUTCDay();
  // Five SVG paths keep a full year of cells out of the DOM.
  const paths = colors.map(() => "");
  let total = 0;
  for (let i = 0; i < 365; i++) {
    const n = stats.daily[addDays(start, i)] ?? 0;
    total += n;
    const index = n >= 40 ? 4 : n >= 15 ? 3 : n >= 5 ? 2 : n ? 1 : 0;
    const pos = offset + i;
    paths[index] += `M${Math.floor(pos / 7) * 7} ${(pos % 7) * 7}h6v6h-6z`;
  }
  const day = hover === null ? null : addDays(start, hover);
  const count = day ? (stats.daily[day] ?? 0) : 0;
  return (
    <section>
      <h2>Past Year</h2>
      <p className="mt-1 mb-4 text-sm text-prose">
        {total.toLocaleString("en-US")} commits in 365 days
      </p>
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
    </section>
  );
});
