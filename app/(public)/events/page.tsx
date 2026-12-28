import { connection } from "next/server";
import { listGroups } from "@/lib/services/projects";
import { GroupDirectory } from "../_components/group-directory";

export const metadata = { title: "Events" };

export default async function Page() {
  await connection();
  return <GroupDirectory title="Events" groups={await listGroups("events")} />;
}
