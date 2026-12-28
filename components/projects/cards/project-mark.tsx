import type { ProjectCategory } from "@/lib/project-categories";
import type { Summary } from "@/lib/services/projects";

type Sprite = [background: string, accent: string, pattern: string];

// Each symbol is a single square on a small sprite grid.
const categorySprites = {
  "Campus life": [
    "#ffe4f1",
    "#f579ac",
    `
.....kkkk.....
...kkhhhhkk...
..khhwwhhrhk..
.khhwhhhrrrhk.
.khhhrrhrrrhk.
khhrhhrhrhrrrk
khrhhrrrrrrhrk
.krrrkrkrkrrk.
..kkkkmkmkkk..
.....kmmk.....
..r..kmk...r..
....kkmkk.....
..kkgggggkk...
..kkkkkkkkk...
`,
  ],
  "Campus services": [
    "#dff3ff",
    "#54aef1",
    `
......kk......
....kkrrkk....
..kkrrwwrrkk..
.krrrrwwrrrrk.
kkkkkkkkkkkkkk
kwhhhhhhhhhhbk
.kkkkkkkkkkkk.
.kwhkwhkwhkwk.
.kwhkwhkwhkwk.
.kwhkwhkwhkwk.
.kwhkwhkwhkwk.
.kkkkkkkkkkkk.
krrrrrrrrrrrbk
kkkkkkkkkkkkkk
`,
  ],
  "Careers & research": [
    "#def7e8",
    "#53d69b",
    `
...kkkkkk....
..krrrrrrk...
.krwwwwwwrk..
krwwwhhhhhrk.
krwwhhhhwhrk.
krwhhhhwwhrk.
krwhhhhhwhrk.
.krhhhhhhrrk.
..krrrrrrkbkk
...kkkkkk.kbbk
...........kbk
............kk
`,
  ],
  "Courses & registration": [
    "#eee5ff",
    "#9861ec",
    `
.....kkkkkkk..
...kkrrrrrrrk.
.kkrrhhhhrrrk.
krrrrrrrrrkkk.
kkrrrrrrkkwwk.
kwkkkkkkwwwkk.
kwwwwwwwwkkbk.
.kkkkkkkkbbbk.
.kbbbbbbbkkwk.
k.kkkkkkkwwwk.
kkwwwwwwwwkk..
..kkkkkkkk....
`,
  ],
  "Degree planning": [
    "#e4eaff",
    "#5956bf",
    `
......kk......
....kkrrkk....
..kkrrrrrrkk..
kkrrrhhrrrrrkk
kkrrrrrrrrrrkk
k.kkrrrrrrkk.k
k.krkkrrkkbk.k
k.krrrkkbbbk.k
y.krrrrbbbbk..
y..kkrrrrkk...
.....kkkk.....
`,
  ],
  "Food & dining": [
    "#ffecd5",
    "#ee8638",
    `
..............
....kkkkkk....
..kkhhhhhhkk..
.khwwhhywwyrk.
.khyywwyyyyrk.
kryyyyyyyyyyrk
kkkkkkkkkkkkkk
kgggkkggggkkgk
.kkkyykkkkyrk.
kmmmkymmmmmmmk
.kkkkkkkkkkkk.
.khyyyyyyyyrk.
..krrrrrrrrk..
...kkkkkkkk...
`,
  ],
  Housing: [
    "#ffebd4",
    "#fa7940",
    `
......kk......
.....krrk.kkk.
....krhhkrkrk.
...krhhhhkrrk.
..krhhhhhhkrk.
.krhhhhhhhhkrk
krkkkkkkkkkkrr
kkwwwwwwwwwwkk
.kwwkkwwwkkwk.
.kwwkbwwkbbwk.
.kwwkkwwkbbwk.
.kwwwwwwkbbwk.
.kkkkkkkkkkkk.
`,
  ],
  "Maps & transport": [
    "#dcf6f4",
    "#28baa9",
    `
...kkkkkkkk...
..krkwwwwkrk..
.krrkkkkkkrrk.
.kkkkkkkkkkkk.
kkwwwhkhhhhrkk
kkwwhhkhhhrrkk
kkwhhhkhhrrrkk
.kkkkkkkkkkkk.
.krrrrrrrrrrk.
.kyyrrkkrryyk.
.kkkkkkkkkkkk.
.kbbbbbbbbbbk.
..kkk....kkk..
..kkk....kkk..
`,
  ],
  Marketplaces: [
    "#f7e7ff",
    "#b176ec",
    `
.....kkkk.....
....kw..wk....
...kwk..kwk...
...kwk..kwk...
.kkkkkkkkkkkk.
.kwhhhhhhhhrk.
.kwhkhhhhkhrk.
.kwhhhhhhhhrk.
.kwhhhyhhhhrk.
.kwhhyyyhhhrk.
.kwhhhyhhhhrk.
.kwrrrrrrrrrk.
.krrrrrrrrrbk.
.kkkkkkkkkkkk.
`,
  ],
  "Social & clubs": [
    "#ffe3ed",
    "#f36085",
    `
..kkkkkkkkk...
.khhhhhhhhrk..
khrrwwrwwrrk..
khrwwwwwwwrk..
khrwwwwwwwrkk.
khrrwwwwwrrkwk
khrrrwwwrrrkwk
krrrrrwrrrrkwk
.kkkrrkkkkkkwk
...krkwwwwwwwk
...kkkwwwwwbbk
......kkkkwbk.
..........kkk.
............k.
`,
  ],
  "Study & coursework": [
    "#fff1c8",
    "#ffbb45",
    `
..kkkkkkkkkk..
..krrrrrrrrk..
..krkkkkkkrk..
..krkwwwhkrk..
..krkkkkkkrk..
..krrrrrrrrk..
..krkkwkkwrk..
..krrrrrrrrk..
..krkkwkkwrk..
..krrrrrrrrk..
..krkkwkkwrk..
..krrrrrrrrk..
..kkkkkkkkkk..
`,
  ],
} satisfies Record<ProjectCategory, Sprite>;

const projectSprites = new Map<string, Sprite>([
  ["cona-uw-floor-plans", categorySprites.Housing],
  ["nobadprofessors", categorySprites["Courses & registration"]],
  ["husky-degree-planner", categorySprites["Degree planning"]],
  ["uw-course-lookup", categorySprites["Careers & research"]],
  ["uwmathfinder", categorySprites["Study & coursework"]],
  [
    "can-i-swim-at-the-cut",
    [
      "#dcf4ff",
      "#36adff",
      `
.......kkkk...
.....kkwwwwk..
....kwwwrrrwk.
...kwwrrkkkwk.
...kwrrk...k..
..kwrrrk......
..kwrrrk....k.
.kwhrrrkk..kwk
kwhhrrrrwkkwhk
kwhhhrrrrwwhhk
.kbbhhhhhhbbk.
..kkkkkkkkkk..
`,
    ],
  ],
]);

export function ProjectMark({
  p,
  large = false,
}: {
  p: Pick<Summary, "id" | "category">;
  large?: boolean;
}) {
  const [background, r, pattern] =
    projectSprites.get(p.id) ?? categorySprites[p.category];
  const palette: Record<string, string> = {
    k: "light-dark(#2b2146, #100e1d)",
    b: "#46529c",
    w: "#fffef3",
    h: "color-mix(in srgb," + r + " 56%,white)",
    y: "#ffc735",
    g: "#65c85c",
    m: "#965036",
    r,
  };
  const paths: Record<string, string> = {};
  pattern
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
          ? "grid size-14 place-items-center sm:row-span-2 sm:size-20 [&_svg]:size-[42px] sm:[&_svg]:size-14"
          : "mark"
      }
      style={{
        background: `light-dark(${background}, color-mix(in srgb, ${r} 22%, var(--card)))`,
      }}
    >
      <svg
        width="28"
        height="28"
        shapeRendering="crispEdges"
        viewBox="0 0 14 14"
        aria-hidden
      >
        {Object.entries(paths).map(([key, d]) => (
          <path key={key} fill={palette[key]} d={d} />
        ))}
      </svg>
    </div>
  );
}
