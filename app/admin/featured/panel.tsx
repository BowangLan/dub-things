"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/controls/button";
import { Link } from "@/components/shared/navigation/link";
import { addDays } from "@/lib/feature-dates";
import { intervals, positions, type Interval } from "./schedule";
import type { FeatureData } from "./store";
import { Composer, type Selection } from "./composer";

const dateLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
});
const monthLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});
const row = "flex flex-wrap items-center gap-3 border-b p-4 last:border-0";
const muted = "text-xs text-muted-foreground";

export function FeaturePanel({ data }: { data: FeatureData }) {
  const { today, projects, rows, requests } = data;
  const [view, setView] = useState("Schedule");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [search, setSearch] = useState("");
  const [selection, select] = useState<Selection | null>(null);
  const [status, setStatus] = useState("");
  const pending = requests.filter((r) => r.status === "pending");
  const names = new Map(projects.map((p) => [p.id, p.name]));
  const runs = intervals(rows);
  const filtered = projects.filter((p) =>
    (p.name + " " + p.id).toLowerCase().includes(search.trim().toLowerCase()),
  );
  const days: string[] = [];
  for (let day = month + "-01"; day.startsWith(month); day = addDays(day, 1))
    days.push(day);
  function shift(n: number) {
    const date = new Date(month + "-01");
    date.setUTCMonth(date.getUTCMonth() + n);
    setMonth(date.toISOString().slice(0, 7));
  }
  function projectLink(id: string) {
    return (
      <Link
        href={"/projects/" + encodeURIComponent(id)}
        className="font-semibold hover:text-primary"
      >
        {names.get(id)}
      </Link>
    );
  }
  function open(original: Interval) {
    select({
      kind: "edit",
      original: {
        ...original,
        start: original.start < today ? today : original.start,
      },
    });
  }
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1">
          {["Schedule", "Requests", "Recommendations"].map((tab) => (
            <Button
              key={tab}
              variant={view === tab ? "secondary" : "ghost"}
              aria-pressed={tab === view}
              onClick={() => setView(tab)}
            >
              {tab}
              {tab === "Requests" && " (" + pending.length + ")"}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => select({ kind: "fill" })}>
            <Sparkles />
            Auto-Fill
          </Button>
          <Button onClick={() => select({ kind: "book" })}>
            <Plus />
            Schedule Project
          </Button>
        </div>
      </div>
      {status && (
        <p role="status" className="text-success">
          {status}
        </p>
      )}
      {view === "Schedule" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous Month"
              disabled={month === "0001-01"}
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </Button>
            <h2 className="min-w-36 text-center">
              {monthLabel.format(Date.parse(month + "-01"))}
            </h2>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next Month"
              disabled={month === "9998-12"}
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </Button>
            <Button variant="ghost" onClick={() => setMonth(today.slice(0, 7))}>
              Today
            </Button>
            <span className={muted + " ml-auto"}>Pacific Time</span>
          </div>
          <table className="w-full table-fixed border bg-card text-left text-xs sm:text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="w-20 px-2 py-3 sm:w-28">Date</th>
                {positions.map((p) => (
                  <th className="border-l px-2" key={p}>
                    Slot {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((day, index) => (
                <tr key={day} className="border-t">
                  <th
                    scope="row"
                    className={
                      "px-2 py-2 font-medium tabular-nums " +
                      (day === today
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground")
                    }
                  >
                    {dateLabel.format(Date.parse(day))}
                  </th>
                  {positions.map((position) => {
                    const run = runs.find(
                      (r) =>
                        r.position === position &&
                        r.start <= day &&
                        r.end >= day,
                    );
                    if (run && run.start < day && index > 0) return null;
                    const end =
                      run && run.end < days.at(-1)! ? run.end : days.at(-1)!;
                    return (
                      <td
                        key={position}
                        className={
                          "border-l p-0 align-top " + (run ? "bg-accent" : "")
                        }
                        rowSpan={run ? days.indexOf(end) - index + 1 : 1}
                      >
                        {run ? (
                          <button
                            disabled={run.end < today}
                            onClick={() => open(run)}
                            className="sticky top-[var(--nav-height)] block w-full bg-accent px-2 py-2 text-left font-medium wrap-anywhere text-accent-foreground hover:underline disabled:opacity-60"
                          >
                            {names.get(run.project)}
                            {run.end > run.start && (
                              <span className="mt-1 block text-xs font-normal">
                                Through {run.end}
                              </span>
                            )}
                          </button>
                        ) : (
                          day >= today && (
                            <button
                              className="flex w-full justify-center py-2 text-muted-foreground hover:bg-accent hover:text-primary"
                              aria-label={
                                "Schedule " + day + " Slot " + position
                              }
                              onClick={() =>
                                select({ kind: "book", day, position })
                              }
                            >
                              <Plus size={16} />
                            </button>
                          )
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : view === "Requests" ? (
        <div className="border bg-card">
          {!pending.length && (
            <p className="p-4">No pending feature requests.</p>
          )}
          {[...pending, ...requests.filter((r) => r.status !== "pending")].map(
            (r) => {
              const booked = rows.filter((row) => row.request === r.id);
              return (
                <div key={r.id} className={row}>
                  <div className="min-w-0 flex-1 basis-56 space-y-1 wrap-anywhere">
                    {projectLink(r.project)}
                    <p className={muted}>
                      {r.team} ·{" "}
                      {new Date(r.created * 1000).toISOString().slice(0, 10)}
                    </p>
                    {r.message && (
                      <p className="whitespace-pre-wrap">{r.message}</p>
                    )}
                  </div>
                  {r.status === "pending" ? (
                    <>
                      <Button
                        variant="outline"
                        onClick={() =>
                          select({
                            kind: "deny",
                            request: r.id,
                            project: r.project,
                          })
                        }
                      >
                        Deny
                      </Button>
                      <Button
                        onClick={() =>
                          select({
                            kind: "book",
                            request: r.id,
                            project: r.project,
                          })
                        }
                      >
                        Accept
                      </Button>
                    </>
                  ) : (
                    <span className={muted}>
                      {r.status === "accepted"
                        ? "Accepted · " +
                          (booked.length
                            ? booked.length +
                              (booked.length === 1 ? " Day" : " Days")
                            : "Unscheduled")
                        : r.status === "denied"
                          ? "Denied"
                          : "Withdrawn"}
                    </span>
                  )}
                </div>
              );
            },
          )}
        </div>
      ) : (
        <>
          <input
            type="search"
            className="w-full border bg-card p-3"
            aria-label="Find A Project"
            placeholder="Find a project by name or ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="border bg-card">
            {!filtered.length && <p className="p-4">No matching projects.</p>}
            {filtered.map((p) => {
              const past = rows.findLast(
                (r) => r.project === p.id && r.date < today,
              );
              const next = rows.find(
                (r) => r.project === p.id && r.date >= today,
              );
              const request = pending.find((r) => r.project === p.id);
              return (
                <div key={p.id} className={row}>
                  <div className="mr-auto space-y-1">
                    {projectLink(p.id)}
                    <p className={muted}>
                      {p.updated
                        ? "Updated " + p.updated.slice(0, 10)
                        : "No activity recorded"}
                      {p.stars !== null && " · " + p.stars + " GitHub stars"}
                    </p>
                    <p className={muted}>
                      {past ? "Last featured " + past.date : "No past features"}
                      {next && " · Scheduled " + next.date}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() =>
                      select({
                        kind: "book",
                        project: p.id,
                        request: request?.id,
                      })
                    }
                  >
                    {request ? "Schedule Request" : "Schedule"}
                  </Button>
                </div>
              );
            })}
          </div>
        </>
      )}
      {selection && (
        <Composer
          data={data}
          selection={selection}
          close={(message, day) => {
            select(null);
            if (message) setStatus(message);
            if (day) {
              setMonth(day.slice(0, 7));
              setView("Schedule");
            }
          }}
        />
      )}
    </section>
  );
}
