import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BuilderInitials } from "../builder-initials";

export function BuilderRow({ id, name }: { id: string; name: string }) {
  return (
    <Link
      href={"/builders?person=" + encodeURIComponent(id)}
      className="mt-4 flex items-center gap-3 text-sm font-medium wrap-anywhere hover:text-primary"
    >
      <BuilderInitials name={name} />
      {name}
      <ArrowRight size={16} className="ml-auto shrink-0 text-primary" />
    </Link>
  );
}
