import { ExternalLink } from "@/components/shared/navigation/external-link";
import { ProjectPlatform } from "@/components/projects/project-platform";
import { ProjectBuilders } from "./project-builders";
import { ResourceLinks } from "./resource-links";
import { cn, displayLabel } from "@/lib/utils";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { revokeProject } from "@/lib/db/revoke";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Star,
  GitFork,
  CalendarDays,
  MapPin,
  Scale,
} from "lucide-react";
import { getProject } from "@/lib/services/projects";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { CategoryTag } from "@/components/projects/categories/category-tag";
import { Input } from "@/components/ui/controls/input";
import { Button } from "@/components/ui/controls/button";
import { Github } from "@/components/shared/icons/github";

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
  return { title: p.name, description: p.description };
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
    redirect("/");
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
    <article className="mx-auto min-h-[80vh] w-[91%] max-w-[1080px] pt-8 pb-16 sm:pt-12">
      <Link
        href="/"
        className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft size={16} /> All Projects
      </Link>
      <div
        className={cn(
          "grid items-start gap-y-8 lg:gap-x-16",
          hasBuilders &&
            "lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]",
        )}
      >
        <div className="min-w-0">
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 sm:gap-x-5 sm:gap-y-2">
            <ProjectMark p={p} large />
            <h1 className="text-balance text-[clamp(1.75rem,3.25vw,2.625rem)]">
              {p.name}
            </h1>
            <div className="col-span-full flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground sm:col-span-1">
              <CategoryTag category={p.category} />
              {p.campus && (
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} />
                  {p.campus}
                </span>
              )}
              <ProjectPlatform format={p.format} />
            </div>
          </div>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-pretty wrap-anywhere text-foreground/85">
            {p.description}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 empty:hidden">
            {p.url && (
              <Button className="h-10 gap-2 px-4 text-sm" asChild>
                <ExternalLink href={p.url}>
                  Visit Project <ArrowUpRight />
                </ExternalLink>
              </Button>
            )}
            {p.repos.map((repo) => (
              <div
                key={repo.id}
                className={cn(
                  "contents",
                  p.repos.length > 1 &&
                    "flex basis-full flex-wrap items-center gap-4",
                )}
              >
                <Button
                  className="min-h-10 h-auto max-w-full shrink gap-2 px-4 text-sm whitespace-normal wrap-anywhere"
                  variant={p.url ? "outline" : "default"}
                  asChild
                >
                  <ExternalLink href={repo.url}>
                    <Github /> {p.repos.length > 1 ? repo.id : "GitHub"}{" "}
                    <ArrowUpRight />
                  </ExternalLink>
                </Button>
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground empty:hidden [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
                  {repo.stars != null && (
                    <span>
                      <Star size={15} />
                      {repo.stars}
                      <span className="sr-only"> Stars</span>
                    </span>
                  )}
                  {repo.forks != null && (
                    <span>
                      <GitFork size={15} />
                      {repo.forks}
                      <span className="sr-only"> Forks</span>
                    </span>
                  )}
                  {repo.license && (
                    <span className="wrap-anywhere">
                      <Scale size={15} />
                      {repo.license}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        {hasBuilders && <ProjectBuilders project={p} profiles={profiles} />}
        <div className="min-w-0 space-y-7 border-t pt-7 lg:col-start-1">
          <section>
            {(p.traction || unavailable) && (
              <h2 className="mb-3">Project Notes</h2>
            )}
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays size={15} />
              {displayLabel(p.date_basis)} · {p.date_shown}
              {p.scope === "Extra" && p.evidence_group && (
                <> · {displayLabel(p.evidence_group)}</>
              )}
            </div>
            {p.traction && (
              <p className="mt-3 max-w-prose leading-7 wrap-anywhere text-foreground/80">
                {p.traction}
              </p>
            )}
            {unavailable && (
              <p className="mt-3 text-muted-foreground">
                The original code link was marked unavailable.
              </p>
            )}
          </section>
          <ResourceLinks title="Sources" links={sources} />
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
