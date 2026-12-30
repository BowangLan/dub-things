import { ProjectLike } from "@/components/projects/project-like";
import { ArrowUpRight, Globe, Star, GitFork, Scale } from "lucide-react";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Github } from "@/components/shared/icons/github";
import { Button } from "@/components/ui/controls/button";
import { cn, displayUrl } from "@/lib/utils";
import type { Project } from "@/lib/services/projects";

const externalArrowClass =
  "shrink-0 opacity-75 transition-transform duration-150 ease-(--ease-out) fine-motion:group-hover/button:translate-x-0.5 fine-motion:group-hover/button:-translate-y-0.5";

export function ProjectActions({
  p,
  compact = false,
}: {
  p: Project;
  compact?: boolean;
}) {
  const linkClass = compact
    ? "h-auto min-h-11 max-w-full min-w-0 shrink px-0 text-sm sm:pointer-fine:min-h-8"
    : "min-h-11 h-auto max-w-full min-w-0 shrink gap-2 px-3.5 text-sm sm:min-h-10 sm:px-4";
  const website = p.url ? displayUrl(p.url) : "";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center empty:hidden",
        compact ? "mt-2 gap-x-5 gap-y-1" : "mt-4 gap-2 sm:mt-6 sm:gap-3",
      )}
    >
      <ProjectLike project={p} compact={compact} />
      {website && p.url && (
        <Button
          className={linkClass}
          variant={compact ? "link" : "default"}
          asChild
        >
          <ExternalLink href={p.url} title={website}>
            <Globe className="shrink-0" aria-hidden="true" />
            <span className="sr-only">Visit Project: </span>
            <span className="truncate">{website}</span>
            <ArrowUpRight className={externalArrowClass} aria-hidden="true" />
          </ExternalLink>
        </Button>
      )}
      {p.repos.map((repo) => {
        const label = repo.id || displayUrl(repo.url);
        return (
          <div
            key={repo.id}
            className={cn(
              "contents",
              p.repos.length > 1 &&
                "flex basis-full flex-wrap items-center gap-4",
            )}
          >
            <Button
              className={linkClass}
              variant={compact ? "link" : website ? "outline" : "default"}
              asChild
            >
              <ExternalLink href={repo.url} title={label}>
                <Github />
                <span className="sr-only">GitHub: </span>
                <span className="truncate">{label}</span>
                <ArrowUpRight
                  className={externalArrowClass}
                  aria-hidden="true"
                />
              </ExternalLink>
            </Button>
            <div className="flex flex-wrap items-center gap-3 text-[0.8125rem] text-muted-foreground tabular-nums empty:hidden sm:text-sm [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
              {repo.stars != null && (
                <span>
                  <Star size={15} aria-hidden="true" />
                  {repo.stars}
                  <span className="sr-only"> Stars</span>
                </span>
              )}
              {repo.forks != null && (
                <span>
                  <GitFork size={15} aria-hidden="true" />
                  {repo.forks}
                  <span className="sr-only"> Forks</span>
                </span>
              )}
              {repo.license && (
                <span className="wrap-anywhere">
                  <Scale size={15} aria-hidden="true" />
                  {repo.license}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
