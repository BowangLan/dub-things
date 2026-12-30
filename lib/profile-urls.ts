const reserved = new Set([
  "about",
  "account",
  "actions",
  "apps",
  "codespaces",
  "collections",
  "contact",
  "copilot",
  "dashboard",
  "enterprise",
  "events",
  "explore",
  "features",
  "issues",
  "join",
  "login",
  "logout",
  "marketplace",
  "new",
  "notifications",
  "organizations",
  "orgs",
  "pricing",
  "projects",
  "pulls",
  "repositories",
  "search",
  "security",
  "sessions",
  "settings",
  "signup",
  "site",
  "sponsors",
  "stars",
  "support",
  "teams",
  "topics",
  "trending",
  "users",
]);

export function isGitHubLogin(value: string) {
  return (
    value.length <= 39 &&
    /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(value) &&
    !reserved.has(value.toLowerCase())
  );
}

const githubRoot = "https://github.com/";

export function githubLogin(url: string) {
  if (!url.startsWith(githubRoot)) return null;
  const login = url.slice(githubRoot.length);
  return isGitHubLogin(login) ? login.toLowerCase() : null;
}

export const socialProfiles = {
  github_profile_url: {
    example: "https://github.com/username",
    valid: (url: string) => githubLogin(url) !== null,
    message:
      "Use https://github.com/username with no trailing slash or repository path.",
  },
  linkedin_url: {
    example: "https://www.linkedin.com/in/username/",
    valid: (url: string) =>
      /^https:\/\/www\.linkedin\.com\/in\/(?=.{3,100}\/$)[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*\/$/.test(
        url,
      ),
    message:
      "Use https://www.linkedin.com/in/username/ with a personal profile slug and a trailing slash.",
  },
};
