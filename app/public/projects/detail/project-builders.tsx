import { BuilderRow } from "@/components/builders/links/builder-row";
import { BuilderProfiles } from "@/components/builders/links/builder-profiles";
import type { Project } from "@/lib/services/projects";
import { ResourceLinks } from "@/components/shared/details/resource-links";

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
    <div className="frosted-glass min-w-0 divide-y border px-4 sm:px-6 lg:col-start-2 lg:row-start-1 lg:row-span-2 [&>section]:py-4 sm:[&>section]:py-5">
      {(people.length > 0 || credits) && (
        <section>
          <h2>Builders</h2>
          {people.map((builder) => (
            <div key={builder.id}>
              <BuilderRow id={builder.id} name={builder.name} />
              <BuilderProfiles builder={builder} className="ml-12" />
            </div>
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
