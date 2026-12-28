import { memo } from "react";
import Link from "next/link";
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
      className="builder-link glass-surface flex items-center justify-between gap-2 border p-4 text-sm font-medium wrap-anywhere hover:border-primary hover:text-primary"
      href={"/builders?person=" + id}
    >
      {name}
      <ArrowUpRight size={16} />
    </Link>
  );
});
