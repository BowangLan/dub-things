import { Directory } from "@/components/directory";
import { listProjects } from "@/lib/services/projects";
import { connection } from "next/server";

export default async function Home() {
  await connection();
  return <Directory projects={await listProjects()} />;
}
