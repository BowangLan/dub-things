import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { listGroups } from "@/lib/services/projects";
import { GroupDirectory } from "../public/components/group-directory";

const loadGroups = createServerFn().handler(() => listGroups("events"));
export const Route = createFileRoute("/_public/events")({
  head: () => ({ meta: [{ title: "Events · Dub Things" }] }),
  loader: () => loadGroups(),
  component: function Page() {
    return <GroupDirectory title="Events" groups={Route.useLoaderData()} />;
  },
});
