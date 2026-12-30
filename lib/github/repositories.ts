import { z } from "zod";
import { queryGitHub, type GitHubOptions } from "./client";

const commitFields =
  "oid committedDate messageHeadline author { user { id login avatarUrl(size: 64) } }";
const commit = z.object({
  oid: z.string(),
  committedDate: z.iso.datetime(),
  messageHeadline: z.string(),
  author: z
    .object({
      user: z
        .object({ id: z.string(), login: z.string(), avatarUrl: z.string() })
        .nullable(),
    })
    .nullable(),
});
const history = z.object({
  nodes: z.array(commit),
  pageInfo: z.object({
    hasNextPage: z.boolean(),
    endCursor: z.string().nullable(),
  }),
});

function summarizeCommit(data: z.infer<typeof commit>) {
  return {
    sha: data.oid,
    date: data.committedDate,
    message: data.messageHeadline.slice(0, 300),
    author: data.author?.user ?? null,
  };
}

export type GitHubCommit = ReturnType<typeof summarizeCommit>;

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
      target: commit.extend({ history }),
    })
    .nullable(),
});

function stats(id: string, repo: z.infer<typeof repository>, changed: boolean) {
  const target = repo.defaultBranchRef?.target;
  const commits = target
    ? [target, ...target.history.nodes.filter((c) => c.oid !== target.oid)]
    : [];
  return {
    id,
    changed,
    commits: commits.map(summarizeCommit),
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
  heads = new Map<string, string>(),
) {
  const results: RepositoryStats[] = [];
  const failures: { id: string; reason: string }[] = [];
  const valid = ids.filter((id) => {
    if (/^[\w.-]+\/[\w.-]+$/.test(id)) return true;
    failures.push({ id, reason: "Invalid GitHub repository ID" });
    return false;
  });
  function historyFields(cursor: string | null = null, first = 100) {
    return `history(first: ${first}, after: ${JSON.stringify(cursor)}) {
      nodes { ${commitFields} }
      pageInfo { hasNextPage endCursor }
    }`;
  }
  const batchSize = 25;
  for (let start = 0; start < valid.length; start += batchSize) {
    const batch = valid.slice(start, start + batchSize);
    const fields = batch.map((id, index) => {
      const [owner, name] = id.split("/");
      return `r${index}: repository(owner: "${owner}", name: "${name}") {
        visibility stargazerCount forkCount isArchived isEmpty
        primaryLanguage { name }
        defaultBranchRef { name target { ... on Commit { ${commitFields} ${historyFields(null, heads.has(id) ? 1 : 100)} } } }
      }`;
    });
    const { data, errors } = await queryGitHub(
      `query { ${fields.join("\n")} }`,
      options,
    );

    // GitHub can return partial data alongside errors, even within one repository.
    for (const [index, id] of batch.entries()) {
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
        continue;
      }
      const target = parsed.data.defaultBranchRef?.target;
      // Pin subsequent pages to the same commit even if the branch moves.
      const changed = !target || heads.get(id) !== target.oid;
      if (target && changed) {
        const [owner, name] = id.split("/");
        while (target.history.pageInfo.hasNextPage) {
          const cursor = target.history.pageInfo.endCursor;
          if (!cursor) throw new Error(`Missing history cursor for ${id}`);
          const page = await queryGitHub(
            `query {
            repository(owner: "${owner}", name: "${name}") {
              visibility
              object(oid: ${JSON.stringify(target.oid)}) {
                ... on Commit { ${historyFields(cursor)} }
              }
            }
          }`,
            options,
          );
          const next = z
            .object({
              visibility: z.literal("PUBLIC"),
              object: z.object({ history }),
            })
            .safeParse(page.data.repository);
          if (page.errors.length || !next.success) {
            failures.push({
              id,
              reason: page.errors[0]?.message ?? "Incomplete commit history",
            });
            break;
          }
          target.history.nodes.push(...next.data.object.history.nodes);
          target.history.pageInfo = next.data.object.history.pageInfo;
        }
        if (target.history.pageInfo.hasNextPage) continue;
      }
      results.push(stats(id, parsed.data, changed));
    }
  }
  return { results, failures };
}
