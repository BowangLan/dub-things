import { addDays } from "@/lib/feature-dates";

export const MAX_FEATURED_PROJECTS = 3;
export const positions = Array.from(
  { length: MAX_FEATURED_PROJECTS },
  (_, i) => i + 1,
);

export type Candidate = {
  id: string;
  name: string;
  updated: string | null;
  stars: number | null;
};
export type Placement = {
  date: string;
  position: number;
  project: string;
  request: string | null;
  source: "auto" | "request" | "manual";
};
export type Interval = {
  start: string;
  end: string;
  position: number;
  project: string;
};
export type Schedule = {
  today: string;
  projects: Candidate[];
  rows: Placement[];
};
export type Change =
  | {
      kind: "fill";
      start: string;
      end: string;
      duration: number;
      cooldown: number;
      skip?: string[];
    }
  | { kind: "remove"; original: Interval }
  | {
      kind: "book";
      target: Interval;
      request: string | null;
      original?: Interval;
      replace?: string;
    };
export type Plan = { remove: Placement[]; add: Placement[] };

export function rank(projects: Candidate[], today: string) {
  const score = (p: Candidate) => {
    const age = p.updated
      ? Math.max(0, Date.parse(today) - Date.parse(p.updated)) / 86400000
      : Infinity;
    const activity = Number.isFinite(age) ? 1 / (1 + age / 30) : 0;
    const popularity = Math.min(
      1,
      Math.log10(1 + Math.max(0, p.stars ?? 0)) / 3,
    );
    return activity * 0.7 + popularity * 0.3;
  };
  return projects
    .slice()
    .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id, "en"));
}

export function intervals(rows: Placement[]) {
  const result: Interval[] = [];
  for (const row of rows
    .slice()
    .sort((a, b) => a.position - b.position || a.date.localeCompare(b.date))) {
    const last = result.at(-1);
    if (
      last &&
      row.position === last.position &&
      row.project === last.project &&
      row.date === addDays(last.end, 1)
    )
      last.end = row.date;
    else
      result.push({
        start: row.date,
        end: row.date,
        position: row.position,
        project: row.project,
      });
  }
  return result.sort(
    (a, b) => a.start.localeCompare(b.start) || a.position - b.position,
  );
}

function length(start: string, end: string) {
  return (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
}

export function nextAvailable(
  { rows, today }: Schedule,
  project: string,
  duration: number,
) {
  if (!Number.isInteger(duration) || duration < 1 || duration > 366) return;
  const occupied = new Set(rows.map((r) => r.date + ":" + r.position));
  const taken = new Set(
    rows.filter((r) => r.project === project).map((r) => r.date),
  );
  const runs = positions.map(() => 0);
  const last = rows.reduce((date, r) => (date > r.date ? date : r.date), today);
  const stop = last > "9998-12-31" ? "9999-12-31" : addDays(last, duration);
  for (let day = today; day <= stop; day = addDays(day, 1)) {
    for (const position of positions) {
      const i = position - 1;
      runs[i] =
        taken.has(day) || occupied.has(day + ":" + position) ? 0 : runs[i] + 1;
      if (runs[i] === duration)
        return {
          start: addDays(day, 1 - duration),
          end: day,
          position,
          project,
        };
    }
  }
}

function fill(
  { projects, rows }: Schedule,
  change: Extract<Change, { kind: "fill" }>,
): Plan {
  const { start, end, duration, cooldown } = change;
  const occupied = new Set(rows.map((r) => r.date + ":" + r.position));
  const dates = new Map<string, string[]>();
  function record(r: Placement) {
    const days = dates.get(r.project) ?? [];
    days.push(r.date);
    dates.set(r.project, days);
  }
  rows.forEach(record);
  const add: Placement[] = [];
  // Work chronologically, limiting each run to the next existing placement.
  const freeFrom = positions.map(() => start);
  const used = new Map<string, string>();
  const eligible = projects.filter((p) => !change.skip?.includes(p.id));
  for (let day = start; day <= end; day = addDays(day, 1)) {
    for (const position of positions) {
      if (day < freeFrom[position - 1] || occupied.has(day + ":" + position))
        continue;
      let last = day;
      while (
        last < end &&
        length(day, last) < duration &&
        !occupied.has(addDays(last, 1) + ":" + position)
      )
        last = addDays(last, 1);
      const from = addDays(day, -cooldown),
        to = addDays(last, cooldown);
      let pick: Candidate | undefined;
      for (const p of eligible) {
        if (dates.get(p.id)?.some((d) => d >= from && d <= to)) continue;
        if (!pick || (used.get(p.id) ?? "") < (used.get(pick.id) ?? ""))
          pick = p;
        if (!used.has(p.id)) break;
      }
      if (!pick) continue;
      for (let date = day; date <= last; date = addDays(date, 1)) {
        const row: Placement = {
          date,
          position,
          project: pick.id,
          source: "auto",
          request: null,
        };
        add.push(row);
        record(row);
      }
      used.set(pick.id, last);
      freeFrom[position - 1] = addDays(last, 1);
    }
  }
  return { add, remove: [] };
}

export function preview(data: Schedule, change: Change): Plan | string {
  const { today, rows, projects } = data;
  function valid(start: string, end: string) {
    return (
      start >= today &&
      end <= "9998-12-31" &&
      length(start, end) >= 1 &&
      length(start, end) <= 366
    );
  }
  const invalid =
    "Choose a date range of up to 366 days starting today or later.";
  if (change.kind === "fill") {
    if (!valid(change.start, change.end)) return invalid;
    if (
      !Number.isInteger(change.duration) ||
      change.duration < 1 ||
      change.duration > 366 ||
      !Number.isInteger(change.cooldown) ||
      change.cooldown < 0 ||
      change.cooldown > 366
    )
      return "Check the rotation length and minimum gap.";
    return fill(data, change);
  }
  const original = change.original;
  const remove: Placement[] = [];
  if (original) {
    if (!valid(original.start, original.end)) return invalid;
    remove.push(
      ...rows.filter(
        (r) =>
          r.date >= original.start &&
          r.date <= original.end &&
          r.position === original.position &&
          r.project === original.project,
      ),
    );
    if (remove.length !== length(original.start, original.end))
      return "The original booking changed. Refresh the schedule.";
  }
  if (change.kind === "remove") return { remove, add: [] };
  const { start, end, position, project } = change.target;
  if (!valid(start, end) || !positions.includes(position)) return invalid;
  if (!projects.some((p) => p.id === project))
    return "Choose a published project.";
  if (
    original &&
    (original.project !== project || change.request || change.replace)
  )
    return "Edit one project at a time.";
  const remaining = rows.filter(
    (r) => !remove.includes(r) && r.date >= start && r.date <= end,
  );
  if (remaining.some((r) => r.project === project))
    return "This project already appears on one of these days.";
  const conflicts = remaining.filter((r) => r.position === position);
  if (change.replace) {
    if (
      conflicts.length !== length(start, end) ||
      conflicts.some((r) => r.project !== change.replace)
    )
      return "Select dates within the placement you want to replace.";
    remove.push(...conflicts);
  } else if (conflicts.length)
    return "That slot is occupied. Choose another slot or select a placement to replace.";
  const add: Placement[] = [];
  for (let date = start; date <= end; date = addDays(date, 1)) {
    const prior = original
      ? remove[Math.min(add.length, remove.length - 1)]
      : undefined;
    add.push({
      date,
      position,
      project,
      request: prior?.request ?? change.request,
      source: prior?.source ?? (change.request ? "request" : "manual"),
    });
  }
  return { remove, add };
}
