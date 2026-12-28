import { AdminForm } from "@/components/admin/forms/admin-form";
import { Field } from "@/components/admin/forms/field";
import { panel, type AdminData } from "@/components/admin/panels/shared";

export function Teams({ data }: { data: AdminData }) {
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
              <Field name="owner" label="Owner ID" value={t?.owner} />
              <p className="text-muted-foreground">
                Choose one member to manage invitations and claims. Changing the
                owner cancels outstanding invitations and claims.
              </p>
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
