import { ExternalLink } from "@/components/shared/navigation/external-link";
import { builderProfiles, type Builder } from "@/lib/builder-profiles";
import { cn } from "@/lib/utils";

export function BuilderProfiles({
  builder,
  className,
}: {
  builder: Builder;
  className?: string;
}) {
  const profiles = builderProfiles(builder);
  if (!profiles.length) return null;
  return (
    <div
      role="group"
      aria-label={"Profiles For " + builder.name}
      className={cn("flex flex-wrap gap-x-4 text-xs font-medium", className)}
    >
      {profiles.map(({ label, url }) => (
        <ExternalLink
          key={label}
          href={url}
          className="relative py-1 text-primary underline-offset-4 hover:underline"
        >
          {label}
        </ExternalLink>
      ))}
    </div>
  );
}
