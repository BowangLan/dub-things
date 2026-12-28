import { ArrowUpRight, Star, GitFork, Scale } from "lucide-react";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Github } from "@/components/shared/icons/github";
import { Button } from "@/components/ui/controls/button";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/services/projects";

export function ProjectActions({ p }: { p: Project }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 empty:hidden sm:mt-6 sm:gap-3">
      {p.url && (
        <Button
          className="min-h-11 h-auto gap-2 px-3 text-sm sm:min-h-10 sm:px-4"
          asChild
        >
          <ExternalLink href={p.url}>
            Visit Project <ArrowUpRight />
          </ExternalLink>
        </Button>
      )}
      {p.repos.map((repo) => (
        <div
          key={repo.id}
          className={cn(
            "contents",
            p.repos.length > 1 &&
              "flex basis-full flex-wrap items-center gap-4",
          )}
        >
          <Button
            className="min-h-11 h-auto max-w-full shrink gap-2 px-3 text-sm whitespace-normal wrap-anywhere sm:min-h-10 sm:px-4"
            variant={p.url ? "outline" : "default"}
            asChild
          >
            <ExternalLink href={repo.url}>
              <Github /> {p.repos.length > 1 ? repo.id : "GitHub"}{" "}
              <ArrowUpRight />
            </ExternalLink>
          </Button>
          <div className="flex flex-wrap items-center gap-3 text-[0.8125rem] text-muted-foreground empty:hidden sm:text-sm [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
            {repo.stars != null && (
              <span>
                <Star size={15} />
                {repo.stars}
                <span className="sr-only"> Stars</span>
              </span>
            )}
            {repo.forks != null && (
              <span>
                <GitFork size={15} />
                {repo.forks}
                <span className="sr-only"> Forks</span>
              </span>
            )}
            {repo.license && (
              <span className="wrap-anywhere">
                <Scale size={15} />
                {repo.license}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
