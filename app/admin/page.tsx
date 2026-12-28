import { displayLabel } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, Plus, Search } from "lucide-react";
import { categories, Tag } from "@/components/marks";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { adminData } from "@/lib/db/admin";
import { adminAccess } from "./access";
import { AdminForm } from "./form";

export const metadata = { title: "Admin", robots: { index: false } };
type Data = Awaited<ReturnType<typeof adminData>>;
const panel = "border bg-card p-5 sm:p-7 space-y-5";
const grid = "grid gap-4 sm:grid-cols-2";
const input = "mt-1.5 font-normal";
function Field({
  name,
  label,
  value,
  multi = false,
  required = false,
  type = "text",
}: {
  name: string;
  label: string;
  value?: string | number | null;
  multi?: boolean;
  required?: boolean;
  type?: string;
}) {
  const props = { name, required, defaultValue: value ?? "", className: input };
  return (
    <label className="block min-w-0 font-medium">
      {label}
      {multi ? (
        <Textarea {...props} rows={3} />
      ) : (
        <Input
          {...props}
          type={type}
          list={name === "category" ? "categories" : undefined}
          autoComplete="off"
        />
      )}
    </label>
  );
}

function Editor({ data }: { data: Data }) {
  const { project: p, builders, repos, teams, assigned, resources } = data;
  return (
    <>
      <Link className="inline-flex gap-2 text-primary" href="/admin">
        <ArrowLeft size={17} />
        All Projects
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2>{p?.name ?? "New Project"}</h2>
        {p && !p.revoked && (
          <Link className="text-primary" href={"/projects/" + p.id}>
            View Public Page ↗
          </Link>
        )}
      </div>
      <AdminForm
        action={p ? "save" : "create"}
        id={p?.id}
        label={p ? "Save Changes" : "Create Project"}
      >
        <section className={panel}>
          <h2>Listing</h2>
          {p ? (
            <p className="text-muted-foreground">Project ID · {p.id}</p>
          ) : (
            <Field name="id" label="Project ID (URL slug)" required />
          )}
          <div className={grid}>
            <Field name="name" label="Name" value={p?.name} required />
            <Field
              name="category"
              label="Category"
              value={p?.category}
              required
            />
            <datalist id="categories">
              {categories.slice(1).map(([c]) => (
                <option key={c} value={c}>
                  {displayLabel(c)}
                </option>
              ))}
            </datalist>
            <Field name="campus" label="Campus" value={p?.campus} />
            <Field name="format" label="Format" value={p?.format} />
            <Field name="url" label="Project URL" type="url" value={p?.url} />
            <Field
              name="source_order"
              label="Featured order (starts at 0)"
              value={p?.source_order}
              type="number"
            />
          </div>
          <Field
            name="description"
            label="Description"
            multi
            required
            value={p?.description}
          />
          <Field name="credits" label="Public credits" value={p?.credits} />
          <Field
            name="builders"
            label="Builders · one ID | name per line"
            multi
            value={builders.map((b) => b.id + " | " + b.name).join("\n")}
          />
          <p className="text-muted-foreground">
            Builder names and repository details are shared across projects with
            the same IDs.
          </p>
        </section>
        <section className={panel}>
          <h2>Teams And Takedowns</h2>
          <Link href="/admin?tab=teams" className="text-primary">
            Manage Teams And Users ↗
          </Link>
          <div className={grid}>
            {teams.map((t) => (
              <label key={t.id}>
                <input
                  type="checkbox"
                  name="team"
                  value={t.id}
                  defaultChecked={assigned.includes(t.id)}
                />{" "}
                {t.name} ({t.id})
              </label>
            ))}
          </div>
          <p>Linking a team claims the project and clears its revoke code.</p>
          {!p?.revoked && (
            <Field
              name="code"
              type="password"
              label={
                p?.has_code
                  ? "Replace Revoke Code (leave blank to keep)"
                  : "Set Revoke Code For An Unclaimed Project"
              }
            />
          )}
          {!!p?.has_code && (
            <label>
              <input type="checkbox" name="clear" /> Clear Current Code
            </label>
          )}
        </section>
        <section className={panel}>
          <h2>Links And Repositories</h2>
          <Field
            name="repos"
            multi
            label="One GitHub URL | license | stars | forks | creation date per line"
            value={repos
              .map((r) =>
                [r.url, r.license, r.stars, r.forks, r.created].join(" | "),
              )
              .join("\n")}
          />
          {(["profile", "source", "unavailable"] as const).map((kind) => (
            <Field
              key={kind}
              name={kind}
              label={kind + " links · one HTTPS URL per line"}
              multi
              value={resources
                .filter((r) => r.kind === kind)
                .map((r) => r.url)
                .join("\n")}
            />
          ))}
        </section>
        <section className={panel}>
          <h2>Project Notes</h2>
          <div className={grid}>
            {(
              [
                "date_shown",
                "date_basis",
                "scope",
                "evidence_group",
                "evidence_type",
                "confidence",
                "score",
              ] as const
            ).map((key) => (
              <Field
                key={key}
                name={key}
                label={key[0].toUpperCase() + key.slice(1).replaceAll("_", " ")}
                value={p?.[key] ?? (key === "scope" ? "Main" : "")}
              />
            ))}
          </div>
          <Field name="traction" label="Traction" multi value={p?.traction} />
        </section>
      </AdminForm>
      {p && (
        <section className={panel}>
          <h2>Visibility</h2>
          <p>
            {p.revoked
              ? "Hidden from the directory."
              : "Published. Taking down the listing clears its revoke code."}
          </p>
          <AdminForm
            action={p.revoked ? "restore" : "hide"}
            id={p.id}
            label={p.revoked ? "Restore Project" : "Take Down Project"}
          />
          <details>
            <summary className="cursor-pointer text-destructive">
              Permanently Delete
            </summary>
            <AdminForm action="delete" id={p.id} label="Delete Project" danger>
              <Field
                name="confirm"
                label={"Type " + p.id + " to confirm"}
                required
              />
            </AdminForm>
          </details>
        </section>
      )}
    </>
  );
}

function Teams({ data }: { data: Data }) {
  return (
    <div className="grid items-start gap-5 md:grid-cols-2">
      <section className={panel}>
        <h2>Teams ({data.teams.length})</h2>
        <p>
          Enter comma-separated Clerk user IDs. New IDs are added to the local
          directory.
        </p>
        {[undefined, ...data.teams].map((t) => (
          <div
            key={t?.id ?? "new-team-form!"}
            className="space-y-3 border-t pt-4"
          >
            <AdminForm
              action={t ? "team" : "create-team"}
              id={t?.id}
              label={t ? "Save Team" : "Create Team"}
            >
              {t ? (
                <strong>{t.id}</strong>
              ) : (
                <Field name="id" label="Team ID" required />
              )}
              <Field name="name" label="Team name" required value={t?.name} />
              <Field name="members" label="Member IDs" value={t?.members} />
            </AdminForm>
            {t && (
              <AdminForm
                action="remove-team"
                label="Delete Team"
                id={t.id}
                danger
              />
            )}
          </div>
        ))}
      </section>
      <section className={panel}>
        <h2>Users ({data.users.length})</h2>
        <p>
          Removing a user here only affects local memberships. Clerk accounts
          and admin access are managed separately.
        </p>
        <AdminForm action="user" label="Add User">
          <Field name="id" label="Clerk user ID" required />
        </AdminForm>
        {data.users.map((u) => (
          <div
            key={u.id}
            className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
          >
            <span className="break-all">{u.id}</span>
            <AdminForm
              action="remove-user"
              id={u.id}
              label="Remove User"
              danger
            />
          </div>
        ))}
      </section>
    </div>
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    edit?: string;
    create?: string;
    tab?: string;
    q?: string;
    status?: string;
    saved?: string;
  }>;
}) {
  if (!(await adminAccess()))
    return (
      <div className="content">
        <h1>Admin Access Required</h1>
        <p>Sign in with an authorized email address to manage the directory.</p>
      </div>
    );
  const { edit, create, tab, q = "", status = "", saved } = await searchParams;
  if (Array.isArray(edit) || Array.isArray(q)) notFound();
  const data = await adminData(edit, tab === "teams" && !edit && !create);
  if (edit && !data.project) notFound();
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
    <div className="wrap space-y-6 py-10 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Directory Admin</h1>
        <Button asChild>
          <Link href="/admin?create=1">
            <Plus />
            New Project
          </Link>
        </Button>
      </div>
      <div className="flex gap-6 border-b font-semibold">
        {[
          ["Projects", "/admin"],
          ["Teams & Users", "/admin?tab=teams"],
        ].map(([label, href], i) => (
          <Link
            key={label}
            href={href}
            className={
              "pb-3 " +
              ((tab === "teams") === (i === 1)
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
      {edit || create ? (
        <div className="mx-auto max-w-3xl space-y-6" key={edit ?? "new!"}>
          <Editor data={data} />
        </div>
      ) : tab === "teams" ? (
        <Teams data={data} />
      ) : (
        <>
          <form className="flex flex-wrap items-center gap-3">
            <label className="searchbox min-w-48 flex-1">
              <Search size={17} />
              <input
                className="w-full outline-none"
                name="q"
                defaultValue={q}
                aria-label="Search Projects"
                placeholder="Search projects, builders or teams"
              />
            </label>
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
          </form>
          <p className="text-muted-foreground">
            {rows.length} of {data.rows.length} projects
          </p>
          <div className="divide-y overflow-hidden border bg-card">
            {rows.map((r) => (
              <Link
                key={r.id}
                href={"/admin?edit=" + r.id}
                className="grid grid-cols-[1fr_auto] items-center gap-4 p-4 hover:bg-accent md:grid-cols-[2fr_1fr_1fr_110px_auto]"
              >
                <div>
                  <strong>{r.name}</strong>
                  <p className="text-muted-foreground">
                    {r.campus} · {displayLabel(r.format)}
                  </p>
                </div>
                <div className="hidden md:block">
                  <Tag category={r.category} />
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
    </div>
  );
}
