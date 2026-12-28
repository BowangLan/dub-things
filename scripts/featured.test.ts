import { expect, test } from "bun:test";
import { featureToday, addDays } from "../lib/feature-dates";
import {
  intervals,
  nextAvailable,
  positions,
  preview,
  rank,
  type Candidate,
  type Placement,
} from "../app/admin/featured/schedule";

const today = "2027-03-14";
const projects: Candidate[] = Array.from({ length: 12 }, (_, i) => ({
  id: String(i),
  name: String(i),
  updated: null,
  stars: null,
}));
const manual = (
  date: string,
  position: number,
  project: string,
): Placement => ({ date, position, project, request: null, source: "manual" });

test("Pacific dates roll over at local midnight and include daylight saving days", () => {
  expect(featureToday(new Date("2027-03-14T07:59:59Z"))).toBe("2027-03-13");
  expect(featureToday(new Date("2027-03-15T06:59:59Z"))).toBe(today);
  expect(addDays(today, 1)).toBe("2027-03-15");
  expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
});

test("recent changes rank ahead of stale popularity and stars break activity ties", () => {
  const ranked = rank(
    [
      { ...projects[0], stars: 5000, updated: "2024-01-01" },
      { ...projects[1], updated: today },
      { ...projects[2], updated: today, stars: 2 },
      projects[3],
    ],
    today,
  );
  expect(ranked.map((p) => p.id)).toEqual(["2", "1", "0", "3"]);
});

test("next available needs consecutive days in one position and avoids project duplicates", () => {
  const tomorrow = addDays(today, 1);
  const rows = positions.map((position, i) =>
    manual(i % 2 ? today : tomorrow, position, String(position)),
  );
  expect(nextAvailable({ today, projects, rows }, "0", 2)).toEqual({
    start: tomorrow,
    end: addDays(today, 2),
    position: 2,
    project: "0",
  });
  expect(nextAvailable({ today, projects, rows }, "1", 2)?.start).toBe(
    addDays(today, 2),
  );
});

test("auto-fill preserves occupied days, respects the gap and collapses only adjacent placements", () => {
  const rows = [
    manual(addDays(today, -1), 1, "0"),
    manual(addDays(today, 2), 1, "1"),
  ];
  const plan = preview(
    { today, projects, rows },
    {
      kind: "fill",
      start: today,
      end: addDays(today, 4),
      duration: 4,
      cooldown: 2,
      skip: ["2"],
    },
  );
  if (typeof plan === "string") throw new Error(plan);
  expect(plan.add.length).toBe(positions.length * 5 - 1);
  expect(
    plan.add.some((r) => r.project === "0" && r.date <= addDays(today, 1)),
  ).toBe(false);
  expect(plan.add.some((r) => r.project === "1")).toBe(false);
  expect(plan.add.some((r) => r.project === "2")).toBe(false);
  expect(
    plan.add.some((r) => r.position === 1 && r.date === addDays(today, 2)),
  ).toBe(false);
  expect(intervals(plan.add).find((r) => r.position === 1)?.end).toBe(
    addDays(today, 1),
  );
  expect(new Set(plan.add.map((r) => r.date + ":" + r.project)).size).toBe(
    plan.add.length,
  );
});
