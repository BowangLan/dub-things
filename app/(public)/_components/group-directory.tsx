import { RelatedLinks } from "./related-links";
import { ArrowUpRight } from "lucide-react";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import type { CommunityGroup } from "@/lib/services/projects";

export function GroupDirectory({
  title,
  groups,
}: {
  title: "Clubs" | "Events";
  groups: CommunityGroup[];
}) {
  return (
    <div className="page-width min-h-[80vh] py-12">
      <h1>{title}</h1>
      <p className="mt-3 mb-8 text-muted-foreground">
        {title === "Clubs"
          ? "Student organizations connected to UW builders, past and present."
          : "Explore UW projects and builders by event."}
      </p>
      <div className="grid items-start gap-5 md:grid-cols-2">
        {groups.map(
          ({ id, name, url, husky_search_url, builders, projects }) => (
            <section
              key={id}
              id={id}
              className="frosted-glass scroll-mt-5 border p-6 wrap-anywhere target:border-primary"
            >
              <h2 className="text-xl">
                {url?.startsWith("https://") ? (
                  <ExternalLink
                    className="inline-flex items-center gap-2 hover:text-primary"
                    href={url}
                  >
                    {name}
                    <ArrowUpRight className="shrink-0 text-primary" size={17} />
                  </ExternalLink>
                ) : (
                  name
                )}
              </h2>
              {husky_search_url?.startsWith(
                "https://huskysearch.fyi/clubs/",
              ) && (
                <ExternalLink
                  className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  href={husky_search_url}
                  aria-label={`View ${name} On Husky Search`}
                >
                  View On Husky Search <ArrowUpRight size={14} />
                </ExternalLink>
              )}
              <RelatedLinks title="Projects" items={projects} />
              <RelatedLinks title="Builders" items={builders} />
            </section>
          ),
        )}
      </div>
      {!groups.length && <p>No {title.toLowerCase()} are listed yet.</p>}
    </div>
  );
}
