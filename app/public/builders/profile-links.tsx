import { ArrowUpRight, Globe } from "lucide-react";
import { LinkedIn } from "@/components/shared/icons/linkedin";
import { Github } from "@/components/shared/icons/github";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { builderProfiles, type Builder } from "@/lib/builder-profiles";
import { displayUrl } from "@/lib/utils";

export function ProfileLinks({ builder }: { builder: Builder }) {
  const profiles = builderProfiles(builder);
  if (!profiles.length) return null;
  return (
    <div
      role="group"
      aria-label={"Profiles For " + builder.name}
      className="mt-2 flex flex-wrap gap-x-5 text-sm font-medium lg:mt-4 lg:flex-col lg:items-start"
    >
      {profiles.map(({ label, url }) => {
        const text =
          label === "Website"
            ? displayUrl(url)
            : "@" + new URL(url).pathname.split("/").filter(Boolean).at(-1);
        return (
          <ExternalLink
            key={label}
            href={url}
            className="group flex min-h-11 max-w-full items-center gap-2 text-primary sm:pointer-fine:min-h-9 [&>svg]:shrink-0"
          >
            {label === "Website" ? (
              <Globe size={17} aria-hidden />
            ) : label === "GitHub" ? (
              <Github size={17} />
            ) : (
              <LinkedIn size={17} />
            )}
            <span className="wrap-anywhere underline-offset-4 group-hover:underline">
              <span className="sr-only">{label} </span>
              {text}
            </span>
            <ArrowUpRight size={14} className="opacity-70" aria-hidden />
          </ExternalLink>
        );
      })}
    </div>
  );
}
