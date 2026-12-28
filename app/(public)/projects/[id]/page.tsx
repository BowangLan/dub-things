import { Connections } from "@/components/shared/details/connections";
import { ProjectActions } from "@/components/projects/project-actions";
import { ProjectMetadata } from "@/components/projects/project-metadata";
import { ProjectBuilders } from "./project-builders";
import { ResourceLinks } from "@/components/shared/details/resource-links";
import { cn, displayLabel } from "@/lib/utils";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { revokeProject } from "@/lib/db/revoke";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import {
  directoryUrl,
  homeUrl,
  JsonLd,
  pageMetadata,
  projectUrl,
} from "@/lib/seo";
import { getProject } from "@/lib/services/projects";
import { AnimatedProjectMark } from "@/components/projects/cards/animated-project-mark";
import { Input } from "@/components/ui/controls/input";
import { Button } from "@/components/ui/controls/button";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ failed?: string }>;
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
  const { failed } = await props.searchParams;
  const id = p.id;
  async function revoke(form: FormData) {
    "use server";
    const code = form.get("code");
    if (typeof code !== "string" || !(await revokeProject(id, code))) {
      redirect(`/projects/${id}?failed=1#revoke`);
    }
    revalidatePath("/", "layout");
    redirect("/projects");
  }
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

  return (
    <article className="mx-auto min-h-[80vh] w-[91%] max-w-[1080px] pt-2 pb-10 sm:pt-12 sm:pb-16">
      <JsonLd
        data={{
          "@type": "WebPage",
          name: p.name,
          url: projectUrl(id),
          isPartOf: { "@type": "WebSite", name: "dub-things", url: homeUrl },
          mainEntity: {
            "@type": "CreativeWork",
            name: p.name,
            description: p.description,
            url: p.url ?? undefined,
            keywords: [p.category, p.format],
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
      <Link
        href="/projects"
        className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline sm:mb-7 sm:min-h-0"
      >
        <ArrowLeft size={16} /> All Projects
      </Link>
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
            </p>
          )}
          {p.canRevoke && (
            <details
              id="revoke"
              open={failed === "1"}
              className="mt-8 border-t pt-5 text-sm"
            >
              <summary className="cursor-pointer">
                Take Down This Project
              </summary>
              <p className="mt-3 text-muted-foreground">
                Anyone with the revoke code can remove this unclaimed project
                from the directory.
              </p>
              <form
                action={revoke}
                className="mt-3 flex flex-wrap items-center gap-3"
              >
                <label>
                  Revoke code{" "}
                  <Input
                    className="mt-1.5"
                    type="password"
                    name="code"
                    required
                    maxLength={256}
                    autoComplete="off"
                  />
                </label>
                <Button type="submit" variant="destructive">
                  Take Down Project
                </Button>
              </form>
              {failed === "1" && (
                <p role="alert" className="text-destructive">
                  Couldn’t take down this project. Check the code and try again.
                </p>
              )}
            </details>
          )}
        </div>
      </div>
    </article>
  );
}
