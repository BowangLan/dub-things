import { Link } from "@/components/shared/navigation/link";
import { AdminForm } from "../forms/admin-form";
import { panel, type AdminData } from "./shared";

export function Claims({ claims }: { claims: AdminData["claims"] }) {
  return (
    <section className="max-w-3xl space-y-4">
      <h2>Project Claims</h2>
      <p className="text-muted-foreground">
        Verify the requester’s connection to the project before approving.
        Approval grants all team members edit access, clears the revoke code and
        closes competing claims.
      </p>
      {claims.length === 0 && <p>No claims to review.</p>}
      {claims.map((c) => (
        <article className={panel + " wrap-anywhere"} key={c.id}>
          <h3 className="text-lg font-semibold">
            <Link
              className="text-primary hover:underline"
              href={"/projects/" + encodeURIComponent(c.project_id)}
            >
              {c.project} ↗
            </Link>
          </h3>
          <p>
            <strong>{c.team}</strong> · {c.email}
            <br />
            <span className="text-xs text-muted-foreground">
              Team ID · {c.team_id}
            </span>
          </p>
          <p className="whitespace-pre-wrap">{c.evidence}</p>
          <div className="flex gap-3">
            <AdminForm action="approve-claim" id={c.id} label="Approve Claim" />
            <AdminForm action="decline-claim" id={c.id} label="Decline Claim" />
          </div>
        </article>
      ))}
    </section>
  );
}
