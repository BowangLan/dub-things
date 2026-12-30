import { avatarUrl } from "@/lib/github/avatar";
import { cn } from "@/lib/utils";

export function BuilderInitials({
  name,
  large = false,
  avatar = null,
}: {
  name: string;
  large?: boolean;
  avatar?: string | null;
}) {
  const src = avatarUrl(avatar);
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
        "relative grid shrink-0 place-items-center bg-accent font-semibold text-accent-foreground",
        large
          ? "size-16 text-2xl sm:size-24 sm:text-4xl lg:size-28"
          : "size-9 text-xs",
      )}
    >
      {initials}
      {src && (
        <img
          key={src}
          src={large ? src + "?size=224" : src}
          loading={large ? "eager" : "lazy"}
          alt=""
          className="absolute inset-0 size-full bg-muted object-cover"
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      )}
    </span>
  );
}
