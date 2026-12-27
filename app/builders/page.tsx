import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { projects, summarize } from "@/lib/projects";
import { Card } from "@/components/card";
import { Builders } from "./builders";
export const metadata = { title: "Builders" };
const people = [
  ...new Map(
    projects.flatMap((p) =>
      p.people.map((person) => [person.id, person] as const),
    ),
  ).values(),
].sort((a, b) => a.name.localeCompare(b.name, "en"));
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ person?: string }>;
}) {
  const { person } = await searchParams;
  if (!person) return <Builders people={people} />;
  const builder = people.find((b) => b.id === person) ?? notFound();
  const matches = projects.filter((p) => p.people.some((b) => b.id === person));
  return (
    <div className="content">
      <Link
        href="/builders"
        className="mb-7 inline-flex items-center gap-2 text-sm"
      >
        <ArrowLeft size={16} /> All builders
      </Link>
      <h1>{builder.name}</h1>
      <h2>Projects ({matches.length})</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {matches.map((p) => (
          <Card p={summarize(p)} key={p.id} />
        ))}
      </div>
    </div>
  );
}
