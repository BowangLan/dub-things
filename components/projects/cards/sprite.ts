import { categoryStyles } from "@/components/projects/categories/categories";
import type { Summary } from "@/lib/services/projects";
import { categorySprites } from "./category-sprites";
import { projectPatterns } from "./project-patterns";

// "default" sits on a tile in the category's color. "bare" is only the art.
export type MarkVariant = "default" | "bare";

export type SpriteCell = [x: number, y: number, letter: string];

export function resolveSprite({
  id,
  category,
}: Pick<Summary, "id" | "category">) {
  const { accent, pattern } = categorySprites[category];
  const [, tint, background] = categoryStyles[category];
  const palette: Record<string, string> = {
    k: "light-dark(#2b2146, #100e1d)",
    w: "#fffef3",
    s: "#d8d0de",
    r: accent,
    h: `color-mix(in srgb, ${accent} 56%, white)`,
    d: `color-mix(in srgb, ${accent} 68%, #2b2146)`,
    b: "#46529c",
    c: "#7fd0f5",
    y: "#ffc735",
    o: "#ee8638",
    g: "#65c85c",
    e: "#338a53",
    m: "#965036",
    p: "#f0567a",
  };
  return {
    rows: (projectPatterns.get(id) ?? pattern).trim().split("\n"),
    palette,
    background: `light-dark(${background}, color-mix(in srgb, ${tint} 22%, var(--card)))`,
  };
}

export function spriteCells(rows: string[]) {
  return rows.flatMap((row, y) =>
    [...row].map((letter, x): SpriteCell => [x, y, letter]),
  );
}

// One path per color keeps the markup small.
export function spritePaths(
  cells: SpriteCell[],
  palette: Record<string, string>,
) {
  const paths: Record<string, string> = {};
  for (const [x, y, letter] of cells)
    if (letter !== ".")
      paths[letter] = (paths[letter] ?? "") + `M${x} ${y}h1v1h-1z`;
  return Object.entries(paths).map(([letter, d]) => ({
    fill: palette[letter],
    d,
  }));
}
