import { check, url } from "./edit";

export interface PersonLinks {
  linkedin_url?: string | null;
  github_profile_url?: string | null;
  website_url?: string | null;
}

const githubPath =
  /^https:\/\/(?:www\.)?github\.com\/([a-z\d](?:[a-z\d-]{0,37}[a-z\d])?)\/?$/i;
const reserved = new Set([
  "about",
  "apps",
  "collections",
  "contact",
  "dashboard",
  "enterprise",
  "events",
  "explore",
  "features",
  "issues",
  "join",
  "login",
  "marketplace",
  "notifications",
  "orgs",
  "organizations",
  "pricing",
  "pulls",
  "search",
  "security",
  "settings",
  "signup",
  "sponsors",
  "stars",
  "topics",
  "trending",
  "users",
]);

export function validatePersonLinks({
  linkedin_url,
  github_profile_url,
  website_url,
}: PersonLinks) {
  if (linkedin_url != null) {
    check(
      /^https:\/\/(?:www\.)?linkedin\.com\/in\/[\p{L}\p{N}_-]+\/?$/iu.test(
        url(linkedin_url),
      ),
      "Use a LinkedIn profile URL such as https://www.linkedin.com/in/name.",
    );
  }
  if (github_profile_url != null) {
    const login = githubPath.exec(url(github_profile_url))?.[1];
    check(
      login && !login.includes("--") && !reserved.has(login.toLowerCase()),
      "Use a GitHub profile URL such as https://github.com/username.",
    );
  }
  if (website_url != null) {
    const { hostname } = new URL(url(website_url));
    check(
      !/(^|\.)(github\.com|linkedin\.com|lnkd\.in)\.?$/i.test(hostname),
      "Use a personal website or portfolio URL.",
    );
  }
}
