import Link from "next/link";
import { Star } from "lucide-react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { CommitDate } from "@/components/projects/commit-date";
import {
  lastCommitFirst,
  mostStarsFirst,
} from "@/components/projects/project-order";
import type { Summary } from "@/lib/services/projects";
import { ListHeading } from "./list-heading";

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
            <li key={p.id}>
              <Link
                href={"/projects/" + p.id}
                prefetch={false}
                className="flex items-center gap-3 py-3.5 hover:text-primary"
              >
                <ProjectMark p={p} />
                <div className="min-w-0 flex-1">
                  <h3 className="mb-1 text-[15px] font-semibold tracking-tight wrap-anywhere">
                    {p.name}
                  </h3>
                  {p.latestCommit && <CommitDate commit={p.latestCommit} />}
                </div>
              </Link>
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
                href={"/projects/" + p.id}
                prefetch={false}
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
