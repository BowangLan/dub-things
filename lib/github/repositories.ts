import { z } from "zod";
import { queryGitHub, type GitHubOptions } from "./client";

const repository = z.object({
  visibility: z.literal("PUBLIC"),
  stargazerCount: z.int().nonnegative(),
  forkCount: z.int().nonnegative(),
  isArchived: z.boolean(),
  primaryLanguage: z.object({ name: z.string() }).nullable(),
  isEmpty: z.boolean(),
  defaultBranchRef: z
    .object({
      name: z.string(),
      target: z.object({ committedDate: z.iso.datetime() }),
    })
    .nullable(),
});

function stats(id: string, repo: z.infer<typeof repository>) {
  return {
    id,
    stars: repo.stargazerCount,
    forks: repo.forkCount,
    latest_commit_at: repo.defaultBranchRef?.target.committedDate ?? null,
    default_branch: repo.defaultBranchRef?.name ?? null,
    primary_language: repo.primaryLanguage?.name ?? null,
    archived: repo.isArchived,
  };
}

export type RepositoryStats = ReturnType<typeof stats>;

export async function fetchRepositoryStats(
  ids: string[],
  options: GitHubOptions,
) {
  const results: RepositoryStats[] = [];
  const failures: { id: string; reason: string }[] = [];
  const valid = ids.filter((id) => {
    if (/^[\w.-]+\/[\w.-]+$/.test(id)) return true;
    failures.push({ id, reason: "Invalid GitHub repository ID" });
    return false;
  });
  const batchSize = 25;
  for (let start = 0; start < valid.length; start += batchSize) {
    const batch = valid.slice(start, start + batchSize);
    const fields = batch.map((id, index) => {
      const [owner, name] = id.split("/");
      return `r${index}: repository(owner: "${owner}", name: "${name}") {
        visibility stargazerCount forkCount isArchived isEmpty
        primaryLanguage { name }
        defaultBranchRef { name target { ... on Commit { committedDate } } }
      }`;
    });
    const { data, errors } = await queryGitHub(
      `query { ${fields.join("\n")} }`,
      options,
    );

    // GitHub can return partial data alongside errors, even within one repository.
    batch.forEach((id, index) => {
      const alias = `r${index}`;
      const error = errors.find((error) => error.path?.[0] === alias);
      const parsed = repository.safeParse(data[alias]);
      if (
        error ||
        !parsed.success ||
        (!parsed.data.isEmpty && !parsed.data.defaultBranchRef)
      ) {
        failures.push({
          id,
          reason:
            error?.message ??
            "Unavailable or incomplete public repository data",
        });
      } else {
        results.push(stats(id, parsed.data));
      }
    });
  }
  return { results, failures };
}
