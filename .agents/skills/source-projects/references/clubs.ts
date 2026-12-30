import type { projectCampuses } from "../../../../lib/project-campuses";

// Gallery audit 2026-12-30. A gallery lists named projects, not just people,
// repositories, or event announcements. Event submissions stay separate.
type Gallery =
  | "not-found"
  | "unverified"
  | {
      urls: [string, ...string[]];
      scope: string;
      dates: "year" | "cohort" | "mixed" | "undated";
    };

// Instagram handles come from club sites, UW directories or official link pages.
// null means unverified. Keep chapters separate even if they share a name.
export type Club = {
  campus: (typeof projectCampuses)[number];
  name: string;
  website: string;
  instagram: string | null;
  github?: string;
  gallery: Gallery;
  eventGalleries?: string[];
  pages?: string[];
};

export const clubs: Club[] = [
  {
    campus: "Seattle",
    name: "Husky Coding Project",
    website: "https://hcp-uw.com/",
    instagram: "hcp.uw",
    github: "hcp-uw",
    gallery: {
      urls: ["https://hcp-uw.com/projects"],
      scope: "Team showcases by project year. JavaScript loads the teams.",
      dates: "year",
    },
  },
  {
    campus: "Seattle",
    name: "Software Engineering Career Club",
    website: "https://swecc.org/",
    instagram: "swecc.uw",
    github: "swecc-uw",
    gallery: {
      urls: [
        "https://labs.swecc.org/projects.html",
        "https://labs.swecc.org/data/projects.json",
      ],
      scope:
        "Current SWECC Labs contribution projects. The page loads the public JSON catalog.",
      dates: "undated",
    },
  },
  {
    campus: "Seattle",
    name: "Web Impact UW",
    website: "https://webimpactuw.org/",
    instagram: "webimpactuw",
    github: "webimpactuw",
    gallery: {
      urls: ["https://webimpactuw.org/projects"],
      scope:
        "Client websites by year. Expand each year and open each card for credits and the live site.",
      dates: "year",
    },
  },
  {
    campus: "Seattle",
    name: "cseed",
    website: "https://cseed.co/",
    instagram: "cseeduw",
    github: "cseed-org",
    gallery: {
      urls: ["https://cseed.co/buildspace/"],
      scope:
        "Buildspace cohort projects. Read the embedded #bs-projects JSON for credits and demos. Check cohort dates separately.",
      dates: "cohort",
    },
    pages: ["buildher/", "launchpad/"],
  },
  {
    campus: "Seattle",
    name: "DubHacks",
    website: "https://dubhacks.co/",
    instagram: "dubhacks",
    gallery: {
      urls: [
        "https://next.dubhacks.co/startup-directory",
        "https://next.dubhacks.co/startup_directory_data.txt",
      ],
      scope:
        "DubHacks Next accelerator startups by batch. Separate from hackathon submissions.",
      dates: "cohort",
    },
    eventGalleries: ["https://dubhacks-2026.devpost.com/project-gallery"],
  },
  {
    campus: "Seattle",
    name: "Women in Informatics",
    website: "https://ischool.uw.edu/student-groups/winfo",
    instagram: "uwwinfo",
    gallery: "unverified",
    pages: ["https://www.winfohackathon.com/"],
  },
  {
    campus: "Seattle",
    name: "Informatics Undergraduate Association",
    website: "https://iuga.info/",
    instagram: "iuga.info",
    github: "UW-IUGA",
    gallery: "not-found",
  },
  {
    campus: "Seattle",
    name: "Computing for Environmental and Social Advocacy",
    website: "https://uwcesa.github.io/",
    instagram: "cesauw",
    github: "UW-CESA",
    gallery: {
      urls: ["https://uwcesa.github.io/projects/"],
      scope:
        "Member-led research and engineering projects, including proposals. Verify implementation.",
      dates: "undated",
    },
  },
  {
    campus: "Seattle",
    name: "Interactive Intelligence",
    website: "https://uw-i2.org/",
    instagram: "uw_i2",
    github: "interactive-intelligence",
    gallery: "not-found",
    pages: ["initiatives/dsi", "initiatives/fellows"],
  },
  {
    campus: "Seattle",
    name: "Husky FOSS",
    website: "https://huskyfoss.github.io/",
    instagram: "huskyfoss",
    github: "huskyfoss",
    gallery: "not-found",
  },
  {
    campus: "Seattle",
    name: "Extended Reality Association",
    website: "https://students.washington.edu/xra/",
    instagram: "uw_xra",
    gallery: {
      urls: ["https://students.washington.edu/xra/projects/"],
      scope:
        "Selected past and in-progress member projects. Some entries give only a term.",
      dates: "mixed",
    },
    pages: ["hackathon/", "hackathon/2026/"],
  },
  {
    campus: "Seattle",
    name: "Fitness Tech",
    website: "https://fitnesstechuw.org/",
    instagram: "fitnesstech_uw",
    gallery: {
      urls: ["https://fitnesstechuw.org/projects.html"],
      scope:
        "Club software and hardware by development stage. Check linked stores for release dates.",
      dates: "undated",
    },
  },
  {
    campus: "Seattle",
    name: "UW Blockchain",
    website: "https://uwblockchain.org/",
    instagram: "uwblockchain",
    gallery: "not-found",
    pages: ["engineering"],
  },
  {
    campus: "Seattle",
    name: "Google Developer Groups on Campus at UW",
    website:
      "https://gdg.community.dev/gdg-on-campus-university-of-washington-seattle-united-states/",
    instagram: "gdg.uw",
    gallery: "not-found",
    pages: ["https://linktr.ee/gdg.uw"],
  },
  {
    campus: "Seattle",
    name: "Computing Community (COM²)",
    website: "https://com2.cs.washington.edu/",
    instagram: "uwcom2",
    gallery: "not-found",
    pages: ["events"],
  },
  {
    campus: "Seattle",
    name: "Women in Computing",
    website: "https://wic.cs.washington.edu/",
    instagram: "uw.wic",
    gallery: "not-found",
  },
  {
    campus: "Seattle",
    name: "Muslims in CSE",
    website: "https://students.washington.edu/muslimsincse/",
    instagram: "muslimsincse",
    gallery: "not-found",
  },
  {
    campus: "Seattle",
    name: "Association for Computing Education",
    website: "https://students.washington.edu/computingeducation/",
    instagram: "ace_uw",
    gallery: "not-found",
  },
  {
    campus: "Seattle",
    name: "Q++",
    website: "https://qppatuw.github.io/",
    instagram: "uw_qpp",
    gallery: "not-found",
  },
  {
    campus: "Seattle",
    name: "Minorities in Tech",
    website: "https://mit-uw.netlify.app/",
    instagram: "minoritiesintech",
    gallery: "not-found",
  },
  {
    campus: "Seattle",
    name: "Synaptech",
    website: "https://synaptechuw.org/",
    instagram: "uwsynaptech",
    gallery: "not-found",
  },
  {
    campus: "Seattle",
    name: "Technology Consulting Association",
    website: "https://uwtechconsulting.com/",
    instagram: "tca_uw",
    gallery: "not-found",
  },
  {
    campus: "Bothell",
    name: "ACM at UW Bothell",
    website: "https://gather.uwb.edu/ACM/club_signup",
    instagram: null,
    gallery: "not-found",
    eventGalleries: [
      "https://uwb-hacks-the-future.devpost.com/project-gallery",
    ],
    pages: ["https://www.uwbhacks.com/"],
  },
  {
    campus: "Bothell",
    name: "Innovators Hub",
    website: "https://uwinnovators.com/",
    instagram: "uwb_innovatorshub",
    gallery: "not-found",
    eventGalleries: [
      "https://uwb-hacks-save-the-world.devpost.com/project-gallery",
    ],
  },
  {
    campus: "Bothell",
    name: "UWB Startup Club",
    website: "https://www.uwbstartupclub.com/",
    instagram: "uwbstartupclub",
    gallery: "unverified",
  },
  {
    campus: "Bothell",
    name: "GrayHats",
    website: "https://grayhats.club/",
    instagram: null,
    github: "GrayHatsUWB",
    gallery: "not-found",
  },
  {
    campus: "Bothell",
    name: "Google Developer Group at UW Bothell",
    website: "https://gather.uwb.edu/student_community?a=1&club_id=35525",
    instagram: null,
    gallery: "unverified",
  },
  {
    campus: "Tacoma",
    name: "Game Development Club @ UWT",
    website: "https://uwtgdc.github.io/Game-Development-Club-UWT-Club-Website/",
    instagram: "gamedevclubuwt",
    github: "uwtgdc",
    gallery: {
      urls: [
        "https://uwtgdc.github.io/Game-Development-Club-UWT-Club-Website/current_projects.html",
        "https://uwtgdc.github.io/Game-Development-Club-UWT-Club-Website/past_projects.html",
      ],
      scope:
        "Current and past games and club projects. Distinguish start and completion dates.",
      dates: "mixed",
    },
  },
  {
    campus: "Tacoma",
    name: "Tech Startup Club",
    website: "https://github.com/UWTechStartUpClub",
    instagram: "techstartupuw",
    github: "UWTechStartUpClub",
    gallery: "not-found",
  },
  {
    campus: "Tacoma",
    name: "HuSCII Developer Club",
    website: "https://dubnet.tacoma.uw.edu/student_community?a=1&club_id=35461",
    instagram: null,
    gallery: "unverified",
  },
];
