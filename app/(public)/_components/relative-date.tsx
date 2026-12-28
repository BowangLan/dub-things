const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const day = 86_400_000;
const units = [
  ["year", 365 * day],
  ["month", 30 * day],
  ["week", 7 * day],
  ["hour", 3_600_000],
  ["minute", 60_000],
] as const;

export function relativeDate(value: string, now = new Date()) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;

  // A partial listing date should never imply a particular day.
  const years = date.getUTCFullYear() - now.getUTCFullYear();
  if (value.length === 4) return relative.format(years, "year");
  if (value.length === 7) {
    const months = years * 12 + date.getUTCMonth() - now.getUTCMonth();
    return Math.abs(months) < 12
      ? relative.format(months, "month")
      : relative.format(Math.trunc(months / 12), "year");
  }

  // Compare listing dates to UTC midnight and commits to the current instant.
  const today = Math.floor(now.getTime() / day) * day;
  const delta = date.getTime() - (value.length === 10 ? today : now.getTime());
  const days = Math.trunc(delta / day);
  if (Math.abs(days) <= 14 && (days !== 0 || value.length === 10)) {
    return relative.format(days, "day");
  }
  for (const [unit, size] of units) {
    if (Math.abs(delta) >= size) {
      return relative.format(Math.trunc(delta / size), unit);
    }
  }
  return "just now";
}

export function RelativeDate({ value }: { value: string }) {
  return (
    <time
      dateTime={value}
      title={value}
      className="shrink-0 text-xs text-muted-foreground tabular-nums"
    >
      {relativeDate(value)}
    </time>
  );
}
