import "./import.mjs";
import { test } from "bun:test";
import assert from "node:assert/strict";
import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import {
  listProjects,
  getProject,
  getBuilder,
  listBuilders,
} from "../lib/services/projects";
const db = new Database("data/projects.sqlite", { readonly: true });
const data = listProjects().map(({ id }) => getProject(id));
const rows = parse(readFileSync("data/projects.csv"), {
  bom: true,
  columns: true,
  skip_empty_lines: true,
});
test("all projects retain credits, date precision, source links and repository counts", () => {
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  assert.equal(data.length, rows.length);
  for (const [i, p] of data.entries()) {
    const row = rows[i];
    assert.equal(p.name, row.Project);
    assert.equal(p.date_shown, row["Date shown"]);
    assert.equal(p.credits, row.Builders);
    assert.deepEqual(
      p.links.filter((l) => l.kind === "source").map((l) => l.url),
      [...new Set(row["Discovery and evidence URLs"].split(" | "))],
    );
    assert.equal(p.repos.map((r) => r.url).join(" | "), row["Public GitHub"]);
    assert.ok(p.repos.length || p.url);
    if (p.repos.length) assert.equal(p.repos[0].stars, Number(row.Stars));
  }
});
test("shared profiles link builders across projects without merging names alone", () => {
  const records = (name) =>
    new Set(
      data
        .flatMap((p) => p.people)
        .filter((b) => b.name === name)
        .map((b) => b.id),
    );
  assert.equal(records("Connor Zacharias").size, 1);
  assert.equal(records("Esther Carl").size, 2);
  assert.equal(
    data.find((p) => p.id === "cona-uw-floor-plans").people.length,
    2,
  );
  assert.equal(records("teammates").size, 0);
});
test("unavailable source links never appear as public repos", () => {
  const unavailable = data.flatMap((p) =>
    p.links.filter((l) => l.kind === "unavailable"),
  );
  assert.ok(unavailable.length > 0);
  for (const link of unavailable)
    assert.ok(!data.some((p) => p.repos.some((r) => r.url === link.url)));
});

test("builder and project lookups preserve the directory relationships", () => {
  assert.equal(getProject("missing"), undefined);
  assert.equal(getBuilder("missing"), undefined);
  for (const person of listBuilders()) {
    assert.deepEqual(
      getBuilder(person.id).projects.map((p) => p.id),
      data
        .filter((p) => p.people.some((b) => b.id === person.id))
        .map((p) => p.id),
    );
  }
});
