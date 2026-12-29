import { Link } from "@/components/shared/navigation/link";
import { ArrowUpRight, GitCommitHorizontal, Star } from "lucide-react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import {
  lastCommitFirst,
  mostStarsFirst,
} from "@/components/projects/project-order";
import type { Summary } from "@/lib/services/projects";
import { ListHeading } from "./list-heading";
import { RelativeDate } from "./relative-date";

export function GitHubActivity({ projects }: { projects: Summary[] }) {
  const updates = projects
    .filter((p) => p.latestCommit)
    .sort(lastCommitFirst)
    .slice(0, 5);
  const starred = projects
    .filter((p) => p.stars > 0)
    .sort(mostStarsFirst)
    .slice(0, 5);

  return (
    <>
      <section className="min-w-0" aria-label="Recently Updated">
        <ListHeading title="Recently Updated" sort="Recently updated" />
        <ol className="divide-y">
          {updates.map((p) => (
            <li key={p.id} className="relative flex items-center gap-3 py-3.5">
              <ProjectMark p={p} />
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px]/5 font-semibold tracking-tight wrap-anywhere">
                  <Link
                    analytics={[
                      "project_open",
                      { project: p.id, source: "updated" },
                    ]}
                    href={"/projects/" + p.id}
                    prefetch="intent"
                    className="stretched-link after:absolute after:inset-0 hover:text-primary"
                  >
                    {p.name}
                  </Link>
                </h3>
                {p.latestCommit && (
                  <div className="flex items-center justify-between gap-2 text-xs/5">
                    <ExternalLink
                      analytics={[
                        "project_github",
                        { project: p.id, source: "updated" },
                      ]}
                      href={"https://github.com/" + p.latestCommit.repo}
                      title={p.latestCommit.repo}
                      className="relative z-10 flex min-w-0 items-center gap-1 text-muted-foreground hover:text-primary hover:underline"
                    >
                      <GitCommitHorizontal
                        size={16}
                        aria-hidden
                        className="shrink-0 text-primary"
                      />
                      <span className="sr-only">Latest GitHub Commit To </span>
                      <span className="truncate">{p.latestCommit.repo}</span>
                      <ArrowUpRight
                        size={13}
                        aria-hidden
                        className="shrink-0"
                      />
                    </ExternalLink>
                    <RelativeDate
                      value={new Date(p.latestCommit.timestamp).toISOString()}
                    />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
        {!updates.length && (
          <p className="mt-3 text-sm text-muted-foreground">
            No GitHub commits recorded yet.
          </p>
        )}
      </section>
      <section className="min-w-0" aria-label="Most Starred On GitHub">
        <ListHeading title="Most Starred On GitHub" sort="Most stars" />
        <ol>
          {starred.map((p, index) => (
            <li key={p.id}>
              <Link
                analytics={[
                  "project_open",
                  { project: p.id, source: "starred" },
                ]}
                href={"/projects/" + p.id}
                prefetch="intent"
                className="flex items-center gap-3 py-3 text-[15px] hover:text-primary"
              >
                <span className="w-4 text-center text-sm text-muted-foreground tabular-nums">
                  {index + 1}
                </span>
                <ProjectMark p={p} variant="bare" />
                <h3 className="font-medium tracking-tight wrap-anywhere">
                  {p.name}
                </h3>
                <span className="ml-auto flex items-center gap-1.5 text-sm tabular-nums">
                  <Star
                    size={14}
                    fill="currentColor"
                    aria-hidden
                    className="text-amber-500 dark:text-amber-300"
                  />
                  {p.stars}
                  <span className="sr-only"> Stars</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {!starred.length && (
          <p className="mt-3 text-sm text-muted-foreground">
            No GitHub stars recorded yet.
          </p>
        )}
      </section>
    </>
  );
}
