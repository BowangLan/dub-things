import { ExternalLink } from "@/components/shared/navigation/external-link";
import { displayLabel } from "@/lib/utils";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { revokeProject } from "@/lib/db/revoke";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Star, GitFork } from "lucide-react";
import { getProject, summarize } from "@/lib/services/projects";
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
  return (
    <div className="content">
      <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm">
        <ArrowLeft size={16} /> All Projects
      </Link>
      <div className="flex items-center gap-4">
        <ProjectMark p={summarize(p)} />
        <h1>{p.name}</h1>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <CategoryTag category={p.category} />
        {[
          p.campus,
          displayLabel(p.format),
          `${p.date_basis} (${p.date_shown})`,
          p.scope === "Extra" && p.evidence_group,
        ]
          .filter(Boolean)
          .join(" · ")}
      </div>
      <p className="text-lg">{p.description}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {p.url && (
          <Button asChild>
            <ExternalLink href={p.url}>
              Visit Project <ArrowUpRight />
            </ExternalLink>
          </Button>
        )}
        {p.repos.map((r) => (
          <Button variant="outline" key={r.id} asChild>
            <ExternalLink href={r.url}>
              <Github />
              GitHub <Star />
              {r.stars} <GitFork />
              {r.forks} {r.license}
            </ExternalLink>
          </Button>
        ))}
      </div>
      <h2>Builders</h2>
      <p>{p.credits}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {p.people.map((person) => (
          <Link
            className="border bg-card px-3 py-2 text-xs hover:bg-accent"
            key={person.id}
            href={"/builders?person=" + person.id}
          >
            {person.name} ↗
          </Link>
        ))}
      </div>
      <h2>Project Notes</h2>
      <p>{p.traction}</p>
      {p.links.some((l) => l.kind === "unavailable") && (
        <p>The original code link was marked unavailable.</p>
      )}
      {["profile", "source"].map((kind) => {
        const links = p.links.filter(
          (l) =>
            l.kind === kind &&
            ![p.url, ...p.repos.map((r) => r.url)].includes(l.url) &&
            (kind === "profile" ||
              !p.links.some(
                (other) => other.kind !== "source" && other.url === l.url,
              )),
        );
        return (
          links.length > 0 && (
            <section key={kind}>
              <h2>
                {kind === "profile" ? "Profiles & Team Links" : "Sources"}
              </h2>
              <ul className="space-y-2 text-sm">
                {links.map((l) => (
                  <li key={l.url}>
                    <ExternalLink className="break-all" href={l.url}>
                      {decodeURI(l.url.slice(8))} ↗
                    </ExternalLink>
                  </li>
                ))}
              </ul>
            </section>
          )
        );
      })}
      {p.canRevoke && (
        <details
          id="revoke"
          open={failed === "1"}
          className="mt-8 border-t pt-5 text-sm"
        >
          <summary className="cursor-pointer">Take Down This Project</summary>
          <p>
            Anyone with the revoke code can remove this unclaimed project from
            the directory.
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
  );
}
