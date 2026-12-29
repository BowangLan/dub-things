import type { DashboardData } from "@/lib/db/dashboard";
import { addDays } from "@/lib/feature-dates";

const format = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function dates(json: string) {
  const days: string[] = JSON.parse(json);
  const ranges: { start: string; end: string }[] = [];
  for (const day of days.sort()) {
    const last = ranges.at(-1);
    if (last && addDays(last.end, 1) === day) last.end = day;
    else ranges.push({ start: day, end: day });
  }
  return ranges
    .map(({ start, end }) => format.formatRange(new Date(start), new Date(end)))
    .join(", ");
}

type Request = DashboardData["requests"][number];

export function placementStatus(request: Request) {
  switch (request.status) {
    case "accepted":
      return "Approved · " + (dates(request.dates) || "No Dates Scheduled");
    case "pending":
      return "Pending Review";
    case "denied":
      return "Declined";
    case "withdrawn":
      return "Withdrawn";
  }
}
