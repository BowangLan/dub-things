import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Star, GitFork } from "lucide-react";
import { listProjects, getProject, summarize } from "@/lib/services/projects";
import { Mark, Tag } from "@/components/marks";
import { Button } from "@/components/ui/button";
import { Github } from "@/components/github";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => listProjects().map(({ id }) => ({ id }));
async function projectFor({ params }: Props) {
  const { id } = await params;
  return getProject(id) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const p = await projectFor(props);
  return { title: p.name, description: p.description };
}
export default async function ProjectPage(props: Props) {
  const p = await projectFor(props);
  return (
    <div className="content">
      <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm">
        <ArrowLeft size={16} /> All projects
      </Link>
      <div className="flex items-center gap-4">
        <Mark p={summarize(p)} />
        <h1>{p.name}</h1>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <Tag category={p.category} />
        {p.campus} · {p.format} · {p.date_basis} ({p.date_shown})
        {p.scope === "Extra" && " · " + p.evidence_group}
      </div>
      <p className="text-lg">{p.description}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {p.url && (
          <Button asChild>
            <a href={p.url}>
              Visit project <ArrowUpRight />
            </a>
          </Button>
        )}
        {p.repos.map((r) => (
          <Button variant="outline" key={r.id} asChild>
            <a href={r.url}>
              <Github />
              GitHub <Star />
              {r.stars} <GitFork />
              {r.forks} {r.license}
            </a>
          </Button>
        ))}
      </div>
      <h2>Builders</h2>
      <p>{p.credits}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {p.people.map((person) => (
          <Link
            className="rounded-lg border bg-white px-3 py-2 text-sm"
            key={person.id}
            href={"/builders?person=" + person.id}
          >
            {person.name} ↗
          </Link>
        ))}
      </div>
      <h2>Project notes</h2>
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
                {kind === "profile" ? "Profiles & team links" : "Sources"}
              </h2>
              <ul className="space-y-2 text-sm">
                {links.map((l) => (
                  <li key={l.url}>
                    <a className="break-all" href={l.url}>
                      {decodeURI(l.url.slice(8))} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )
        );
      })}
    </div>
  );
}
