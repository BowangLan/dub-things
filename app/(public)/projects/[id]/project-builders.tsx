import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Project } from "@/lib/services/projects";
import { ResourceLinks } from "./resource-links";

export function ProjectBuilders({
  project,
  profiles,
}: {
  project: Project;
  profiles: Project["links"];
}) {
  const { credits, people } = project;
  const names = people.map(({ name }) => name);
  const listedNames = new Set([
    ...names,
    names.join(", "),
    new Intl.ListFormat("en-GB").format(names),
  ]);
  const extraCredits = credits
    .split(" · ")
    .filter((part) => !listedNames.has(part))
    .join(" · ");
  return (
    <div className="glass-surface min-w-0 divide-y border px-6 lg:col-start-2 lg:row-start-1 lg:row-span-2 [&>section]:py-5">
      {(people.length > 0 || credits) && (
        <section>
          <h2>Builders</h2>
          {people.map(({ id, name }) => (
            <Link
              key={id}
              href={"/builders?person=" + id}
              className="mt-4 flex items-center gap-3 text-sm font-medium wrap-anywhere hover:text-primary"
            >
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center bg-accent text-xs font-semibold text-accent-foreground"
              >
                {name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()}
              </span>
              {name}
              <ArrowRight size={16} className="ml-auto shrink-0 text-primary" />
            </Link>
          ))}
          {extraCredits && (
            <p className="mt-3 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
              {extraCredits}
            </p>
          )}
        </section>
      )}
      <ResourceLinks title="Profiles & Team Links" links={profiles} />
    </div>
  );
}
