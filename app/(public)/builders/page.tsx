import { Connections } from "@/components/shared/details/connections";
import { Link } from "@/components/shared/navigation/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, FolderOpen, Users } from "lucide-react";
import { listBuilders, getBuilder } from "@/lib/services/projects";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ProjectMetadata } from "@/components/projects/project-metadata";
import { ProjectActions } from "@/components/projects/project-actions";
import { Builders } from "@/components/builders/directory/builders";
import { BuilderInitials } from "@/components/builders/builder-initials";
import { BuilderRow } from "@/components/builders/links/builder-row";
import { ResourceLinks } from "@/components/shared/details/resource-links";
import { cn } from "@/lib/utils";

type Props = { searchParams: Promise<{ person?: string }> };

export async function generateMetadata({ searchParams }: Props) {
  const { person } = await searchParams;
  const builder = person && (await getBuilder(person));
  return { title: builder ? builder.name : "Builders" };
}

export default async function Page({ searchParams }: Props) {
  const { person } = await searchParams;
  if (!person) return <Builders people={await listBuilders()} />;
  const builder = (await getBuilder(person)) ?? notFound();
  const { projects } = builder;
  const collaborators = new Map(
    projects.flatMap((p) => p.people.map((b) => [b.id, b] as const)),
  );
  collaborators.delete(builder.id);
  const profiles = new Map(
    projects.flatMap((p) =>
      p.links
        .filter(
          (link) =>
            link.kind === "profile" &&
            link.url !== p.url &&
            !p.repos.some((repo) => repo.url === link.url),
        )
        .map((link) => [link.url, link] as const),
    ),
  );
  const hasPanel =
    builder.clubs.length > 0 ||
    builder.events.length > 0 ||
    collaborators.size > 0 ||
    profiles.size > 0;

  return (
    <div className="mx-auto min-h-[80vh] w-[91%] max-w-[1080px] pt-2 pb-10 sm:pt-12 sm:pb-16">
      <Link
        href="/builders"
        className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline sm:mb-7 sm:min-h-0"
      >
        <ArrowLeft size={16} /> All Builders
      </Link>
      <div
        className={cn(
          "grid items-start gap-y-6 sm:gap-y-8 lg:gap-x-16",
          hasPanel && "lg:grid-cols-[minmax(0,1fr)_20rem]",
        )}
      >
        <div className="min-w-0">
          <div className="mb-5 flex items-center gap-3 sm:mb-8 sm:gap-5">
            <BuilderInitials name={builder.name} large />
            <div className="min-w-0">
              <h1 className="text-2xl/7 text-balance sm:text-[clamp(1.75rem,3.25vw,2.625rem)] sm:leading-[1.12]">
                {builder.name}
              </h1>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem] text-muted-foreground sm:mt-2 sm:gap-x-4 sm:text-sm">
                <span className="flex items-center gap-1.5">
                  <FolderOpen size={15} />
                  {projects.length}{" "}
                  {projects.length === 1 ? "Project" : "Projects"}
                </span>
                {collaborators.size > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Users size={15} />
                    {collaborators.size}{" "}
                    {collaborators.size === 1
                      ? "Collaborator"
                      : "Collaborators"}
                  </span>
                )}
              </div>
            </div>
          </div>
          {projects.map((p) => (
            <article key={p.id} className="border-t py-5 last:pb-0 sm:py-7">
              <h2>
                <Link
                  href={"/projects/" + p.id}
                  className="flex items-center gap-2.5 text-lg/6 font-semibold hover:text-primary sm:gap-3 sm:text-2xl"
                >
                  <ProjectMark p={p} />
                  {p.name}
                  <ArrowRight
                    className="ml-auto shrink-0 text-primary"
                    size={20}
                  />
                </Link>
              </h2>
              <ProjectMetadata project={p} className="mt-3 sm:mt-4" />
              <p className="mt-2.5 max-w-prose text-sm/5.5 text-pretty wrap-anywhere text-foreground/85 sm:mt-4 sm:text-base/7">
                {p.description}
              </p>
              <ProjectActions p={p} />
            </article>
          ))}
        </div>
        {hasPanel && (
          <div className="frosted-glass min-w-0 divide-y border px-4 sm:px-6 [&>section]:py-4 sm:[&>section]:py-5">
            <Connections title="Clubs" items={builder.clubs} />
            <Connections title="Events" items={builder.events} />
            {collaborators.size > 0 && (
              <section>
                <h2>Collaborators</h2>
                {Array.from(collaborators.values(), (b) => (
                  <BuilderRow key={b.id} {...b} />
                ))}
              </section>
            )}
            <ResourceLinks
              title={
                collaborators.size ? "Profiles & Team Links" : "Profile Links"
              }
              links={[...profiles.values()]}
            />
          </div>
        )}
      </div>
    </div>
  );
}
