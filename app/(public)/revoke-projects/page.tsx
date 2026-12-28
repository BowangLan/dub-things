import { ArrowLeft } from "lucide-react";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { Link } from "@/components/shared/navigation/link";
import { requestRevoke, revokeProject } from "@/lib/db/revoke";
import { revokePath } from "@/lib/revoke-path";
import { getProject } from "@/lib/services/projects";
import { RemovalForm } from "./removal-form";

export const metadata = { title: "Project Removal", robots: { index: false } };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string | string[]; request?: string }>;
}) {
  const { projectId, request } = await searchParams;
  if (!projectId || typeof projectId !== "string") notFound();
  const project = await getProject(projectId);
  if (!project || project.claimed) notFound();
  const id = project.id;
  const requesting = request === "1";

  async function submit(form: FormData) {
    "use server";
    if (requesting) {
      const result = await requestRevoke(id, form);
      if (!result.error) revalidatePath("/admin");
      return result;
    }
    const code = form.get("code");
    if (typeof code !== "string" || !(await revokeProject(id, code)))
      return {
        error: "Couldn’t take down this project. Check the code and try again.",
      };
    revalidatePath("/", "layout");
    redirect("/projects");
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
