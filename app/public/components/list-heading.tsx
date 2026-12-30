import { Link } from "@/components/shared/navigation/link";
import { ChevronRight } from "lucide-react";

export function ListHeading({
  title,
  sort,
  href,
}: {
  title: string;
  sort: string;
  href?: string;
}) {
  return (
    <h2 className="mb-1 border-b pb-3 text-xl">
      <Link
        analytics={["home_view_all", { sort }]}
        href={href ?? "/projects?" + new URLSearchParams({ sort })}
        className="flex items-center justify-between gap-2 hover:text-primary"
      >
        {title}
        <ChevronRight aria-hidden size={20} className="text-primary" />
      </Link>
    </h2>
  );
}
