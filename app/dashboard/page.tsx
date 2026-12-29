import { SignInButton, Show } from "@clerk/nextjs";
import { ArrowLeft, Check } from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/controls/button";
import { submitProjectUrl } from "@/lib/site";
import { dashboardData } from "@/lib/db/dashboard";
import { getProject } from "@/lib/services/projects";
import { dashboardUser } from "./access";
import { Overview } from "./overview";
import { FeatureRequest } from "./feature-request";
import { Team } from "./team";
import { NewTeam } from "./new-team";
import { Claim } from "./claim";
import { EditProject } from "./edit-project";

export const metadata = {
  title: "My Dashboard",
  robots: { index: false, follow: false },
};
type Params = {
  team?: string;
  new?: string;
  from?: string;
  claim?: string;
  placement?: string;
  edit?: string;
  saved?: string;
  submit?: string;
  submitted?: string;
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  if (Object.values(params).some(Array.isArray)) notFound();
  const submitting = params.submit === "1";
  const user = await dashboardUser();
  const { team, edit, claim, saved, placement } = params;
  if (!user)
    return (
      <main className="mx-auto min-h-[75vh] w-[91%] max-w-xl space-y-5 py-16">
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
  const projectId = !submitting && !team && (edit || claim);
  const [data, project] = await Promise.all([
    dashboardData(user),
    projectId ? getProject(projectId) : undefined,
  ]);
  let title = "My Dashboard";
  let content = <Overview data={data} />;
  const detail = Boolean(
    submitting || team || edit || claim || placement || params.new,
  );
  if (submitting) {
    title = "Submit Project";
    content = <EditProject groups={data.groups} />;
  } else if (team) {
    const group = data.groups.find((t) => t.id === team) ?? notFound();
    title = group.name;
    content = <Team group={group} userId={user.id} data={data} />;
  } else if (edit) {
    if (!data.listings.some((p) => p.id === edit && !p.hidden)) notFound();
    title = "Edit Project";
    content = <EditProject project={project ?? notFound()} />;
  } else if (claim) {
    title = "Claim Project";
    content = <Claim project={project ?? notFound()} data={data} />;
  } else if (placement) {
    const listing =
      data.listings.find((p) => p.id === placement && !p.hidden) ?? notFound();
    title = "Homepage Placement";
    content = <FeatureRequest project={listing} data={data} />;
  } else if (params.new) {
    title = "Create Team";
    content = <NewTeam fromSubmission={params.from === "submit"} />;
  }
  return (
    <main
      className={
        "mx-auto min-h-[80vh] w-[91%] space-y-7 pb-16 text-sm wrap-anywhere " +
        (detail ? "max-w-2xl pt-8 sm:pt-12" : "max-w-5xl")
      }
    >
      {detail && (
        <Link
          className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
          href="/dashboard"
        >
          <ArrowLeft size={16} />
          My Dashboard
        </Link>
      )}
      {detail ? (
        <h1 className="border-b pb-5 text-3xl sm:text-4xl">{title}</h1>
      ) : (
        <div className="relative isolate flex min-h-28 items-center border-b sm:min-h-40">
          <div
            aria-hidden
            className="absolute inset-y-0 right-0 -z-10 w-2/5 bg-[url(/campus.png)] bg-cover bg-center mask-l-from-35% sm:w-2/3 dark:bg-[url(/campus-night.webp)]"
          />
          <h1 className="text-3xl sm:text-[42px]">{title}</h1>
        </div>
      )}
      {saved === "1" && (
        <p role="status" className="flex items-center gap-2 text-success">
          <Check size={16} />
          {params.submitted === "1"
            ? "Project submitted for review."
            : "Changes saved."}
        </p>
      )}
      <div key={team || edit || claim || placement || title}>{content}</div>
    </main>
  );
}
