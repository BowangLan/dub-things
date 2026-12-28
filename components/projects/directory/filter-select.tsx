import { memo, useState } from "react";
import { Select } from "@/components/ui/select/select";
import { SelectTrigger } from "@/components/ui/select/select-trigger";
import { SelectValue } from "@/components/ui/select/select-value";
import { SelectContent } from "@/components/ui/select/select-content";
import { SelectItem } from "@/components/ui/select/select-item";
import { displayLabel } from "@/lib/utils";
import { changeFilter } from "@/components/projects/directory/change-filter";

export const FilterSelect = memo(function FilterSelect({
  label,
  value,
  items,
  name,
}: {
  label: string;
  value: string;
  items: readonly string[];
  name: "category" | "campus" | "format" | "sort";
}) {
  const [pointer, setPointer] = useState(false);
  return (
    <Select value={value} onValueChange={(value) => changeFilter(name, value)}>
      <SelectTrigger
        aria-label={label}
        onPointerDownCapture={() => setPointer(true)}
        onKeyDownCapture={() => setPointer(false)}
        className="glass-surface hover:border-primary data-[state=open]:border-primary"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        className="glass-surface"
        position="popper"
        data-motion={pointer}
      >
        {items.map((item) => (
          <SelectItem key={item} value={item}>
            {displayLabel(item)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
});
