import { expect, test } from "bun:test";
import { relativeDate } from "../app/(public)/_components/relative-date";

const now = new Date("2026-04-01T00:05:00Z");

test("listing dates use calendar days and preserve partial dates", () => {
  expect(relativeDate("2026-04-01", now)).toBe("today");
  expect(relativeDate("2026-03-31", now)).toBe("yesterday");
  expect(relativeDate("2026-04", now)).toBe("this month");
  expect(relativeDate("2025-12", now)).toBe("4 months ago");
  expect(relativeDate("2024", now)).toBe("2 years ago");
  expect(relativeDate("Unknown", now)).toBe("Unknown");
});

test("commit timestamps use elapsed time across midnight", () => {
  expect(relativeDate("2026-04-01T00:04:51Z", now)).toBe("just now");
  expect(relativeDate("2026-03-31T23:55:00Z", now)).toBe("10 minutes ago");
  expect(relativeDate("2026-03-31T21:00:00Z", now)).toBe("3 hours ago");
});
