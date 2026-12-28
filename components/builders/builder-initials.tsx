import { cn } from "@/lib/utils";

export function BuilderInitials({
  name,
  large = false,
}: {
  name: string;
  large?: boolean;
}) {
  const initials = name
    .trim()
    .replace(/^u\//, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center bg-accent font-semibold text-accent-foreground",
        large ? "size-14 text-xl sm:size-20 sm:text-3xl" : "size-9 text-xs",
      )}
    >
      {initials}
    </span>
  );
}
