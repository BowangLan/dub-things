import { memo } from "react";
import {
  categories,
  categoryStyles,
  type CategoryFilterName,
} from "@/components/projects/categories/categories";
import { Selection } from "@/components/shared/motion/selection";
import { displayLabel } from "@/lib/utils";
import type { Summary } from "@/lib/services/projects";
import { useFilters } from "@/components/projects/directory/change-filter";

export const CategoryFilter = memo(function CategoryFilter({
  category,
  matching,
}: {
  category: CategoryFilterName;
  matching: Summary[];
}) {
  const { changeFilter } = useFilters();
  const counts = new Map<CategoryFilterName, number>();
  for (const project of matching) {
    counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
  }
  return (
    <aside className="sticky top-(--controls-top) z-2 max-h-[calc(100dvh-var(--controls-top))] self-start overflow-y-auto max-lg:hidden">
      <h2 className="mb-4 ml-2.5 text-[13px] leading-8 tracking-[-0.015em] text-foreground">
        Categories
      </h2>
      {categories.map((name) => {
        const [Icon] = categoryStyles[name];
        const all = name === "All projects";
        return (
          <button
            key={name}
            className="group transition-link relative isolate my-0.5 flex h-[35px] w-full items-center gap-[9px] px-2.5 text-[13px] font-[480] tracking-[-0.015em] whitespace-nowrap text-category aria-pressed:font-semibold aria-pressed:text-accent-foreground pointer-fine:not-aria-pressed:hover:frosted-glass pointer-fine:not-aria-pressed:hover:text-foreground"
            aria-pressed={category === name}
            onClick={() => changeFilter("category", all ? "" : name)}
          >
            {category === name && <Selection group="category" />}
            <Icon size={15} />
            {displayLabel(name)}
            <span className="ml-auto text-[12px] text-muted-foreground tabular-nums group-aria-pressed:text-inherit pointer-fine:group-hover:text-inherit">
              {all ? matching.length : (counts.get(name) ?? 0)}
            </span>
          </button>
        );
      })}
    </aside>
  );
});
