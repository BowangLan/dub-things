import { CircleCheck, CircleDashed, MapPin } from "lucide-react";
import type { Project } from "@/lib/services/projects";
import { cn } from "@/lib/utils";
import { CategoryTag } from "./categories/category-tag";
import { ProjectPlatform } from "./project-platform";

export function ProjectMetadata({
  project,
  className,
  showClaimStatus = false,
}: {
  project: Pick<Project, "category" | "campus" | "format"> &
    Partial<Pick<Project, "claimed">>;
  className?: string;
  showClaimStatus?: boolean;
}) {
  const ClaimIcon = project.claimed ? CircleCheck : CircleDashed;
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
      {showClaimStatus && (
        <span className="flex items-center gap-1.5">
          <ClaimIcon size={14} aria-hidden="true" />
          {project.claimed ? "Claimed" : "Unclaimed"}
        </span>
      )}
    </div>
  );
}
