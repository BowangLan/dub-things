import { expect, test } from "bun:test";
import { Invalid } from "../lib/db/edit";
import { validatePersonLinks } from "../lib/db/person-links";

test("personal profiles allow partial updates and portfolio paths", () => {
  validatePersonLinks({});
  validatePersonLinks({ github_profile_url: null });
  validatePersonLinks({
    github_profile_url: "https://github.com/Example-1/",
    linkedin_url: "https://www.linkedin.com/in/example-dev/",
    website_url: "https://example-1.github.io/portfolio/",
  });
});

test("profiles reject other link types, non-HTTPS URLs and credentials", () => {
  for (const github_profile_url of [
    "https://github.com/owner/repo",
    "https://github.com/orgs",
    "https://github.com/orgs/example",
    "https://github.com/login",
    "https://github.com/example?tab=repositories",
    "https://github.com/example#readme",
    "https://github.com/bad--name",
    "https://github.com.evil.example/owner",
  ]) {
    expect(() => validatePersonLinks({ github_profile_url })).toThrow(Invalid);
  }
  for (const linkedin_url of [
    "https://www.linkedin.com/company/example",
    "https://www.linkedin.com/in/",
    "https://www.linkedin.com/in/example/posts",
    "https://www.linkedin.com/in/example?trk=feed",
    "https://www.linkedin.com/posts/example",
  ]) {
    expect(() => validatePersonLinks({ linkedin_url })).toThrow(Invalid);
  }
  for (const website_url of [
    "http://example.org/",
    "https://a:b@example.org/",
    "https://github.com/owner/repo",
    "https://www.linkedin.com./in/example",
    "https://lnkd.in/example",
  ]) {
    expect(() => validatePersonLinks({ website_url })).toThrow(Invalid);
  }
});
