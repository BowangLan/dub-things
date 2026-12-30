import type { projectCampuses } from "../../../../lib/project-campuses";

// Instagram handles come from club sites, UW directories or official link pages.
// null means unverified. Keep chapters separate even if they share a name.
type Club = {
  campus: (typeof projectCampuses)[number];
  name: string;
  website: string;
  instagram: string | null;
  github?: string;
  pages?: string[];
};

export const clubs: Club[] = [
  {
    campus: "Seattle",
    name: "Husky Coding Project",
    website: "https://hcp-uw.com/",
    instagram: "hcp.uw",
    github: "hcp-uw",
    pages: ["projects"],
  },
  {
    campus: "Seattle",
    name: "Software Engineering Career Club",
    website: "https://swecc.org/",
    instagram: "swecc.uw",
    github: "swecc-uw",
  },
  {
    campus: "Seattle",
    name: "Web Impact UW",
    website: "https://webimpactuw.org/",
    instagram: "webimpactuw",
    github: "webimpactuw",
    pages: ["projects"],
  },
  {
    campus: "Seattle",
    name: "cseed",
    website: "https://cseed.co/",
    instagram: "cseeduw",
    github: "cseed-org",
    pages: ["buildspace/", "buildher/", "launchpad/"],
  },
  {
    campus: "Seattle",
    name: "DubHacks",
    website: "https://dubhacks.co/",
    instagram: "dubhacks",
    pages: ["https://dubhacks-2026.devpost.com/project-gallery"],
  },
  {
    campus: "Seattle",
    name: "Women in Informatics",
    website: "https://ischool.uw.edu/student-groups/winfo",
    instagram: "uwwinfo",
    pages: ["https://www.winfohackathon.com/"],
  },
  {
    campus: "Seattle",
    name: "Informatics Undergraduate Association",
    website: "https://iuga.info/",
    instagram: "iuga.info",
    github: "UW-IUGA",
  },
  {
    campus: "Seattle",
    name: "Computing for Environmental and Social Advocacy",
    website: "https://uwcesa.github.io/",
    instagram: "cesauw",
    github: "UW-CESA",
    pages: ["projects/"],
  },
  {
    campus: "Seattle",
    name: "Interactive Intelligence",
    website: "https://uw-i2.org/",
    instagram: "uw_i2",
    github: "interactive-intelligence",
    pages: ["initiatives/dsi", "initiatives/fellows"],
  },
  {
    campus: "Seattle",
    name: "Husky FOSS",
    website: "https://huskyfoss.github.io/",
    instagram: "huskyfoss",
    github: "huskyfoss",
  },
  {
    campus: "Seattle",
    name: "Extended Reality Association",
    website: "https://students.washington.edu/xra/",
    instagram: "uw_xra",
    pages: ["projects/", "hackathon/", "hackathon/2026/"],
  },
  {
    campus: "Seattle",
    name: "Fitness Tech",
    website: "https://fitnesstechuw.org/",
    instagram: "fitnesstech_uw",
    pages: ["projects.html"],
  },
  {
    campus: "Seattle",
    name: "UW Blockchain",
    website: "https://uwblockchain.org/",
    instagram: "uwblockchain",
    pages: ["engineering"],
  },
  {
    campus: "Seattle",
    name: "Google Developer Groups on Campus at UW",
    website:
      "https://gdg.community.dev/gdg-on-campus-university-of-washington-seattle-united-states/",
    instagram: "gdg.uw",
    pages: ["https://linktr.ee/gdg.uw"],
  },
  {
    campus: "Seattle",
    name: "Computing Community (COM²)",
    website: "https://com2.cs.washington.edu/",
    instagram: "uwcom2",
    pages: ["events"],
  },
  {
    campus: "Seattle",
    name: "Women in Computing",
    website: "https://wic.cs.washington.edu/",
    instagram: "uw.wic",
  },
  {
    campus: "Seattle",
    name: "Muslims in CSE",
    website: "https://students.washington.edu/muslimsincse/",
    instagram: "muslimsincse",
  },
  {
    campus: "Seattle",
    name: "Association for Computing Education",
    website: "https://students.washington.edu/computingeducation/",
    instagram: "ace_uw",
  },
  {
    campus: "Seattle",
    name: "Q++",
    website: "https://qppatuw.github.io/",
    instagram: "uw_qpp",
  },
  {
    campus: "Seattle",
    name: "Minorities in Tech",
    website: "https://mit-uw.netlify.app/",
    instagram: "minoritiesintech",
  },
  {
    campus: "Seattle",
    name: "Synaptech",
    website: "https://synaptechuw.org/",
    instagram: "uwsynaptech",
  },
  {
    campus: "Seattle",
    name: "Technology Consulting Association",
    website: "https://uwtechconsulting.com/",
    instagram: "tca_uw",
  },
  {
    campus: "Bothell",
    name: "ACM at UW Bothell",
    website: "https://gather.uwb.edu/ACM/club_signup",
    instagram: null,
    pages: [
      "https://www.uwbhacks.com/",
      "https://uwb-hacks-the-future.devpost.com/project-gallery",
    ],
  },
  {
    campus: "Bothell",
    name: "Innovators Hub",
    website: "https://uwinnovators.com/",
    instagram: "uwb_innovatorshub",
  },
  {
    campus: "Bothell",
    name: "UWB Startup Club",
    website: "https://www.uwbstartupclub.com/",
    instagram: "uwbstartupclub",
  },
  {
    campus: "Bothell",
    name: "GrayHats",
    website: "https://grayhats.club/",
    instagram: null,
    github: "GrayHatsUWB",
  },
  {
    campus: "Bothell",
    name: "Google Developer Group at UW Bothell",
    website: "https://gather.uwb.edu/student_community?a=1&club_id=35525",
    instagram: null,
  },
  {
    campus: "Tacoma",
    name: "Game Development Club @ UWT",
    website: "https://uwtgdc.github.io/Game-Development-Club-UWT-Club-Website/",
    instagram: "gamedevclubuwt",
    github: "uwtgdc",
    pages: ["current_projects.html", "past_projects.html"],
  },
  {
    campus: "Tacoma",
    name: "Tech Startup Club",
    website: "https://github.com/UWTechStartUpClub",
    instagram: "techstartupuw",
    github: "UWTechStartUpClub",
  },
  {
    campus: "Tacoma",
    name: "HuSCII Developer Club",
    website: "https://dubnet.tacoma.uw.edu/student_community?a=1&club_id=35461",
    instagram: null,
  },
];
