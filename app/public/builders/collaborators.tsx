import { BuilderRow } from "@/components/builders/links/builder-row";
import type { Builder } from "@/lib/builder-profiles";

export function Collaborators({ people }: { people: Builder[] }) {
  if (!people.length) return null;
  const visibleCount = 5;
  return (
    <section>
      <h2 className="flex items-baseline gap-2">
        Collaborators
        <span className="text-sm font-normal tracking-normal text-muted-foreground tabular-nums">
          {people.length}
        </span>
      </h2>
      {people.slice(0, visibleCount).map((person) => (
        <BuilderRow key={person.id} {...person} />
      ))}
      {people.length > visibleCount && (
        <details className="group mt-2">
          <summary className="w-fit cursor-pointer py-3 text-sm font-medium text-primary hover:underline">
            <span className="group-open:hidden">
              Show {people.length - visibleCount} More
            </span>
            <span className="hidden group-open:inline">Show Fewer</span>
          </summary>
          {people.slice(visibleCount).map((person) => (
            <BuilderRow key={person.id} {...person} />
          ))}
        </details>
      )}
    </section>
  );
}
