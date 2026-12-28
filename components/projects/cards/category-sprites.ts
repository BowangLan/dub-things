import type { ProjectCategory } from "@/lib/project-categories";

export type Sprite = { accent: `#${string}`; pattern: string };

// Every sprite is a 16x16 grid with one letter per square and "." for
// transparent. Letters are resolved to colors by the palette in ProjectMark.
export const categorySprites: Record<ProjectCategory, Sprite> = {
  "Campus life": {
    accent: "#f579ac",
    pattern: `
....kkkkk.......
...khhhhhkkkk...
..khwwhhhrhhrkk.
.kkhwhhhrrhhhrrk
khhhhhhrrrhhrrrk
khwwhhrrdrrrrrdk
khwhhrrddrrrrddk
khhrrrrrrrrddddk
.kkrrddrrrdddkk.
...kkoddddmkk...
.....kokkmk.....
.r....kommk.....
......kommk..r..
......kommk.....
.....koommmk....
.....kkkkkkk....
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
    accent: "#c9713a",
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
.kwrrrwyyywwkggk
.kwrrrwyyywkggek
.kwwwwwkwwkggek.
.kwpppkgkkggekk.
.kwpppkggggeksk.
.kwwwwwkggekwsk.
.ksssssskeksssk.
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
    accent: "#f2913d",
    pattern: `
................
....kkkkkkkk....
..kkhhhhhhhrkk..
.khhwhhhwhhhrrk.
.khhhhwhhhwhrrk.
khhwhhhhwhhrrrrk
krrrrrrrrrrrrddk
kggggggggggggggk
keggeegggeeggeek
kppppppppppppppk
kyyyyyyyyyyyyyok
kmyyymmmmyymmmmk
kmmymmmmmmmmmmmk
.khhrrrrrrrrddk.
..kkkkkkkkkkkk..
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
.khhhhhhhhhhhrk.
.khkyyyyyyyykdk.
.krrrrrrrrrrddk.
.kkkkkkkkkkkkkk.
kkwwwccwwccccckk
kkwwccwwcccccckk
kkwccwwccccccckk
.kccwwcccccccck.
.kkkkkkkkkkkkkk.
.khhhhhhhhhhhrk.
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
.kkbbkkbbkkbbkk.
.kwbbbbbbbbbbsk.
.kwbppbyybggbsk.
.kwpppyyyygggsk.
kkkkkkkkkkkkkkkk
kooooooooooooook
kmmmmmmmmmmmmmmk
kmmmmmmmmmmmmmmk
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
kkwwwwwkkwwppwkk
khwwwwwsswwppwdk
khwooowsswwppwdk
khwwwwwsswwppwdk
khwooowsswwppwdk
khwwwwwsswwwwwdk
khwooowsswooowdk
khwwwwwsswwwwwdk
khwooowsswooowdk
khwwwwwsswwwwwdk
khssssskksssssdk
krkkkkkrrkkkkkdk
kkrrrrrddrrrrdkk
.kkkkkkkkkkkkkk.
`,
  },
};
