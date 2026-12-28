import { memo } from "react";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Card } from "@/components/ui/card/card";
import { CardContent } from "@/components/ui/card/card-content";
import { CardFooter } from "@/components/ui/card/card-footer";
import Link from "next/link";
import { ProjectPlatform } from "@/components/projects/project-platform";
import type { Summary } from "@/lib/services/projects";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { CategoryTag } from "@/components/projects/categories/category-tag";
import { Github } from "@/components/shared/icons/github";

export const ProjectCard = memo(function ProjectCard({ p }: { p: Summary }) {
  return (
    <Card as="article" className="project-card glass-surface">
      <CardContent className="flex min-w-0 items-center gap-3">
        <ProjectMark p={p} />
        <div className="min-w-0 flex-1">
          <h3>
            <Link href={"/projects/" + p.id} prefetch={false}>
              {p.name}
            </Link>
          </h3>
          <p
            className="mt-0.5 truncate text-xs text-muted-foreground"
            title={p.credits}
          >
            {p.credits}
          </p>
        </div>
      </CardContent>
      <CardContent className="description">{p.description}</CardContent>
      <CardFooter className="mt-auto flex-wrap gap-2 border-0 pt-0">
        <CategoryTag category={p.category} />
        <span className="ml-auto text-xs text-muted-foreground">
          <ProjectPlatform format={p.format} />
        </span>
        {p.repo && (
          <ExternalLink
            className="relative z-10 text-muted-foreground hover:text-primary"
            aria-label={p.name + " On GitHub"}
            href={p.repo}
          >
            <Github />
          </ExternalLink>
        )}
      </CardFooter>
    </Card>
  );
});
