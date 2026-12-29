import { SignInButton, Show } from "@clerk/tanstack-react-start";
import { ArrowLeft, Check } from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import Loading from "../dashboard/loading";
import { Button } from "@/components/ui/controls/button";
import { submitProjectUrl } from "@/lib/site";
import { dashboardData } from "@/lib/db/dashboard";
import { getProject } from "@/lib/services/projects";
import { dashboardUser } from "../dashboard/access";
import { Overview } from "../dashboard/overview";
import { FeatureRequest } from "../dashboard/feature-request";
import { Team } from "../dashboard/team";
import { NewTeam } from "../dashboard/new-team";
import { Claim } from "../dashboard/claim";
import { EditProject } from "../dashboard/edit-project";

const load = createServerFn({ method: "POST" })
  .validator(z.record(z.string(), z.string()))
  .handler(async ({ data: params }) => {
    const user = await dashboardUser();
    if (!user) return { params };
    const projectId =
      params.submit !== "1" && !params.team && (params.edit || params.claim);
    const [data, project] = await Promise.all([
      dashboardData(user),
      projectId ? getProject(projectId) : undefined,
    ]);
    if (
      params.submit !== "1" &&
      params.team &&
      !data.groups.some((t) => t.id === params.team)
    )
      throw notFound();
    if (
      projectId &&
      (!project ||
        (params.edit &&
          !data.listings.some((p) => p.id === params.edit && !p.hidden)))
    )
      throw notFound();
    return { params, data, project, userId: user.id };
  });
export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "My Dashboard · Dub Things" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => load({ data: deps }),
  pendingComponent: Loading,
  component: Page,
});
function missing(): never {
  throw notFound();
}
function Page() {
  const { params, data, project, userId } = Route.useLoaderData();
  const submitting = params.submit === "1";
  const { team, edit, claim, saved, placement } = params;
  if (!data)
    return (
      <main className="page-width min-h-[75vh] space-y-5 py-16">
        <h1>
          {submitting
            ? "Submit Project"
            : claim
              ? "Claim Project"
              : "My Dashboard"}
        </h1>
        <p className="text-muted-foreground">
          Sign in with a verified email address to manage teams and projects.
        </p>
        <Show when="signed-out">
          <SignInButton
            mode="modal"
            forceRedirectUrl={
              submitting
                ? submitProjectUrl
                : claim
                  ? "/dashboard?claim=" + encodeURIComponent(claim)
                  : "/dashboard"
            }
          >
            <Button size="lg">Sign In To Continue</Button>
          </SignInButton>
        </Show>
      </main>
    );
  let title = "My Dashboard";
  let content = <Overview data={data} />;
  const detail = Boolean(
    submitting || team || edit || claim || placement || params.new,
  );
  if (submitting) {
    title = "Submit Project";
    content = <EditProject groups={data.groups} />;
  } else if (team) {
    const group = data.groups.find((t) => t.id === team) ?? missing();
    title = group.name;
    content = <Team group={group} userId={userId} data={data} />;
  } else if (edit) {
    if (!data.listings.some((p) => p.id === edit && !p.hidden))
      throw notFound();
    title = "Edit Project";
    content = <EditProject project={project ?? missing()} />;
  } else if (claim) {
    title = "Claim Project";
    content = <Claim project={project ?? missing()} data={data} />;
  } else if (placement) {
    const listing =
      data.listings.find((p) => p.id === placement && !p.hidden) ?? missing();
    title = "Homepage Placement";
    content = <FeatureRequest project={listing} data={data} />;
  } else if (params.new) {
    title = "Create Team";
    content = <NewTeam fromSubmission={params.from === "submit"} />;
  }
  return (
    <main className="page-width min-h-[80vh] space-y-7 pt-8 pb-16 text-sm wrap-anywhere sm:pt-12">
      {detail && (
        <Link
          className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
          href="/dashboard"
        >
          <ArrowLeft size={16} />
          My Dashboard
        </Link>
      )}
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {saved === "1" && (
        <p role="status" className="flex items-center gap-2 text-success">
          <Check size={16} />
          {params.submitted === "1"
            ? "Project submitted for review."
            : "Changes saved."}
        </p>
      )}
      <div
        key={team || edit || claim || placement || title}
        className={detail ? "max-w-2xl" : undefined}
      >
        {content}
      </div>
    </main>
  );
}
