import { memo } from "react";
import { Link } from "@/components/shared/navigation/link";
import { ArrowUpRight } from "lucide-react";
import type { Builder } from "@/lib/builder-profiles";
import { BuilderProfiles } from "./builder-profiles";

export const BuilderLink = memo(function BuilderLink({
  builder,
}: {
  builder: Builder;
}) {
  return (
    <div className="frosted-glass transition-link relative flex flex-col justify-center gap-1 border p-4 hover:border-primary">
      <Link
        prefetch="intent"
        className="group flex items-center justify-between gap-2 text-sm font-medium wrap-anywhere after:absolute after:inset-0 hover:text-primary"
        href={"/builders?person=" + encodeURIComponent(builder.id)}
      >
        {builder.name}
        <ArrowUpRight
          size={16}
          className="shrink-0 fine-motion:transition-[transform] fine-motion:duration-160 fine-motion:ease-(--ease-out) fine-motion:group-hover:transform-[translate(12.5%,-12.5%)]"
        />
      </Link>
      <BuilderProfiles builder={builder} />
    </div>
  );
});
