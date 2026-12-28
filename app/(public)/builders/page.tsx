import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { listBuilders, getBuilder } from "@/lib/services/projects";
import { ProjectCard } from "@/components/projects/cards/project-card";
import { Builders } from "@/components/builders/directory/builders";
export const metadata = { title: "Builders" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ person?: string }>;
}) {
  const { person } = await searchParams;
  if (!person) return <Builders people={await listBuilders()} />;
  const builder = (await getBuilder(person)) ?? notFound();
  const matches = builder.projects;
  return (
    <div className="content">
      <Link
        href="/builders"
        className="mb-7 inline-flex items-center gap-2 text-sm"
      >
        <ArrowLeft size={16} /> All Builders
      </Link>
      <h1>{builder.name}</h1>
      <h2>Projects ({matches.length})</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {matches.map((p) => (
          <ProjectCard p={p} key={p.id} />
        ))}
      </div>
    </div>
  );
}
