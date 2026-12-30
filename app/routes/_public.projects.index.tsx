import Loading from "../public/projects/loading";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { likeViewer } from "@/lib/like-viewer";
import { Directory } from "@/components/projects/directory/directory";
import { listProjects } from "@/lib/services/projects";
import { directoryMetadata } from "@/lib/seo";

const loadProjects = createServerFn().handler(async () =>
  listProjects(await likeViewer()),
);
export const Route = createFileRoute("/_public/projects/")({
  head: directoryMetadata,
  loader: () => loadProjects(),
  // Filter changes operate on the current directory. Refetch on return.
  shouldReload: ({ cause }) => cause !== "stay",
  validateSearch: (search) =>
    Object.fromEntries(
      Object.entries(search).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ),
  pendingComponent: Loading,
  component: Projects,
});
function Projects() {
  const projects = Route.useLoaderData();
  const params = Route.useSearch();
  return <Directory projects={projects} params={params} />;
}
