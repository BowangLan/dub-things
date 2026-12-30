import { expect, test } from "bun:test";
import { Invalid } from "../lib/db/edit";
import { validatePersonLinks } from "../lib/db/person-links";

test("personal profiles allow partial updates and portfolio paths", () => {
  validatePersonLinks({});
  validatePersonLinks({
    github_profile_url: "https://github.com/a",
    linkedin_url: "https://www.linkedin.com/in/abc/",
  });
  validatePersonLinks({
    github_profile_url: "https://github.com/" + "a".repeat(39),
    linkedin_url: "https://www.linkedin.com/in/" + "b".repeat(100) + "/",
  });
  validatePersonLinks({ github_profile_url: null });
  validatePersonLinks({
    github_profile_url: "https://github.com/Example-1",
    linkedin_url: "https://www.linkedin.com/in/example-dev/",
    website_url: "https://example-1.github.io/portfolio/",
  });
});

test("profiles reject other link types, non-HTTPS URLs and credentials", () => {
  for (const github_profile_url of [
    "https://www.github.com/example",
    "https://github.com/example/",
    "https://github.com/new",
    "https://github.com/Settings",
    "https://github.com/-example",
    "https://github.com/example-",
    "https://github.com/example_dev",
    "https://github.com/" + "a".repeat(40),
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
    "https://linkedin.com/in/example/",
    "https://www.linkedin.com/in/example",
    "https://www.linkedin.com/in/a/",
    "https://www.linkedin.com/in/-example/",
    "https://www.linkedin.com/in/example-/",
    "https://www.linkedin.com/in/example--dev/",
    "https://www.linkedin.com/in/___/",
    "https://www.linkedin.com/in/example_dev/",
    "https://www.linkedin.com/in/abc%2Fdef/",
    "https://www.linkedin.com/in/" + "a".repeat(101) + "/",
    "https://www.linkedin.com/in/example/#about",
    "https://www.linkedin.com/in/example/?trk=gh",
    "https://www.linkedin.com:443/in/example/",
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
