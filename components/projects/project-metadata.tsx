import { MapPin } from "lucide-react";
import type { Project } from "@/lib/services/projects";
import { cn } from "@/lib/utils";
import { CategoryTag } from "./categories/category-tag";
import { ProjectPlatform } from "./project-platform";

export function ProjectMetadata({
  project,
  className,
}: {
  project: Project;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.8125rem] text-muted-foreground sm:gap-x-4 sm:gap-y-2 sm:text-sm",
        className,
      )}
    >
      <CategoryTag category={project.category} />
      {project.campus && (
        <span className="flex items-center gap-1.5">
          <MapPin size={14} />
          {project.campus}
        </span>
      )}
      <ProjectPlatform format={project.format} />
    </div>
  );
}
