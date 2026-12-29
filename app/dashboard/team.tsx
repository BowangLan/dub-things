import { Input } from "@/components/ui/controls/input";
import type { DashboardData } from "@/lib/db/dashboard";
import { DashboardForm } from "./form";

export function Team({
  group,
  data,
  userId,
}: {
  group: DashboardData["groups"][number];
  data: DashboardData;
  userId: string;
}) {
  const team = group.id;
  const members = data.members.filter((m) => m.team === team);
  const invitations = data.sent.filter((i) => i.team === team);
  return (
    <div className="space-y-7 divide-y [&>section]:pb-7">
      <section>
        <h2>Members</h2>
        <p className="mt-1 mb-3 text-muted-foreground">
          All members can edit the team’s published projects.
        </p>
        <ul className="divide-y">
          {members.map((m) => (
            <li
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <strong>{m.name || m.id}</strong>
                {m.id === userId ? " (You)" : ""}
                <p className="text-xs text-muted-foreground">
                  {m.owner ? "Owner" : "Member"}
                </p>
              </div>
              {group.owner && m.id !== userId && (
                <div className="flex flex-wrap gap-2">
                  <DashboardForm
                    action="transfer"
                    label="Transfer Ownership"
                    fields={{ team, member: m.id }}
                    confirm={
                      "Make " +
                      (m.name || m.id) +
                      " the owner? This cancels pending invites and claims. You’ll stay as a member."
                    }
                  />
                  <DashboardForm
                    action="remove"
                    label="Remove"
                    fields={{ team, member: m.id }}
                    confirm={"Remove " + (m.name || m.id) + " from this team?"}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
      {group.owner ? (
        <>
          <section className="space-y-4">
            <h2>Invite A Member</h2>
            <p className="text-muted-foreground">
              We won’t send an email. Ask your teammate to sign in with this
              address and accept the invitation in My Dashboard within seven
              days.
            </p>
            <DashboardForm
              action="invite"
              label="Invite Member"
              fields={{ team }}
            >
              <label className="block font-medium">
                Email Address
                <Input
                  name="email"
                  type="email"
                  placeholder="teammate@uw.edu"
                  required
                  maxLength={254}
                  className="mt-2 h-11 bg-card text-base font-normal md:text-sm"
                />
              </label>
            </DashboardForm>
            {invitations.length > 0 && (
              <h3 className="font-semibold">Pending Invitations</h3>
            )}
            {invitations.map((i) => (
              <div
                key={i.email}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                {i.email}
                <DashboardForm
                  secondary
                  action="cancel-invite"
                  label="Cancel Invitation"
                  fields={{ team, email: i.email }}
                />
              </div>
            ))}
          </section>
          <section className="space-y-4">
            <h2>Team Settings</h2>
            <DashboardForm
              action="rename"
              label="Save Name"
              secondary
              fields={{ team }}
            >
              <label className="block font-medium">
                Team Name
                <Input
                  name="name"
                  className="mt-2 h-11 bg-card text-base font-normal md:text-sm"
                  defaultValue={group.name}
                  required
                  maxLength={80}
                />
              </label>
            </DashboardForm>

            {!data.listings.some((p) => p.team === team) && (
              <DashboardForm
                action="delete-team"
                label="Delete Team"
                fields={{ team }}
                confirm="Delete this team, its memberships, invitations and claims? This cannot be undone."
              />
            )}
          </section>
        </>
      ) : (
        <DashboardForm
          action="leave"
          label="Leave Team"
          fields={{ team }}
          confirm="Leave this team and lose access to its projects?"
        />
      )}
    </div>
  );
}
