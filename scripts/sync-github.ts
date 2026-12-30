import { parseArgs } from "node:util";
import { database } from "../lib/db/client";
import { syncGitHub } from "../lib/services/sync-github";

async function main() {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
      "profiles-only": { type: "boolean", default: false },
      full: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
    },
  });
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token)
    throw new Error(
      "Set GITHUB_TOKEN or GH_TOKEN to read public repositories.",
    );
  const dryRun = values["dry-run"];
  const client = database();
  try {
    const {
      results,
      failures,
      profileFailures,
      accountCount,
      changes,
      review,
      conflicts,
    } = await syncGitHub(client, {
      token,
      dryRun,
      full: values.full,
      profilesOnly: values["profiles-only"],
    });
    if (dryRun && results.length)
      console.table(
        results.map(({ commits, ...stats }) => ({
          ...stats,
          fetchedCommits: commits.length,
        })),
      );
    if (review.length)
      console.log(
        `${review.length} website candidates need review. Use --dry-run to inspect.`,
      );
    if (dryRun && review.length) console.table(review);
    if (dryRun && changes.length) console.table(changes);
    console.log(
      `${dryRun ? "Would refresh" : "Refreshed"} ${accountCount} accounts. Planned ${changes.length} builder updates.`,
    );
    for (const failure of profileFailures)
      console.error(failure.id + ": " + failure.reason);
    for (const conflict of conflicts) console.error(conflict);
    if (profileFailures.length || conflicts.length) process.exitCode = 1;
    if (values["profiles-only"]) return;
    const changed = results.filter((r) => r.changed);
    console.log(
      `Read ${changed.length} branch histories and reused ${results.length - changed.length} unchanged histories.`,
    );
    for (const { id, reason } of failures) console.error(`${id}: ${reason}`);
    console.log(
      `${dryRun ? "Would update" : "Updated"} ${results.length} repositories. Skipped ${failures.length}.`,
    );
    if (failures.length) process.exitCode = 1;
  } finally {
    client.close();
  }
}

if (import.meta.main) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
