import { socialProfiles } from "./profile-urls";
import type { Project } from "./services/projects";

export type Builder = Project["people"][number];

export function builderProfiles(builder: Builder) {
  return [
    { label: "Website", url: builder.website_url },
    {
      label: "GitHub",
      url:
        builder.github_profile_url &&
        socialProfiles.github_profile_url.valid(builder.github_profile_url)
          ? builder.github_profile_url
          : null,
    },
    {
      label: "LinkedIn",
      url:
        builder.linkedin_url &&
        socialProfiles.linkedin_url.valid(builder.linkedin_url)
          ? builder.linkedin_url
          : null,
    },
  ].flatMap(({ label, url }) => (url ? [{ label, url }] : []));
}
