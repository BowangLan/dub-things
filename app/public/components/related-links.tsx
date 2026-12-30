import { builderUrl, projectUrl } from "@/lib/seo";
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
  const url = title === "Builders" ? builderUrl : projectUrl;
  return (
    <div className="mt-5 border-t pt-4">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {items.map(({ id, name }) => (
          <li key={id}>
            <Link
              prefetch="intent"
              className="text-primary hover:underline"
              href={url(id)}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
