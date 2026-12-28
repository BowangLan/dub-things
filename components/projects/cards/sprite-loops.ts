import type { ProjectCategory } from "@/lib/project-categories";

export type SpriteLoop = {
  stepMs: number;
  // Frame shown at each step: 0 is the sprite itself, 1 is frames[0].
  sequence: number[];
  // Each frame lists only the rows that differ from the sprite, by row index.
  frames: Record<number, string>[];
};

export const categoryLoops: Record<ProjectCategory, SpriteLoop> = {
  // The treetop sways.
  "Campus life": {
    stepMs: 300,
    sequence: [0, 0, 0, 1, 1, 0, 0, 2, 2, 0],
    frames: [
      {
        0: "........kk......",
        1: ".......khrk.....",
        2: "......khhrrk....",
        3: ".....khhrrrdk...",
        4: "....khhrrrrddk..",
      },
      {
        0: "......kk........",
        1: ".....khrk.......",
        2: "....khhrrk......",
        3: "...khhrrrdk.....",
        4: "..khhrrrrddk....",
      },
    ],
  },
  // The hall lights switch on.
  "Campus services": {
    stepMs: 220,
    sequence: [0, 0, 0, 0, 1, 2, 3, 3, 3, 3, 3, 3, 2, 1],
    frames: [
      {
        8: ".kwskykwskdkwsk.",
        9: ".kwskykwskdkwsk.",
        10: ".kwskykwskdkwsk.",
        11: ".kwskykwskdkwsk.",
      },
      {
        8: ".kwskykwskykwsk.",
        9: ".kwskykwskykwsk.",
        10: ".kwskykwskykwsk.",
        11: ".kwskykwskykwsk.",
      },
      {
        3: ".kkhhrrwwrrrdkk.",
        4: "khhrrrrwyrrrrddk",
        8: ".kwskykwskykwsk.",
        9: ".kwskykwskykwsk.",
        10: ".kwskykwskykwsk.",
        11: ".kwskykwskykwsk.",
      },
    ],
  },
  // The handle drops and the clasp glints.
  "Careers & research": {
    stepMs: 130,
    sequence: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 2, 3, 4],
    frames: [
      {
        1: "................",
        2: ".....kkkkkk.....",
        3: "....khhhhhrk....",
      },
      {
        9: "kkkkkkwwyokkkkkk",
        10: "khhhhkwyyokhhhdk",
      },
      {
        9: "kkkkkkywwokkkkkk",
        10: "khhhhkywyokhhhdk",
      },
      {
        9: "kkkkkkyywwkkkkkk",
        10: "khhhhkyywokhhhdk",
      },
    ],
  },
  // The check draws itself.
  "Courses & registration": {
    stepMs: 130,
    sequence: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 3],
    frames: [
      {
        6: ".kwwwwwwwwwwwsk.",
        7: ".kwhhhwhhhwwwsk.",
        8: ".kwhhhwhhhwwwsk.",
        9: ".kwwwwwwwwwwwsk.",
        10: ".kwhhhwhhhwwwsk.",
        11: ".kwhhhwhhhwwwsk.",
        12: ".kwwwwwwwwwwwsk.",
        13: ".kssssssssssssk.",
      },
      {
        6: ".kwwwwwwwwwwwsk.",
        7: ".kwhhhwhhhwwwsk.",
        8: ".kwhhhwhhhwwwsk.",
        9: ".kwwwwwkwwwwwsk.",
        10: ".kwhhhkhkhwwwsk.",
        11: ".kwhhhkrrkwwwsk.",
        12: ".kwwwwwkrrkwwsk.",
      },
      {
        6: ".kwwwwwwwwwwwsk.",
        7: ".kwhhhwhhhwwwsk.",
        8: ".kwhhhwhhhwwwsk.",
        9: ".kwwwwwkwwwkksk.",
        10: ".kwhhhkhkkkhrkk.",
      },
    ],
  },
  // The tassel swings beside a sparkle.
  "Degree planning": {
    stepMs: 200,
    sequence: [0, 0, 0, 1, 1, 0, 2, 3, 2, 1, 1, 0],
    frames: [
      {
        10: "...krrddddbkokk.",
        11: "...krrddddbkyyk.",
        12: "...krrddddbkyok.",
        13: "....kkddddkkyok.",
        14: "......kkkk.kkkk.",
      },
      {
        2: "..y..kkhhkk.....",
      },
      {
        1: "..y....kk.......",
        2: ".y.y.kkhhkk.....",
        3: "..ykkhhhhhhkk...",
      },
    ],
  },
  // Steam rises from the bowl.
  "Food & dining": {
    stepMs: 280,
    sequence: [0, 1],
    frames: [
      {
        1: "....r..r..r.....",
        2: ".....r..r..r....",
        3: "....r..r..r.....",
        4: ".....r..r..r....",
      },
    ],
  },
  // The chimney smokes and the window flickers.
  "Housing": {
    stepMs: 240,
    sequence: [0, 1, 2, 3, 0, 1, 2, 3, 4, 1, 2, 3],
    frames: [
      {
        0: ".......kk..d....",
      },
      {
        0: ".......kk...dd..",
      },
      {
        0: ".......kk.....d.",
      },
      {
        11: ".kwkbbkwwkmmksk.",
        12: ".kwkbbkwwkmmksk.",
      },
    ],
  },
  // Reflections, wheels and the destination sign roll by.
  "Maps & transport": {
    stepMs: 160,
    sequence: [0, 1, 2, 3, 4],
    frames: [
      {
        2: ".khkooyyyyyykdk.",
        5: "kkhhhwwwhhwwhhkk",
        6: "kkhhwwwhhwwhhhkk",
        7: "kkhwwwhhwwhhhhkk",
        8: ".kwwwhhwwhhhhhk.",
        14: "..kkk......kkk..",
        15: "..kbk......kbk..",
      },
      {
        2: ".khkyyooyyyykdk.",
        5: "kkhhhhhhwwwhhwkk",
        6: "kkhhhhhwwwhhwwkk",
        7: "kkhhhhwwwhhwwhkk",
        8: ".khhhwwwhhwwhhk.",
      },
      {
        2: ".khkyyyyooyykdk.",
        5: "kkhhhhhhhhhwwwkk",
        6: "kkhhhhhhhhwwwhkk",
        7: "kkhhhhhhhwwwhhkk",
        8: ".khhhhhhwwwhhwk.",
        14: "..kkk......kkk..",
        15: "..kbk......kbk..",
      },
      {
        2: ".khkyyyyyyookdk.",
        5: "kkhhhhhhhhhhhhkk",
        6: "kkhhhhhhhhhhhwkk",
        7: "kkhhhhhhhhhhwwkk",
        8: ".khhhhhhhhhwwwk.",
      },
    ],
  },
  // The awning flutters and the goods hop.
  "Marketplaces": {
    stepMs: 220,
    sequence: [0, 1, 0, 1, 2, 1, 2, 1],
    frames: [
      {
        6: "kkksskksskksskkk",
        7: ".kdkkddkkddkkdk.",
      },
      {
        8: ".kwddddyyddddsk.",
        9: ".kwdhhyyyyhhdsk.",
        10: ".kwhhhddddhhhsk.",
      },
    ],
  },
  // Typing dots bounce, then the heart beats.
  "Social & clubs": {
    stepMs: 170,
    sequence: [0, 0, 1, 2, 3, 0, 0, 4, 0, 4, 0, 0],
    frames: [
      {
        1: "kwrrwwwwwwwk....",
        3: "kwwwwrrwrrsk....",
      },
      {
        1: "kwwwwrrwwwwk....",
        3: "kwrrwwwwrrsk....",
      },
      {
        1: "kwwwwwwwrrwk....",
        3: "kwrrwrrwwwsk....",
      },
      {
        7: "kwssskhrrrrrrrrk",
        8: "kwskkkrrwwrwwrrk",
        9: "kwk..krrwwwwwrdk",
        10: "kk...krrrwwwrrdk",
        11: ".....krrrrwrrddk",
        12: ".....krrrrrrdddk",
      },
    ],
  },
  // A page turns.
  "Study & coursework": {
    stepMs: 150,
    sequence: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3],
    frames: [
      {
        3: "khwwwwwsssskwwdk",
        4: "khwrrrwsssskwwdk",
        5: "khwwwwwsssskwwdk",
        6: "khwrrrwsssskwwdk",
        7: "khwwwwwsssskwwdk",
        8: "khwrrrwsssskwwdk",
        9: "khwwwwwsssskwwdk",
        10: "khwrrrwsssskwwdk",
        11: "khwwwwwsssskwwdk",
      },
      {
        3: "khwwwwwkkwwwwwdk",
        4: "khwrrrwkkwwwwwdk",
        5: "khwwwwwkkwwwwwdk",
        6: "khwrrrwkkwwwwwdk",
        7: "khwwwwwkkwwwwwdk",
        8: "khwrrrwkkwwwwwdk",
        9: "khwwwwwkkwwwwwdk",
        10: "khwrrrwkkwwwwwdk",
        11: "khwwwwwkkwwwwwdk",
      },
      {
        3: "khwwksssswwrrwdk",
        4: "khwwksssswwrrwdk",
        5: "khwwksssswwrrwdk",
        6: "khwwksssswwrrwdk",
        7: "khwwksssswwwwwdk",
        8: "khwwksssswrrrwdk",
        9: "khwwksssswwwwwdk",
        10: "khwwksssswrrrwdk",
        11: "khwwksssswwwwwdk",
      },
    ],
  },
};

export const projectLoops: Record<string, SpriteLoop | undefined> = {
  // A glare slides across the lens.
  "uw-course-lookup": {
    stepMs: 150,
    sequence: [0, 0, 0, 0, 0, 0, 0, 0, 1, 2],
    frames: [
      {
        5: ".krwhhhwwhhrk...",
        6: ".krwhhwwhhhrk...",
        7: ".krwhwwhhhhrk...",
        8: ".krhwwhhhhhrk...",
      },
      {
        5: ".krwhhhhhwwrk...",
        6: ".krwhhhhwwhrk...",
        7: ".krwhhhwwhhrk...",
        8: ".krhhhwwhhhrk...",
      },
    ],
  },
  // Keys press as the display updates.
  "uwmathfinder": {
    stepMs: 260,
    sequence: [0, 0, 0, 1, 2, 3],
    frames: [
      {
        4: "...krkhhhwkrk...",
        7: "...krkkrkkwrk...",
      },
      {
        4: "...krkhhwwkrk...",
        9: "...krkkwkkrrk...",
      },
      {
        4: "...krkhwwwkrk...",
        11: "...krkkrkkwrk...",
      },
    ],
  },
  // Spray lifts as the smaller wave rises.
  "can-i-swim-at-the-cut": {
    stepMs: 280,
    sequence: [0, 0, 1, 2, 1],
    frames: [
      {
        7: "...kwrrrk....k..",
        8: "...kwrrrk...kwk.",
        9: "..kwhrrrkk..khk.",
      },
      {
        1: "......h.........",
        3: "....h.kkwwwwk...",
        7: "...kwrrrk....k..",
        8: "...kwrrrk...kwk.",
        9: "..kwhrrrkk..khk.",
      },
    ],
  },
};
