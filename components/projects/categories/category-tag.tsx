import { categoryStyles } from "@/components/projects/categories/categories";
import { Badge } from "@/components/ui/display/badge";
import type { ProjectCategory } from "@/lib/project-categories";
import { displayLabel } from "@/lib/utils";

export function CategoryTag({ category }: { category: ProjectCategory }) {
  const [, color, background] =
    categoryStyles[category] ?? categoryStyles["All projects"];
  return (
    <Badge
      style={{
        color: `light-dark(${color}, color-mix(in srgb, ${color} 30%, ${background}))`,
        background: `light-dark(${background}, color-mix(in srgb, ${color} 22%, var(--card)))`,
      }}
    >
      {displayLabel(category)}
    </Badge>
  );
}
