import { categoryStyles } from "@/components/projects/categories/categories";
import type { Summary } from "@/lib/services/projects";
import { categorySprites } from "./category-sprites";

// Custom shapes only: colors always come from the project's category.
const projectPatterns = new Map<string, string>([
  [
    "uw-course-lookup",
    `
................
................
....kkkkkk......
...krrrrrrk.....
..krwwwwwwrk....
.krwwwhhhhhrk...
.krwwhhhhwhrk...
.krwhhhhwwhrk...
.krwhhhhhwhrk...
..krhhhhhhrrk...
...krrrrrrkbkk..
....kkkkkk.kbbk.
............kbk.
.............kk.
................
................
`,
  ],
  [
    "uwmathfinder",
    `
................
...kkkkkkkkkk...
...krrrrrrrrk...
...krkkkkkkrk...
...krkwwwhkrk...
...krkkkkkkrk...
...krrrrrrrrk...
...krkkwkkwrk...
...krrrrrrrrk...
...krkkwkkwrk...
...krrrrrrrrk...
...krkkwkkwrk...
...krrrrrrrrk...
...kkkkkkkkkk...
................
................
`,
  ],
  [
    "can-i-swim-at-the-cut",
    `
................
................
........kkkk....
......kkwwwwk...
.....kwwwrrrwk..
....kwwrrkkkwk..
....kwrrk...k...
...kwrrrk.......
...kwrrrk....k..
..kwhrrrkk..kwk.
.kwhhrrrrwkkwhk.
.kwhhhrrrrwwhhk.
..kbbhhhhhhbbk..
...kkkkkkkkkk...
................
................
`,
  ],
]);

export function ProjectMark({
  p,
  large = false,
}: {
  p: Pick<Summary, "id" | "category">;
  large?: boolean;
}) {
  const { accent, pattern } = categorySprites[p.category];
  const [, tint, background] = categoryStyles[p.category];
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
  const paths: Record<string, string> = {};
  (projectPatterns.get(p.id) ?? pattern)
    .trim()
    .split("\n")
    .forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== ".")
          paths[c] = (paths[c] ?? "") + "M" + x + " " + y + "h1v1h-1z";
      }),
    );
  return (
    <div
      className={
        large
          ? "grid size-12 place-items-center sm:row-span-2 sm:size-20 [&_svg]:size-8 sm:[&_svg]:size-12"
          : "grid size-10 shrink-0 place-items-center"
      }
      style={{
        background: `light-dark(${background}, color-mix(in srgb, ${tint} 22%, var(--card)))`,
      }}
    >
      <svg
        width="24"
        height="24"
        shapeRendering="crispEdges"
        viewBox="0 0 16 16"
        aria-hidden
      >
        {Object.entries(paths).map(([key, d]) => (
          <path key={key} fill={palette[key]} d={d} />
        ))}
      </svg>
    </div>
  );
}
