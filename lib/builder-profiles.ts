import type { Project } from "./services/projects";

export type Builder = Project["people"][number];

export function builderProfiles(builder: Builder) {
  return [
    { label: "Website", url: builder.website_url },
    { label: "GitHub", url: builder.github_profile_url },
    { label: "LinkedIn", url: builder.linkedin_url },
  ].flatMap(({ label, url }) => (url ? [{ label, url }] : []));
}
