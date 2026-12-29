import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { listGroups } from "@/lib/services/projects";
import { GroupDirectory } from "../public/components/group-directory";

const loadGroups = createServerFn().handler(() => listGroups("clubs"));
export const Route = createFileRoute("/_public/clubs")({
  head: () => ({ meta: [{ title: "Clubs · Dub Things" }] }),
  loader: () => loadGroups(),
  component: function Page() {
    return <GroupDirectory title="Clubs" groups={Route.useLoaderData()} />;
  },
});
