import { builderUrl } from "@/lib/seo";
import { Link } from "@/components/shared/navigation/link";
import { ArrowRight } from "lucide-react";
import { BuilderInitials } from "../builder-initials";

export function BuilderRow({
  id,
  name,
  avatar_url,
}: {
  id: string;
  name: string;
  avatar_url: string | null;
}) {
  return (
    <Link
      href={builderUrl(id)}
      className="mt-1 flex min-h-11 items-center gap-3 text-sm font-medium wrap-anywhere hover:text-primary sm:mt-4 sm:min-h-0"
    >
      <BuilderInitials name={name} avatar={avatar_url} />
      {name}
      <ArrowRight size={16} className="ml-auto shrink-0 text-primary" />
    </Link>
  );
}
