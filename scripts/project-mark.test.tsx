import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { categorySprites } from "../components/projects/cards/category-sprites";
import { ProjectMark } from "../components/projects/cards/project-mark";
import {
  projectCategories,
  type ProjectCategory,
} from "../lib/project-categories";

function renderMark(category: ProjectCategory, id = "sample") {
  return renderToStaticMarkup(<ProjectMark p={{ id, category }} />);
}

test("every category has a distinct pixel-art project mark", () => {
  const marks = projectCategories.map((category) => {
    const mark = renderMark(category);
    expect(mark).toContain('shape-rendering="crispEdges"');
    expect(mark).toContain("<path");
    return mark;
  });
  expect(new Set(marks).size).toBe(projectCategories.length);
});

test("every category sprite is a 16x16 grid of known palette letters", () => {
  for (const { pattern } of Object.values(categorySprites)) {
    const rows = pattern.trim().split("\n");
    expect(rows).toHaveLength(16);
    for (const row of rows) expect(row).toMatch(/^[.kwsrhdbcyogemp]{16}$/);
  }
});

test("project-specific artwork takes precedence over the category mark", () => {
  const wave = renderMark("Campus life", "can-i-swim-at-the-cut");
  expect(wave).not.toBe(renderMark("Campus life"));
  expect(wave).toBe(renderMark("Maps & transport", "can-i-swim-at-the-cut"));
});
