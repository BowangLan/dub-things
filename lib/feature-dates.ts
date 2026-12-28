const pacific = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function featureToday(now = new Date()) {
  return pacific.format(now);
}

// Do arithmetic on date labels in UTC so DST never adds or drops a day.
export function addDays(date: string, count: number) {
  return new Date(Date.parse(date) + count * 86400000)
    .toISOString()
    .slice(0, 10);
}
