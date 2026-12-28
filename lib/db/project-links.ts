import type { InValue } from "@libsql/client";
import { check } from "./edit";

export function repositoryLinks(value: string) {
  const repos = value.split(/\s+/).filter(Boolean);
  check(repos.length <= 20, "Use up to 20 GitHub repositories.");
  const unique = new Map<string, string>();
  for (const link of repos) {
    check(
      link.length <= 256 &&
        /^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(link) &&
        !/\/\.{1,2}$/.test(link),
      "Use https://github.com/owner/repository for each repository.",
    );
    unique.set(link.toLowerCase(), link);
  }
  return [...unique.values()];
}

export function linkRepositories(
  run: (sql: string, ...args: InValue[]) => void,
  project: string,
  links: string[],
) {
  for (const link of links) {
    const id = link.slice("https://github.com/".length);
    run(
      "INSERT INTO repositories(id,url) VALUES (?,?) ON CONFLICT(id) DO NOTHING",
      id,
      link,
    );
    run(
      "INSERT INTO project_repositories SELECT ?,id FROM repositories WHERE id=?",
      project,
      id,
    );
  }
}
