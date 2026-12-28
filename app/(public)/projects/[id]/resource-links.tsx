import { ArrowUpRight, Link2 } from "lucide-react";
import { Github } from "@/components/shared/icons/github";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import type { Project } from "@/lib/services/projects";

export function ResourceLinks({
  links,
  title,
}: {
  links: Project["links"];
  title: string;
}) {
  if (!links.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="mt-2 divide-y divide-border/60">
        {links.map(({ url }) => (
          <li key={url}>
            <ExternalLink
              className="flex items-center gap-2.5 py-2.5 text-sm wrap-anywhere text-muted-foreground hover:text-primary [&_svg]:shrink-0"
              href={url}
            >
              {url.startsWith("https://github.com/") ? (
                <Github />
              ) : (
                <Link2 size={16} />
              )}
              {url.replace(/^https?:\/\/(www\.)?/, "")}
              <ArrowUpRight size={15} className="ml-auto" />
            </ExternalLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
