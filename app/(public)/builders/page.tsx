import { Connections } from "@/components/shared/details/connections";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, FolderOpen, MapPin, Users } from "lucide-react";
import { listBuilders, getBuilder } from "@/lib/services/projects";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ProjectPlatform } from "@/components/projects/project-platform";
import { ProjectActions } from "@/components/projects/project-actions";
import { CategoryTag } from "@/components/projects/categories/category-tag";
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
    <div className="mx-auto min-h-[80vh] w-[91%] max-w-[1080px] pt-8 pb-16 sm:pt-12">
      <Link
        href="/builders"
        className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft size={16} /> All Builders
      </Link>
      <div
        className={cn(
          "grid items-start gap-y-8 lg:gap-x-16",
          hasPanel && "lg:grid-cols-[minmax(0,1fr)_20rem]",
        )}
      >
        <div className="min-w-0">
          <div className="mb-8 flex items-center gap-4 sm:gap-5">
            <BuilderInitials name={builder.name} large />
            <div className="min-w-0">
              <h1 className="text-balance text-[clamp(1.75rem,3.25vw,2.625rem)]">
                {builder.name}
              </h1>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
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
            <article key={p.id} className="border-t py-7 last:pb-0">
              <h2>
                <Link
                  href={"/projects/" + p.id}
                  className="flex items-center gap-3 text-xl font-semibold hover:text-primary sm:text-2xl"
                >
                  <ProjectMark p={p} />
                  {p.name}
                  <ArrowRight
                    className="ml-auto shrink-0 text-primary"
                    size={20}
                  />
                </Link>
              </h2>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <CategoryTag category={p.category} />
                {p.campus && (
                  <span className="flex items-center gap-1.5">
                    <MapPin size={14} />
                    {p.campus}
                  </span>
                )}
                <ProjectPlatform format={p.format} />
              </div>
              <p className="mt-4 max-w-prose leading-7 text-pretty wrap-anywhere text-foreground/85">
                {p.description}
              </p>
              <ProjectActions p={p} />
            </article>
          ))}
        </div>
        {hasPanel && (
          <div className="frosted-glass min-w-0 divide-y border px-6 [&>section]:py-5">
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
