import { Directory } from "@/components/directory";
import { projects, summarize } from "@/lib/projects";
import { connection } from "next/server";

export default async function Home() {
  await connection();
  return <Directory projects={projects.map(summarize)} />;
}
