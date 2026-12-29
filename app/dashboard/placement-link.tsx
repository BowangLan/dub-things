import { Star } from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import type { DashboardData } from "@/lib/db/dashboard";
import { placementStatus } from "./placement-status";

export function PlacementLink({
  project,
  requests,
}: {
  project: string;
  requests: DashboardData["requests"];
}) {
  const latest = requests.find((r) => r.project === project);
  return (
    <Link
      href={"/dashboard?placement=" + encodeURIComponent(project)}
      className="inline-flex min-h-10 items-center gap-1.5 text-[13px] font-medium text-primary underline-offset-4 hover:underline sm:min-h-6"
    >
      <Star size={14} className="shrink-0" />
      {latest
        ? "Homepage Placement · " + placementStatus(latest)
        : "Apply For Homepage Placement"}
    </Link>
  );
}
