import { Connections } from "@/components/shared/details/connections";
import { ProjectActions } from "@/components/projects/project-actions";
import { ProjectMetadata } from "@/components/projects/project-metadata";
import { ProjectBuilders } from "./project-builders";
import { ResourceLinks } from "@/components/shared/details/resource-links";
import { cn, displayLabel, displayUrl } from "@/lib/utils";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Link } from "@/components/shared/navigation/link";
import { BackButton } from "@/components/shared/navigation/back-button";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import {
  directoryUrl,
  homeUrl,
  JsonLd,
  pageMetadata,
  projectUrl,
} from "@/lib/seo";
import { getProject } from "@/lib/services/projects";
import { AnimatedProjectMark } from "@/components/projects/cards/animated-project-mark";
import { revokePath } from "@/lib/revoke-path";

type Props = {
  params: Promise<{ id: string }>;
};

async function projectFor({ params }: Props) {
  await connection();
  const { id } = await params;
  return (await getProject(id)) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const p = await projectFor(props);
  const campus = p.campus ? `UW ${p.campus}` : "UW Student Project";
  return pageMetadata(projectUrl(p.id), `${p.name} · ${campus}`, p.description);
}
export default async function ProjectPage(props: Props) {
  const p = await projectFor(props);
  const id = p.id;
  const destinations = new Set([p.url, ...p.repos.map(({ url }) => url)]);
  const profiles = p.links.filter(
    (link) => link.kind === "profile" && !destinations.has(link.url),
  );
  const sources = p.links.filter(
    (link) =>
      link.kind === "source" &&
      !destinations.has(link.url) &&
      !p.links.some(
        (other) => other.kind !== "source" && other.url === link.url,
      ),
  );
  const hasBuilders = Boolean(p.people.length || p.credits || profiles.length);
  const unavailable = p.links.some((link) => link.kind === "unavailable");
  const website = p.url ? displayUrl(p.url) : "";

  return (
    <article className="mx-auto min-h-[80vh] w-[91%] max-w-[1080px] pt-2 pb-10 sm:pt-12 sm:pb-16">
      <JsonLd
        data={{
          "@type": "WebPage",
          name: p.name,
          url: projectUrl(id),
          isPartOf: { "@type": "WebSite", name: "Dub Things", url: homeUrl },
          mainEntity: {
            "@type": "CreativeWork",
            name: p.name,
            description: p.description,
            url: p.url ?? undefined,
            keywords: [p.category, ...p.platforms],
            creator: p.people.map(({ name }) => ({ "@type": "Person", name })),
          },
          breadcrumb: {
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "All Projects",
                item: directoryUrl,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: p.name,
                item: projectUrl(id),
              },
            ],
          },
        }}
      />
      <BackButton />
      <div
        className={cn(
          "grid items-start gap-y-6 sm:gap-y-8 lg:gap-x-16",
          hasBuilders &&
            "lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]",
        )}
      >
        <div className="min-w-0">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 sm:gap-x-5 sm:gap-y-2">
            <AnimatedProjectMark p={p} />
            <h1 className="text-2xl/7 text-balance sm:text-[clamp(1.75rem,3.25vw,2.625rem)] sm:leading-[1.12]">
              {p.name}
            </h1>
            <ProjectMetadata
              project={p}
              showClaimStatus
              className="col-span-full sm:col-span-1"
            />
          </div>
          <p className="mt-4 max-w-prose text-[0.9375rem]/5.75 text-pretty wrap-anywhere text-foreground/85 sm:mt-6 sm:text-lg/relaxed">
            {p.description}
          </p>
          {website && p.url && (
            <ExternalLink
              className="transition-link mt-3 inline-flex max-w-full items-center gap-1 text-sm text-muted-foreground hover:text-primary sm:mt-4"
              href={p.url}
              title={website}
            >
              <span className="truncate">{website}</span>
              <ArrowUpRight size={14} className="shrink-0" aria-hidden="true" />
            </ExternalLink>
          )}
          <ProjectActions p={p} />
        </div>
        {hasBuilders && <ProjectBuilders project={p} profiles={profiles} />}
        <div className="min-w-0 space-y-5 border-t pt-5 text-sm/5.5 sm:space-y-7 sm:pt-7 sm:text-base lg:col-start-1">
          <section>
            {(p.traction || unavailable) && (
              <h2 className="mb-2 sm:mb-3">Project Notes</h2>
            )}
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays size={15} />
              {displayLabel(p.date_basis)} · {p.date_shown}
              {p.scope === "Extra" && p.evidence_group && (
                <> · {displayLabel(p.evidence_group)}</>
              )}
            </div>
            {p.traction && (
              <p className="mt-2 max-w-prose wrap-anywhere text-foreground/80 sm:mt-3 sm:leading-7">
                {p.traction}
              </p>
            )}
            {unavailable && (
              <p className="mt-3 text-muted-foreground">
                The original code link was marked unavailable.
              </p>
            )}
          </section>
          <Connections title="Events" items={p.events} />
          <ResourceLinks title="Sources" links={sources} />
          {!p.claimed && (
            <p className="text-sm text-muted-foreground">
              Did you build this project?{" "}
              <Link
                className="font-medium text-primary hover:underline"
                href={`/dashboard?claim=${encodeURIComponent(id)}`}
              >
                Claim Project
              </Link>
              {" · "}
              <Link
                className="font-medium text-primary hover:underline"
                href={revokePath(id, "request")}
              >
                Request Removal
              </Link>
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
