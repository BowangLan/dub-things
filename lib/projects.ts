import directory from "@/data/directory.json";
export const projects = directory;
export type Project = (typeof projects)[number];
export type Summary = ReturnType<typeof summarize>;
export function summarize(p: Project) {
  const {
    id,
    name,
    category,
    campus,
    format,
    description,
    credits,
    people,
    date_shown,
  } = p;
  return {
    id,
    name,
    category,
    campus,
    format,
    description,
    credits,
    people,
    date_shown,
    repo: p.repos[0]?.url,
    stars: p.repos[0]?.stars ?? -1,
  };
}
export const source = "https://github.com/BowangLan/uw-student-projects";
