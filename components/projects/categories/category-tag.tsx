import { categories } from "@/components/projects/categories/categories";
import { Badge } from "@/components/ui/display/badge";
import { displayLabel } from "@/lib/utils";

export function CategoryTag({ category }: { category: string }) {
  const [, , color, background] =
    categories.find((c) => c[0] === category) ?? categories[0];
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
