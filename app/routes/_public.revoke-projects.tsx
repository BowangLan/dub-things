import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { createServerFn, useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import { requestRevoke, revokeProject } from "@/lib/db/revoke";
import { revokePath } from "@/lib/revoke-path";
import { getProject } from "@/lib/services/projects";
import { RemovalForm } from "../public/revoke-projects/removal-form";

const loadProject = createServerFn()
  .validator(z.string())
  .handler(async ({ data: id }) => {
    const project = await getProject(id);
    if (!project || project.claimed) throw notFound();
    return { id: project.id, name: project.name };
  });
const remove = createServerFn({ method: "POST" })
  .validator(z.instanceof(FormData))
  .handler(async ({ data: form }) => {
    const id = z.string().parse(form.get("projectId"));
    if (form.get("request") === "1") return requestRevoke(id, form);
    const code = form.get("code");
    if (typeof code !== "string" || !(await revokeProject(id, code)))
      return {
        error: "Couldn’t take down this project. Check the code and try again.",
      };
    throw redirect({ to: "/projects" });
  });
export const Route = createFileRoute("/_public/revoke-projects")({
  head: () => ({
    meta: [
      { title: "Project Removal · Dub Things" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search) => ({
    projectId:
      typeof search.projectId === "string" ? search.projectId : undefined,
    request: search.request === "1" ? "1" : undefined,
  }),
  loaderDeps: ({ search }) => ({
    id: search.projectId ?? "",
    requesting: search.request === "1",
  }),
  loader: async ({ deps }) => ({
    project: await loadProject({ data: deps.id }),
    requesting: deps.requesting,
  }),
  component: Page,
});
function Page() {
  const { project, requesting } = Route.useLoaderData();
  const { id } = project;
  const submitRemoval = useServerFn(remove);
  function submit(form: FormData) {
    form.set("projectId", id);
    form.set("request", requesting ? "1" : "0");
    return submitRemoval({ data: form });
  }
  return (
    <section className="mx-auto min-h-[80vh] w-[91%] max-w-xl py-10 sm:py-16">
      <Link
        href={`/projects/${encodeURIComponent(id)}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft size={16} /> Back To Project
      </Link>
      <h1 className="mt-7 text-3xl sm:text-4xl">
        {requesting ? "Request Project Removal" : "Take Down Project"}
      </h1>
      <div className="my-6 border-l-2 border-primary pl-4 wrap-anywhere">
        <h2 className="text-xl">{project.name}</h2>
        <p className="text-sm text-muted-foreground">Project ID · {id}</p>
      </div>
      <RemovalForm
        key={revokePath(id, requesting ? "request" : "code")}
        requesting={requesting}
        submitAction={submit}
      />
      <Link
        href={revokePath(id, requesting ? "code" : "request")}
        className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
      >
        {requesting ? "Enter A Revoke Code" : "Request Removal"}
      </Link>
    </section>
  );
}
