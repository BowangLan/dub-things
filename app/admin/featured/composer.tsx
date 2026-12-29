"use client";

import { useRouter } from "@tanstack/react-router";
import { useState, useTransition } from "react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/controls/button";
import { addDays } from "@/lib/feature-dates";
import {
  intervals,
  nextAvailable,
  positions,
  preview,
  type Interval,
  type Change,
} from "./schedule";
import type { FeatureData } from "./store";
import { save } from "./actions";

export type Selection =
  | { kind: "fill" }
  | { kind: "edit"; original: Interval }
  | { kind: "deny"; project: string; request: string }
  | {
      kind: "book";
      project?: string;
      request?: string;
      day?: string;
      position?: number;
    };

const field =
  "mt-1 block min-h-10 w-full min-w-0 border bg-background px-2 text-sm";
const pair = "grid gap-3 sm:grid-cols-2";
function numberField(
  title: string,
  value: number,
  set: (n: number) => void,
  min = 1,
) {
  return (
    <label>
      {title}
      <input
        className={field}
        type="number"
        min={min}
        max={366}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}

export function Composer({
  data,
  selection,
  close,
}: {
  data: FeatureData;
  selection: Selection;
  close: (message?: string, date?: string) => void;
}) {
  const router = useRouter();
  const { projects, today, rows } = data;
  const original = selection.kind === "edit" ? selection.original : undefined;
  const book = selection.kind === "book" ? selection : undefined;
  const fill = selection.kind === "fill";
  const deny = selection.kind === "deny";
  const [project, setProject] = useState(
    original?.project ?? (deny ? selection.project : book?.project) ?? "",
  );
  const [mode, setMode] = useState(
    fill
      ? "fill"
      : deny
        ? "deny"
        : original
          ? "edit"
          : book?.day
            ? "manual"
            : "next",
  );
  const [start, setStart] = useState(original?.start ?? book?.day ?? today);
  const [end, setEnd] = useState(
    original?.end ?? book?.day ?? addDays(today, fill ? 89 : 6),
  );
  const [position, setPosition] = useState(
    original?.position ?? book?.position ?? 1,
  );
  const [duration, setDuration] = useState(7);
  const [skip, setSkip] = useState<string[]>([]);
  const [cooldown, setCooldown] = useState(14);
  const [replace, setReplace] = useState("");
  const [error, setError] = useState("");
  const [pending, transition] = useTransition();
  const names = new Map(projects.map((p) => [p.id, p.name]));
  const runs = intervals(
    rows.filter((r) => r.date >= today && r.project !== project),
  );
  const selected = runs[Number(replace)];
  const target =
    mode === "next"
      ? nextAvailable(data, project, duration)
      : { start, end, position, project };
  const request = data.requests.find((r) => r.id === book?.request);
  let change: Change | undefined;
  if (fill) change = { kind: "fill", start, end, duration, cooldown, skip };
  else if (mode === "remove" && original) change = { kind: "remove", original };
  else if (
    !deny &&
    target &&
    project &&
    (mode !== "replace" || (replace && selected))
  ) {
    change = {
      kind: "book",
      target,
      request: book?.request ?? null,
      original: mode === "swap" ? undefined : original,
      replace:
        mode === "swap"
          ? original?.project
          : mode === "replace"
            ? selected.project
            : undefined,
    };
  }
  const result = change ? preview(data, change) : undefined;
  const plan = typeof result === "object" ? result : undefined;
  const title = fill
    ? "Auto-Fill Schedule"
    : deny
      ? "Deny Feature Request"
      : original
        ? "Edit Placement"
        : book?.request
          ? "Schedule Feature Request"
          : "Schedule Project";
  const confirm = deny
    ? "Confirm Denial"
    : mode === "remove"
      ? "Remove Placement"
      : book?.request
        ? "Accept And Schedule"
        : mode === "replace"
          ? "Confirm Replacement"
          : "Save Schedule";
  function submit() {
    const input = deny
      ? { deny: selection.request }
      : change && plan
        ? { change, expected: JSON.stringify(plan) }
        : undefined;
    if (!input) return;
    setError("");
    transition(async () => {
      const message = await save({ data: input });
      if (message) setError(message);
      else {
        await router.invalidate();
        close(deny ? "Request denied." : "Schedule saved.", plan?.add[0]?.date);
      }
    });
  }
  function range(r: Interval) {
    return (
      names.get(r.project) +
      " · Slot " +
      r.position +
      " · " +
      r.start +
      (r.end !== r.start ? " – " + r.end : "")
    );
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-[101] max-h-[90dvh] w-[94%] max-w-xl -translate-1/2 space-y-5 overflow-auto border bg-card p-5 text-sm shadow-xl sm:p-7">
          <Dialog.Title className="text-xl font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="text-muted-foreground">
            {deny
              ? "Deny the request for " + names.get(project) + "?"
              : fill
                ? "Fill open days in rank order, rotating through eligible projects before repeating. Existing bookings stay in place."
                : original
                  ? range(original)
                  : "Dates include both endpoints and use Pacific time."}
          </Dialog.Description>
          {request && (
            <p className="wrap-anywhere">
              <strong>{request.team}</strong> ·{" "}
              {request.message || "No pitch supplied."}
            </p>
          )}
          <fieldset disabled={pending} className="min-w-0 space-y-4">
            {!fill && !deny && (
              <>
                {book?.request || (original && mode !== "swap") ? (
                  <strong>{names.get(project)}</strong>
                ) : (
                  <label className="block">
                    Project
                    <select
                      className={field}
                      value={project}
                      onChange={(e) => {
                        setProject(e.target.value);
                        setReplace("");
                      }}
                    >
                      <option value="">Select Project</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.id})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="block">
                  Placement
                  <select
                    className={field}
                    value={mode}
                    onChange={(e) => {
                      const next = e.target.value;
                      setMode(next);
                      if (original) {
                        setProject(next === "swap" ? "" : original.project);
                        setStart(original.start);
                        setEnd(original.end);
                        setPosition(original.position);
                      }
                    }}
                  >
                    {original ? (
                      <>
                        <option value="edit">Move Or Resize</option>
                        <option value="swap">Replace Project</option>
                        <option value="remove">Remove Placement</option>
                      </>
                    ) : (
                      <>
                        <option value="next">Next Available Slot</option>
                        <option value="manual">Choose Dates And Slot</option>
                        <option value="replace">
                          Replace Existing Placement
                        </option>
                      </>
                    )}
                  </select>
                </label>
                {mode === "replace" && (
                  <label className="block">
                    Placement To Replace
                    <select
                      className={field}
                      value={replace}
                      onChange={(e) => {
                        const value = e.target.value;
                        setReplace(value);
                        if (value) {
                          const r = runs[Number(value)];
                          setStart(r.start);
                          setEnd(r.end);
                          setPosition(r.position);
                        }
                      }}
                    >
                      <option value="">
                        {runs.length
                          ? "Select Placement"
                          : "No Upcoming Placements"}
                      </option>
                      {runs.map((r, i) => (
                        <option value={i} key={i}>
                          {range(r)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </>
            )}
            {["manual", "edit", "fill", "swap"].includes(mode) ||
            (mode === "replace" && replace !== "") ? (
              <div className={pair}>
                <label>
                  Start Date
                  <input
                    className={field}
                    type="date"
                    min={today}
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </label>
                <label>
                  End Date
                  <input
                    className={field}
                    type="date"
                    min={start}
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </label>
              </div>
            ) : null}
            {["manual", "edit"].includes(mode) && (
              <label className="block">
                Slot
                <select
                  value={position}
                  onChange={(e) => setPosition(Number(e.target.value))}
                  className={field}
                >
                  {positions.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
            )}
            {(fill || mode === "next") && (
              <div className={pair}>
                {numberField(
                  fill ? "Days Per Rotation" : "Duration In Days",
                  duration,
                  setDuration,
                )}
                {fill &&
                  numberField(
                    "Minimum Days Between Features",
                    cooldown,
                    setCooldown,
                    0,
                  )}
              </div>
            )}
            {fill && skip.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {skip.map((id) => (
                  <Button
                    key={id}
                    size="sm"
                    variant="outline"
                    onClick={() => setSkip(skip.filter((p) => p !== id))}
                  >
                    Restore {names.get(id)}
                  </Button>
                ))}
              </div>
            )}
            {plan && (
              <div className="space-y-2 bg-accent p-3 text-xs text-accent-foreground">
                <h3 className="font-semibold">Preview</h3>
                {intervals(plan.remove).map((r) => (
                  <p key={range(r)} className="text-destructive">
                    Remove {range(r)}
                  </p>
                ))}
                {plan.add.length > 0 && (
                  <ul className="max-h-48 space-y-2 overflow-auto">
                    {intervals(plan.add).map((r) => (
                      <li
                        key={range(r)}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="wrap-anywhere">{range(r)}</span>
                        {fill && (
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={"Skip " + names.get(r.project)}
                            onClick={() => setSkip([...skip, r.project])}
                          >
                            Skip
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {!plan.add.length && !plan.remove.length && (
                  <p>
                    No eligible openings. Check the dates or reduce the gap
                    between features.
                  </p>
                )}
              </div>
            )}
            {typeof result === "string" && (
              <p role="alert" className="text-destructive">
                {result}
              </p>
            )}
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Dialog.Close asChild>
                <Button variant="outline">Cancel</Button>
              </Dialog.Close>
              <Button
                variant={deny || mode === "remove" ? "destructive" : "default"}
                disabled={!deny && !plan?.add.length && !plan?.remove.length}
                onClick={submit}
              >
                {pending ? "Saving…" : confirm}
              </Button>
            </div>
          </fieldset>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
