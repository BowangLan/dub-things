import { track } from "@/lib/analytics";
import { ProjectLike } from "@/components/projects/project-like";
import { ArrowUpRight } from "lucide-react";
import { CommitDate } from "../commit-date";
import { cn, displayUrl } from "@/lib/utils";
import { memo } from "react";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Card } from "@/components/ui/card/card";
import { CardContent } from "@/components/ui/card/card-content";
import { CardFooter } from "@/components/ui/card/card-footer";
import { Link } from "@/components/shared/navigation/link";
import { PlatformLabel } from "@/components/projects/project-platform";
import type { Summary } from "@/lib/services/projects";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { CategoryTag } from "@/components/projects/categories/category-tag";
import { Github } from "@/components/shared/icons/github";

export const ProjectCard = memo(function ProjectCard({
  p,
  list,
  showCommit,
}: {
  p: Summary;
  list: boolean;
  showCommit?: boolean;
}) {
  const click = { project: p.id, source: list ? "list" : "grid" } as const;
  const website = p.url ? displayUrl(p.url) : "";
  return (
    <Card
      as="article"
      className={cn(
        "frosted-glass! relative min-w-0 transition-[border-color] ease-[ease] focus-within:border-primary/60 pointer-fine:hover:border-primary/60",
        list &&
          "wide-list:grid wide-list:grid-cols-[1fr_1.25fr_205px] wide-list:items-center wide-list:gap-0 wide-list:pb-4!",
      )}
    >
      <CardContent className="flex min-w-0 items-center gap-3">
        <ProjectMark p={p} />
        <div className="min-w-0 flex-1">
          <h3 className="transition-link text-[15px]/[1.3] font-semibold tracking-tight pointer-fine:group-hover/card:text-primary">
            <Link
              className="stretched-link after:absolute after:inset-0"
              analytics={["project_open", click]}
              href={"/projects/" + p.id}
              prefetch="intent"
            >
              {p.name}
            </Link>
          </h3>
          {showCommit && p.latestCommit ? (
            <CommitDate commit={p.latestCommit} />
          ) : (
            <p
              className="mt-0.5 truncate text-xs text-muted-foreground"
              title={p.credits}
            >
              {p.credits}
            </p>
          )}
        </div>
      </CardContent>
      <CardContent
        className={cn(
          "min-w-0 text-[13px] wrap-anywhere text-description",
          list && !website && "compact:hidden",
        )}
      >
        <p className={cn(list && "compact:hidden")}>{p.description}</p>
        {website && p.url && (
          <ExternalLink
            className={cn(
              "transition-link relative z-10 mt-2 inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground hover:text-primary",
              list && "compact:mt-0",
            )}
            analytics={["project_visit", click]}
            href={p.url}
            title={website}
          >
            <span className="truncate">{website}</span>
            <ArrowUpRight size={13} className="shrink-0" aria-hidden="true" />
          </ExternalLink>
        )}
      </CardContent>
      <CardFooter
        className={cn(
          "mt-auto flex-wrap gap-2 border-0 pt-0",
          list &&
            "wide-list:mt-0 wide-list:pb-0 wide-list:border-none wide-list:border-current",
        )}
      >
        <CategoryTag category={p.category} />
        <span className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {p.platforms.map((platform) => (
            <PlatformLabel key={platform} platform={platform} />
          ))}
        </span>
        {p.repo && (
          <ExternalLink
            className="relative z-10 text-muted-foreground hover:text-primary"
            aria-label={p.name + " On GitHub"}
            analytics={["project_github", click]}
            href={p.repo}
          >
            <Github />
          </ExternalLink>
        )}
        <ProjectLike
          project={p}
          compact
          onSaved={(liked) =>
            void track(liked ? "project_like" : "project_unlike", click)
          }
        />
      </CardFooter>
    </Card>
  );
});
