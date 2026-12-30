import type { Client } from "@libsql/client";
import { repositoryHeads, saveRepositoryStats } from "../db/repositories";
import { accountTargets, planAccounts } from "../db/github-accounts";
import { fetchAccounts } from "../github/accounts";
import type { GitHubOptions } from "../github/client";
import { fetchRepositoryStats } from "../github/repositories";

export async function syncGitHub(
  client: Client,
  options: GitHubOptions & {
    dryRun: boolean;
    full?: boolean;
    profilesOnly?: boolean;
    checkHost?: (hostname: string) => Promise<boolean>;
  },
) {
  const { ids, heads } = options.profilesOnly
    ? { ids: [], heads: undefined }
    : await repositoryHeads(client);
  const { results, failures } = await fetchRepositoryStats(
    ids,
    options,
    options.full ? undefined : heads,
  );
  const targets = await accountTargets(client, results);
  const accounts = await fetchAccounts(targets.ids, targets.logins, options);
  const plan = await planAccounts(
    targets,
    accounts.profiles,
    options.checkHost,
  );
  if (!options.dryRun)
    await saveRepositoryStats(client, results, new Date(), plan);
  return {
    results,
    failures,
    profileFailures: accounts.failures,
    accountCount: plan.accounts.length,
    changes: plan.changes,
    review: plan.review,
    conflicts: plan.conflicts,
  };
}
