import { Globe, Smartphone, Puzzle, Monitor } from "lucide-react";
import { displayLabel } from "@/lib/utils";

export function ProjectPlatform({ format }: { format: string }) {
  const Platform = /web/i.test(format)
    ? Globe
    : /mobile|iOS/i.test(format)
      ? Smartphone
      : format === "Chrome"
        ? Puzzle
        : Monitor;
  return (
    <span className="flex items-center gap-1.5">
      <Platform size={14} className="shrink-0" />
      {displayLabel(format)}
    </span>
  );
}
