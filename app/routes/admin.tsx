import { FeaturePanel } from "../admin/featured/panel";
import { SearchForm } from "@/components/shared/navigation/search-form";
import { Link } from "@/components/shared/navigation/link";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import Loading from "../admin/loading";
import { SearchBox } from "@/components/shared/search-box";
import { ChevronRight, Plus } from "lucide-react";
import { CategoryTag } from "@/components/projects/categories/category-tag";
import { ProjectEditor } from "@/components/admin/panels/project-editor";
import { Submissions } from "@/components/admin/panels/submissions";
import { RevokeRequests } from "@/components/admin/panels/revoke-requests";
import { Claims } from "@/components/admin/panels/claims";
import { Teams } from "@/components/admin/panels/teams";
import { Button } from "@/components/ui/controls/button";

import { loadAdmin } from "../admin/load.server";
const load = createServerFn({ method: "POST" })
  .validator(z.record(z.string(), z.string()))
  .handler(({ data }) => loadAdmin(data));
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin · Dub Things" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => load({ data: deps }),
  pendingComponent: Loading,
  component: Page,
});
function Page() {
  const result = Route.useLoaderData();
  if (!result)
    return (
      <main className="m-auto min-h-[80vh] w-[min(90%,820px)] py-13">
        <h1 className="text-[clamp(30px,4vw,40px)]">Admin Access Required</h1>
        <p className="mt-2.5 leading-[1.7] text-prose">
          Sign in with an authorized email address to manage the directory.
        </p>
      </main>
    );
  const { data, params, features, history } = result;
  const { edit, create, tab, q = "", status = "", saved } = params;
  if (edit || create)
    return (
      <ProjectEditor key={edit ?? "new!"} data={data} saved={saved === "1"} />
    );
  const rows = data.rows.filter(
    (r) =>
      [r.name, r.id, r.credits, r.category, r.team_names]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (status === "hidden"
        ? r.revoked
        : status === "published"
          ? !r.revoked
          : status === "claimed"
            ? r.team_names
            : status === "unclaimed"
              ? !r.team_names
              : true),
  );
  return (
    <main className="page-width space-y-6 py-10 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Directory Admin</h1>
        <Button asChild>
          <Link href="/admin?create=1">
            <Plus />
            New Project
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap gap-x-6 border-b font-semibold">
        {[
          ["Projects", ""],
          ["Featured Projects", "featured"],
          ["Teams & Users", "teams"],
          [`Claims (${data.claims.length})`, "claims"],
          [
            `Revoke Requests (${data.revokeRequests.length})`,
            "revoke-requests",
          ],
          [`Submissions (${data.submissions.length})`, "submissions"],
        ].map(([label, key]) => (
          <Link
            key={key}
            href={key ? "/admin?tab=" + key : "/admin"}
            className={
              "pb-3 " +
              ((tab ?? "") === key
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground")
            }
          >
            {label}
          </Link>
        ))}
      </div>
      {saved === "1" && (
        <p role="status" className="bg-success/10 p-3 text-success">
          Changes saved.
        </p>
      )}
      {features ? (
        <FeaturePanel data={features} />
      ) : tab === "teams" ? (
        <Teams data={data} />
      ) : tab === "claims" ? (
        <Claims claims={data.claims} />
      ) : tab === "revoke-requests" ? (
        <RevokeRequests requests={data.revokeRequests} history={history} />
      ) : tab === "submissions" ? (
        <Submissions submissions={data.submissions} />
      ) : (
        <>
          <SearchForm
            key={JSON.stringify([q, status])}
            action="/admin"
            className="flex flex-wrap items-center gap-3"
          >
            <SearchBox
              variant="admin"
              className="w-full"
              name="q"
              defaultValue={q}
              aria-label="Search Projects"
              placeholder="Search projects, builders or teams"
            />
            <select
              className="h-8 border border-input bg-card px-2 text-xs"
              name="status"
              aria-label="Filter Projects"
              defaultValue={status}
            >
              {["", "published", "hidden", "claimed", "unclaimed"].map((s) => (
                <option value={s} key={s}>
                  {s ? s[0].toUpperCase() + s.slice(1) : "All Statuses"}
                </option>
              ))}
            </select>
            <Button>Filter</Button>
            <Link href="/admin">Reset</Link>
          </SearchForm>
          <p className="text-muted-foreground">
            {rows.length} of {data.rows.length} projects
          </p>
          <div className="divide-y overflow-hidden border bg-card">
            {rows.map((r) => (
              <Link
                key={r.id}
                prefetch="intent"
                href={"/admin?edit=" + r.id}
                className="grid grid-cols-[1fr_auto] items-center gap-4 p-4 hover:bg-accent md:grid-cols-[2fr_1fr_1fr_110px_auto]"
              >
                <div>
                  <strong>{r.name}</strong>
                  <p className="text-muted-foreground">
                    {[r.campus, ...r.platforms].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="hidden md:block">
                  <CategoryTag category={r.category} />
                </div>
                <span className="hidden md:block">
                  {r.team_names ||
                    (r.has_code ? "Unclaimed · code set" : "Unclaimed")}
                </span>
                <span
                  className={r.revoked ? "text-destructive" : "text-success"}
                >
                  {r.revoked ? "Hidden" : "Published"}
                </span>
                <ChevronRight className="hidden md:block" size={16} />
              </Link>
            ))}
            {!rows.length && <p className="p-6">No matching projects.</p>}
          </div>
        </>
      )}
    </main>
  );
}
