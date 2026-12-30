import { ArrowRight } from "lucide-react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ProjectActions } from "@/components/projects/project-actions";
import { ProjectMetadata } from "@/components/projects/project-metadata";
import { Link } from "@/components/shared/navigation/link";
import { projectUrl } from "@/lib/seo";
import type { Project } from "@/lib/services/projects";

export function BuilderProject({ project }: { project: Project }) {
  return (
    <article className="border-t py-5 sm:py-6">
      <h3>
        <Link
          href={projectUrl(project.id)}
          className="group transition-link flex min-h-11 items-center gap-3 text-xl/6 font-semibold tracking-tight hover:text-primary sm:text-2xl"
        >
          <ProjectMark p={project} />
          {project.name}
          <ArrowRight
            className="shrink-0 text-primary fine-motion:transition-transform fine-motion:duration-150 fine-motion:ease-(--ease-out) fine-motion:group-hover:translate-x-1"
            size={18}
            aria-hidden
          />
        </Link>
      </h3>
      <p className="mt-3 max-w-prose text-[0.9375rem]/6 text-pretty wrap-anywhere text-foreground/85 sm:text-base/6.5">
        {project.description}
      </p>
      <ProjectMetadata project={project} className="mt-3" />
      <ProjectActions p={project} compact />
    </article>
  );
}
