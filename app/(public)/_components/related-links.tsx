import { Link } from "@/components/shared/navigation/link";
import type { CommunityGroup } from "@/lib/services/projects";

export function RelatedLinks({
  title,
  items,
}: {
  title: "Builders" | "Projects";
  items: CommunityGroup["builders"];
}) {
  if (!items.length) return null;
  const prefix = title === "Builders" ? "/builders?person=" : "/projects/";
  return (
    <div className="mt-5 border-t pt-4">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {items.map(({ id, name }) => (
          <li key={id}>
            <Link
              prefetch="intent"
              className="text-primary hover:underline"
              href={prefix + encodeURIComponent(id)}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
