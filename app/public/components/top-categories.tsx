import { Link } from "@/components/shared/navigation/link";
import { categoryStyles } from "@/components/projects/categories/categories";
import type { Summary } from "@/lib/services/projects";
import { displayLabel } from "@/lib/utils";

export function TopCategories({ projects }: { projects: Summary[] }) {
  const counts = new Map<Summary["category"], number>();
  for (const { category } of projects)
    counts.set(category, (counts.get(category) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <section
      aria-labelledby="top-categories"
      className="md:max-lg:col-span-full"
    >
      <h2 id="top-categories" className="mb-1 border-b pb-3 text-xl">
        Top Categories
      </h2>
      <div className="md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-x-10">
        {top.map(([category, count]) => {
          const [Icon] = categoryStyles[category];
          return (
            <Link
              key={category}
              analytics={["home_category", { category }]}
              href={"/projects?" + new URLSearchParams({ category })}
              className="flex items-center gap-3 py-3 text-sm font-medium hover:text-primary"
            >
              <Icon size={17} aria-hidden className="text-muted-foreground" />
              {displayLabel(category)}
              <span className="ml-auto text-muted-foreground tabular-nums">
                {count}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
