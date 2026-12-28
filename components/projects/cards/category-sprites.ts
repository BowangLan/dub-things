import type { ProjectCategory } from "@/lib/project-categories";

type Sprite = { accent: `#${string}`; pattern: string };

// Every sprite is a 16x16 grid with one letter per square and "." for
// transparent. Letters are resolved to colors by the palette in ProjectMark.
// Accents share the hue of the category's color in categoryStyles.
export const categorySprites: Record<ProjectCategory, Sprite> = {
  "Campus life": {
    accent: "#35b384",
    pattern: `
.......kk.......
......khrk......
.....khhrrk.....
....khhrrrdk....
...khhrrrrddk...
...kkkhrrdkkk...
....khhrrrdk....
...khhrrrrddk...
..khhrrrrrrddk..
..kkkhhrrrdkkk..
...khhrrrrddk...
..khhrrrrrrddk..
.khhrrrrrrrdddk.
.kkkkkkkkkkkkkk.
......kmmk......
......kkkk......
`,
  },
  "Campus services": {
    accent: "#54aef1",
    pattern: `
.......kk.......
.....kkhrkk.....
...kkhhrrrrkk...
.kkhhrryyrrrdkk.
khhrrrryorrrrddk
kkkkkkkkkkkkkkkk
.kwwwwwwwwwwssk.
.kkkkkkkkkkkkkk.
.kwskdkwskdkwsk.
.kwskdkwskdkwsk.
.kwskdkwskdkwsk.
.kwskdkwskdkwsk.
.kkkkkkkkkkkkkk.
.khhhhhhhhhhrrk.
krrrrrrrrrrrdddk
kkkkkkkkkkkkkkkk
`,
  },
  "Careers & research": {
    accent: "#d6952f",
    pattern: `
................
.....kkkkkk.....
....khhhhhrk....
....kr....dk....
.kkkkkkkkkkkkkk.
khhhhhhhhhhhhhrk
khrrrrrrrrrrrrdk
khrrrrrrrrrrrrdk
kddddkkkkkkddddk
kkkkkkwyyokkkkkk
khhhhkyyyokhhhdk
khrrrrkkkkrrrrdk
khrrrrrrrrrrrrdk
krdddddddddddddk
.kkkkkkkkkkkkkk.
................
`,
  },
  "Courses & registration": {
    accent: "#9861ec",
    pattern: `
...kkk....kkk...
.kkkwkkkkkkwkkk.
.khkwkhhhhkwkrk.
.khkkkrrrrkkkdk.
.krrrrrrrrrrddk.
.kkkkkkkkkkkkkk.
.kwwwwwwwwwwwkk.
.kwhhhwhhhwwkhhk
.kwhhhwhhhwkhrdk
.kwwwwwkwwkhrdk.
.kwhhhkhkkhrdkk.
.kwhhhkrrhrdksk.
.kwwwwwkrrdkwsk.
.ksssssskdksssk.
.kkkkkkkkkkkkkk.
................
`,
  },
  "Degree planning": {
    accent: "#4f86f7",
    pattern: `
................
.......kk.......
.....kkhhkk.....
...kkhhhhhhkk...
.kkhhhhhhhhrrkk.
khhhhhhyyyrrrrrk
.kkhhhhrrryyyyk.
...kkhhrrrrkkyk.
...kdkkhrkkbkyk.
...krddkkbbbkok.
...krrddddbbkokk
...krrddddbbkyyk
...krrddddbbkyok
....kkddddkkkyok
......kkkk..kkkk
................
`,
  },
  "Food & dining": {
    accent: "#e5484d",
    pattern: `
................
.....r..r..r....
....r..r..r.....
.....r..r..r....
....r..r..r.....
....kkkkkkkk....
..kkyywwyyrrkk..
.kyyywoowyrrggk.
kkkkkkkkkkkkkkkk
khhrrrrrrrrrrrdk
khwwrrwwrrwwrrdk
.khrrrrrrrrrrdk.
..krrrrrrrrddk..
...kkddddddkk...
....kkkkkkkk....
................
`,
  },
  Housing: {
    accent: "#fa7940",
    pattern: `
.......kk.......
......khrkkkkk..
.....khhrrkwsk..
....khhrrrrksk..
...khhrrrrrrkk..
..khhrrrrrrrrk..
.khhrrrrrrrrrdk.
khhrrrrrrrrddddk
kkkkkkkkkkkkkkkk
.kssssssssssssk.
.kwkkkkwwkkkksk.
.kwkyykwwkmmksk.
.kwkyokwwkmmksk.
.kwkkkkwwkmyksk.
.kwwwwwwwkmmksk.
.kkkkkkkkkkkkkk.
`,
  },
  "Maps & transport": {
    accent: "#1fb5a6",
    pattern: `
..kkkkkkkkkkkk..
.krrrrrrrrrrrrk.
.khkyyyyyyyykdk.
.krrrrrrrrrrddk.
.kkkkkkkkkkkkkk.
kkwwwhhwwhhhhhkk
kkwwhhwwhhhhhhkk
kkwhhwwhhhhhhhkk
.khhwwhhhhhhhhk.
.kkkkkkkkkkkkkk.
.krrrrrrrrrrrrk.
.kwyrkkkkkkrwyk.
.kyyddddddddyyk.
.kkkkkkkkkkkkkk.
..kbk......kbk..
..kkk......kkk..
`,
  },
  Marketplaces: {
    accent: "#d64fb0",
    pattern: `
.kkkkkkkkkkkkkk.
.khwwhhwwrrwwrk.
khhwwhhwwrrwwrrk
khhwwrrwwrrwwrrk
krrwwrrwwrrwwrrk
kddssddssddssddk
kddkkddkkddkkddk
.kkddkkddkkddkk.
.kwddddddddddsk.
.kwdhhdyydhhdsk.
.kwhhhyyyyhhhsk.
kkkkkkkkkkkkkkkk
khhhhhhhhhhhhhrk
krrrrrrrrrrrrrdk
krdddddddddddddk
.kkkkkkkkkkkkkk.
`,
  },
  "Social & clubs": {
    accent: "#ee4f86",
    pattern: `
.kkkkkkkkkk.....
kwwwwwwwwwwk....
kwrrwrrwrrsk....
kwrrwrrwrrsk....
kwwwwwwwwwsk....
kwwwwwkkkkkkkkk.
kwwwwkhhhhhhhhrk
kwssskhrwwrwwrrk
kwskkkrwwwwwwwrk
kwk..krwwwwwwwdk
kk...krrwwwwwrdk
.....krrrwwwrddk
.....krrrrwrdddk
......kkkkkkdddk
............kddk
.............kkk
`,
  },
  "Study & coursework": {
    accent: "#f7a11b",
    pattern: `
................
..kkkkk..kkkkk..
kkwwwwwkkwwrrwkk
khwwwwwsswwrrwdk
khwrrrwsswwrrwdk
khwwwwwsswwrrwdk
khwrrrwsswwrrwdk
khwwwwwsswwwwwdk
khwrrrwsswrrrwdk
khwwwwwsswwwwwdk
khwrrrwsswrrrwdk
khwwwwwsswwwwwdk
khssssskksssssdk
krkkkkkrrkkkkkdk
kkrrrrrddrrrrdkk
.kkkkkkkkkkkkkk.
`,
  },
};
