import { memo } from "react";
import { Link } from "@/components/shared/navigation/link";
import { ArrowUpRight } from "lucide-react";

export const BuilderLink = memo(function BuilderLink({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  return (
    <Link
      prefetch="intent"
      className="group frosted-glass transition-link flex items-center justify-between gap-2 border p-4 text-sm font-medium wrap-anywhere hover:border-primary hover:text-primary"
      href={"/builders?person=" + id}
    >
      {name}
      <ArrowUpRight
        size={16}
        className="fine-motion:transition-[transform] fine-motion:duration-160 fine-motion:ease-(--ease-out) fine-motion:group-hover:transform-[translate(12.5%,-12.5%)]"
      />
    </Link>
  );
});
