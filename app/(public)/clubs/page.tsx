import { connection } from "next/server";
import { listGroups } from "@/lib/services/projects";
import { GroupDirectory } from "../_components/group-directory";

export const metadata = { title: "Clubs" };

export default async function Page() {
  await connection();
  return <GroupDirectory title="Clubs" groups={await listGroups("clubs")} />;
}
