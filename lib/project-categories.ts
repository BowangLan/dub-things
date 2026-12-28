export const projectCategories = [
  "Campus life",
  "Campus services",
  "Careers & research",
  "Courses & registration",
  "Degree planning",
  "Food & dining",
  "Housing",
  "Maps & transport",
  "Marketplaces",
  "Social & clubs",
  "Study & coursework",
] as const;

export type ProjectCategory = (typeof projectCategories)[number];
