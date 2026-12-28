import { ArrowUpRight, CalendarDays, Users } from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import type { Connection } from "@/lib/services/projects";
import { ExternalLink } from "@/components/shared/navigation/external-link";

export function Connections({
  title,
  items,
}: {
  title: "Clubs" | "Events";
  items: Connection[];
}) {
  if (!items.length) return null;
  const Icon = title === "Clubs" ? Users : CalendarDays;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="mt-2 divide-y divide-border/60">
        {items.map(({ id, name, source }) => (
          <li
            key={id}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <Link
              className="flex items-center gap-2 py-3 font-medium wrap-anywhere hover:text-primary"
              href={`/${title.toLowerCase()}#${encodeURIComponent(id)}`}
            >
              <Icon className="shrink-0 text-primary" size={16} />
              {name}
            </Link>
            {source?.startsWith("https://") && (
              <ExternalLink
                className="flex items-center gap-1 py-3 text-xs text-muted-foreground hover:text-primary"
                href={source}
                aria-label={`Source For ${name}`}
              >
                Source <ArrowUpRight size={14} />
              </ExternalLink>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
