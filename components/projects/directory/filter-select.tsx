import { memo, useState } from "react";
import { ArrowUpDown, type LucideIcon } from "lucide-react";
import { Select } from "@/components/ui/select/select";
import { SelectTrigger } from "@/components/ui/select/select-trigger";
import { SelectValue } from "@/components/ui/select/select-value";
import { SelectContent } from "@/components/ui/select/select-content";
import { SelectItem } from "@/components/ui/select/select-item";
import { cn, displayLabel } from "@/lib/utils";
import { useFilters } from "@/components/projects/directory/change-filter";

export const FilterSelect = memo(function FilterSelect({
  label,
  value,
  items,
  icons,
  name,
}: {
  label: string;
  value: string;
  items: readonly string[];
  icons?: Record<string, LucideIcon>;
  name: "category" | "campus" | "platform" | "sort";
}) {
  const { changeFilter } = useFilters();
  const [pointer, setPointer] = useState(false);
  const isSort = name === "sort";
  const triggerLabel = isSort ? `${label} ${displayLabel(value)}` : label;
  return (
    <Select value={value} onValueChange={(value) => changeFilter(name, value)}>
      <SelectTrigger
        aria-label={triggerLabel}
        title={isSort ? triggerLabel : undefined}
        showChevron={!isSort}
        onPointerDownCapture={() => setPointer(true)}
        onKeyDownCapture={() => setPointer(false)}
        className={cn(
          "frosted-glass! hover:border-primary data-[state=open]:border-primary",
          isSort
            ? "w-8 justify-center p-0"
            : "max-lg:w-full max-lg:text-sm max-lg:data-[size=default]:h-11",
        )}
      >
        {isSort ? <ArrowUpDown aria-hidden="true" /> : <SelectValue />}
      </SelectTrigger>
      <SelectContent
        className="frosted-glass!"
        position="popper"
        data-motion={pointer}
      >
        {items.map((item) => {
          const Icon = icons?.[item];
          return (
            <SelectItem
              key={item}
              value={item}
              className="max-lg:min-h-11 max-lg:text-sm"
            >
              {Icon && <Icon aria-hidden="true" />}
              {name === "platform" ? item : displayLabel(item)}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
});
