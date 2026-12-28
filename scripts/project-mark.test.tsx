import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { categoryStyles } from "../components/projects/categories/categories";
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

function hue(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const degrees =
    (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI;
  return (degrees + 360) % 360;
}

test("every category sprite is dominated by its category color", () => {
  for (const category of projectCategories) {
    const { accent, pattern } = categorySprites[category];
    const distance = Math.abs(hue(accent) - hue(categoryStyles[category][1]));
    expect(Math.min(distance, 360 - distance)).toBeLessThan(12);
    const colored = pattern.replace(/[.kws\s]/g, "");
    const accented = colored.replace(/[^rhd]/g, "");
    expect(accented.length / colored.length).toBeGreaterThan(0.5);
  }
});

test("project-specific artwork keeps its shape and takes its category colors", () => {
  const id = "can-i-swim-at-the-cut";
  for (const category of ["Campus life", "Maps & transport"] as const) {
    const wave = renderMark(category, id);
    expect(wave).not.toBe(renderMark(category));
    expect(wave).toContain(categorySprites[category].accent);
    expect(wave).toContain(categoryStyles[category][2]);
  }
});
