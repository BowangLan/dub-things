import type { Client } from "@libsql/client";
import { repositoryHeads, saveRepositoryStats } from "../db/repositories";
import type { GitHubOptions } from "../github/client";
import { fetchRepositoryStats } from "../github/repositories";

export async function syncGitHub(
  client: Client,
  options: GitHubOptions & { dryRun: boolean; full?: boolean },
) {
  const { ids, heads } = await repositoryHeads(client);
  const { results, failures } = await fetchRepositoryStats(
    ids,
    options,
    options.full ? undefined : heads,
  );
  if (!options.dryRun) await saveRepositoryStats(client, results);
  return { results, failures };
}
