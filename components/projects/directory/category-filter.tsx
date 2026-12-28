import { memo } from "react";
import {
  categories,
  categoryStyles,
  type CategoryFilterName,
} from "@/components/projects/categories/categories";
import { Selection } from "@/components/shared/motion/selection";
import { displayLabel } from "@/lib/utils";
import type { Summary } from "@/lib/services/projects";
import { changeFilter } from "@/components/projects/directory/change-filter";

export const CategoryFilter = memo(function CategoryFilter({
  category,
  matching,
}: {
  category: CategoryFilterName;
  matching: Summary[];
}) {
  const counts = new Map<CategoryFilterName, number>();
  for (const project of matching) {
    counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
  }
  return (
    <aside>
      <h2>Categories</h2>
      {categories.map((name) => {
        const [Icon] = categoryStyles[name];
        const all = name === "All projects";
        return (
          <button
            key={name}
            aria-pressed={category === name}
            onClick={() => changeFilter("category", all ? "" : name)}
          >
            {category === name && <Selection group="category" />}
            <Icon size={15} />
            {displayLabel(name)}
            <span>{all ? matching.length : (counts.get(name) ?? 0)}</span>
          </button>
        );
      })}
    </aside>
  );
});
