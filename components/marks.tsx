import { displayLabel } from "@/lib/utils";
import {
  BookOpen,
  GraduationCap,
  Home,
  Users,
  Map,
  BriefcaseBusiness,
  Utensils,
  ShoppingBag,
  Trees,
  School,
  LibraryBig,
  LayoutGrid,
} from "lucide-react";
import { Badge } from "./ui/badge";
import type { Summary } from "@/lib/services/projects";

export const categories = [
  ["All projects", LayoutGrid, "#6741c3", "#efe9ff"],
  ["Campus life", Trees, "#177454", "#dff7ea"],
  ["Campus services", School, "#16638f", "#ddf2ff"],
  ["Careers & research", BriefcaseBusiness, "#795417", "#fff2cd"],
  ["Courses & registration", LibraryBig, "#6942bf", "#f0eaff"],
  ["Degree planning", GraduationCap, "#315db8", "#e7efff"],
  ["Food & dining", Utensils, "#b34445", "#ffe7e8"],
  ["Housing", Home, "#a54a18", "#ffecdb"],
  ["Maps & transport", Map, "#087879", "#dcf6f4"],
  ["Marketplaces", ShoppingBag, "#984478", "#fce6f4"],
  ["Social & clubs", Users, "#ae3b69", "#ffe7f2"],
  ["Study & coursework", BookOpen, "#775019", "#fff3cc"],
] as const;

// Each symbol is a single square on a small sprite grid.
const sprites: Record<string, [string, string, string]> = {
  "cona-uw-floor-plans": [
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
  nobadprofessors: [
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
  "can-i-swim-at-the-cut": [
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
  "husky-degree-planner": [
    "#e4eaff",
    "#5956bf",
    `
......kk......
....kkrrkk....
..kkrrrrrrkk..
kkrrrhhrrrrrkk
kkrrrrrrrrrrkkk
k.kkrrrrrrkk.k
k.krkkrrkkbk.k
k.krrrkkbbbk.k
y.krrrrbbbbk..
y..kkrrrrkk...
.....kkkk.....
`,
  ],
  "uw-course-lookup": [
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
  uwmathfinder: [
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
};
export function Mark({ p }: { p: Summary }) {
  const [, Icon, color, bg] =
    categories.find((c) => c[0] === p.category) ?? categories[0];
  const defaults: Record<string, string> = {
    Housing: "cona-uw-floor-plans",
    "Courses & registration": "nobadprofessors",
    "Degree planning": "husky-degree-planner",
    "Study & coursework": "uwmathfinder",
    "Careers & research": "uw-course-lookup",
  };
  const sprite = sprites[p.id] ?? sprites[defaults[p.category]];
  if (!sprite)
    return (
      <div
        className="mark"
        style={{
          background: `light-dark(${bg}, color-mix(in srgb, ${color} 25%, var(--card)))`,
          color: `light-dark(${color}, ${bg})`,
        }}
      >
        <Icon size={25} />
      </div>
    );
  const [background, r, pattern] = sprite;
  const palette: Record<string, string> = {
    k: "light-dark(#2b2146, #100e1d)",
    b: "#46529c",
    w: "#fffef3",
    h: "color-mix(in srgb," + r + " 56%,white)",
    y: "#ffc735",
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
      className="mark"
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
export function Tag({ category }: { category: string }) {
  const [, , color, background] =
    categories.find((c) => c[0] === category) ?? categories[0];
  return (
    <Badge
      style={{
        color: `light-dark(${color}, color-mix(in srgb, ${color} 30%, ${background}))`,
        background: `light-dark(${background}, color-mix(in srgb, ${color} 22%, var(--card)))`,
      }}
    >
      {displayLabel(category)}
    </Badge>
  );
}
