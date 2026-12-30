import { socialProfiles } from "../profile-urls";
import { check, url } from "./edit";

export interface PersonLinks {
  linkedin_url?: string | null;
  github_profile_url?: string | null;
  website_url?: string | null;
}

export function validatePersonLinks(links: PersonLinks) {
  for (const field of ["github_profile_url", "linkedin_url"] as const) {
    const value = links[field];
    const format = socialProfiles[field];
    if (value != null) check(format.valid(value), format.message);
  }
  const { website_url } = links;
  if (website_url != null) {
    const { hostname } = new URL(url(website_url));
    check(
      !/(^|\.)(github\.com|linkedin\.com|lnkd\.in)\.?$/i.test(hostname),
      "Use a personal website or portfolio URL.",
    );
  }
}
