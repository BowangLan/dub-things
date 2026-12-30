import { builderUrl } from "@/lib/seo";
import { memo } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import type { Builder } from "@/lib/builder-profiles";
import { githubLogin } from "@/lib/profile-urls";
import { BuilderInitials } from "../builder-initials";
import { BuilderProfiles } from "./builder-profiles";

export const BuilderLink = memo(function BuilderLink({
  builder,
}: {
  builder: Builder;
}) {
  const handle =
    builder.github_profile_url && githubLogin(builder.github_profile_url);

  return (
    <div className="transition-link relative flex h-full items-center gap-3 border bg-card p-4 focus-within:border-primary pointer-fine:hover:border-primary/60">
      <BuilderInitials name={builder.name} avatar={builder.avatar_url} />
      <div className="min-w-0 grow">
        <Link
          prefetch="intent"
          className="stretched-link group transition-link flex items-center justify-between gap-2 text-[15px]/[1.3] font-semibold tracking-tight wrap-anywhere after:absolute after:inset-0 hover:text-primary"
          href={builderUrl(builder.id)}
        >
          {builder.name}
          <ArrowRight
            size={16}
            className="shrink-0 text-muted-foreground group-hover:text-primary fine-motion:transition-transform fine-motion:duration-160 fine-motion:ease-(--ease-out) fine-motion:group-hover:translate-x-0.5"
          />
        </Link>
        {handle && (
          <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground">
            @{handle}
          </p>
        )}
        <BuilderProfiles
          builder={builder}
          className="mt-1 -mb-1 pointer-coarse:-mb-3 pointer-coarse:[&_a]:py-3.5"
        />
      </div>
    </div>
  );
});
