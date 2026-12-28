import type { Client } from "@libsql/client";
import { repositoryIds, saveRepositoryStats } from "../db/repositories";
import type { GitHubOptions } from "../github/client";
import { fetchRepositoryStats } from "../github/repositories";

export async function syncGitHub(
  client: Client,
  options: GitHubOptions & { dryRun: boolean },
) {
  const ids = await repositoryIds(client);
  const { results, failures } = await fetchRepositoryStats(ids, options);
  if (!options.dryRun) await saveRepositoryStats(client, results);
  return { results, failures };
}
