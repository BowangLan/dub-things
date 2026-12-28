import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Input } from "@/components/ui/controls/input";
import { displayLabel } from "@/lib/utils";
import { AdminForm } from "../forms/admin-form";
import { panel, type AdminData } from "./shared";

export function Submissions({
  submissions,
}: {
  submissions: AdminData["submissions"];
}) {
  return (
    <section className="max-w-3xl space-y-4">
      <h2>Project Submissions</h2>
      {!submissions.length && <p>No submissions to review.</p>}
      {submissions.map((s) => (
        <article className={panel + " wrap-anywhere"} key={s.id}>
          <div>
            <h3 className="text-lg font-semibold">{s.name}</h3>
            <p className="text-muted-foreground">
              {[displayLabel(s.category), s.campus, displayLabel(s.format)]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <p className="whitespace-pre-wrap">{s.description}</p>
          {s.credits && <p>Credits · {s.credits}</p>}
          <ul className="space-y-1 text-primary">
            {[s.url, ...s.repos.split("\n")].map(
              (link, i) =>
                link && (
                  <li key={i}>
                    <ExternalLink className="hover:underline" href={link}>
                      {link} ↗
                    </ExternalLink>
                  </li>
                ),
            )}
          </ul>
          <div className="space-y-2 border-t pt-4">
            <h3 className="font-semibold">Private Review Details</h3>
            <p>
              {s.email} · {s.team ?? "Solo"}
            </p>
            <p className="whitespace-pre-wrap">{s.uw_connection}</p>
            <p className="text-muted-foreground">
              Approval publishes the listing and grants edit access to{" "}
              {s.team
                ? "the selected team"
                : "a new team owned by the submitter"}
              .
            </p>
          </div>
          <AdminForm
            action="approve-submission"
            id={s.id}
            label="Approve And Publish"
          >
            <label className="block font-medium">
              Project ID
              <Input
                name="project_id"
                className="mt-2"
                required
                maxLength={100}
                defaultValue={s.name
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .slice(0, 100)
                  .replace(/^-|-$/g, "")}
              />
            </label>
          </AdminForm>
          <AdminForm
            action="decline-submission"
            id={s.id}
            label="Decline Submission"
          />
        </article>
      ))}
    </section>
  );
}
