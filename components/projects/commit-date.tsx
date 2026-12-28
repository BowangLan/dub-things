import { GitCommitHorizontal } from "lucide-react";
import type { Summary } from "@/lib/services/projects";

const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function CommitDate({
  commit,
}: {
  commit: NonNullable<Summary["latestCommit"]>;
}) {
  const iso = new Date(commit.timestamp).toISOString();
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      <GitCommitHorizontal size={16} className="shrink-0 text-primary" />
      <span className="sr-only">Latest GitHub Commit To </span>
      <span className="truncate" title={commit.repo}>
        {commit.repo}
      </span>
      <time
        className="ml-auto shrink-0 pl-1 tabular-nums"
        dateTime={iso}
        title={iso}
      >
        {date.format(commit.timestamp)}
      </time>
    </span>
  );
}
