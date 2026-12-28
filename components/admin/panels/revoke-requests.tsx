"use client";

import { useState, useTransition } from "react";
import { reviewRevokeRequest } from "@/app/admin/actions";
import { Link } from "@/components/shared/navigation/link";
import { Button } from "@/components/ui/controls/button";
import { RevokeInstructions } from "./revoke-instructions";
import { panel, type AdminData } from "./shared";

type Request = AdminData["revokeRequests"][number];

export function RevokeRequests({ requests }: { requests: Request[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [approvals, setApprovals] = useState<
    { request: Request; code: string }[]
  >([]);

  function review(request: Request, decision: "accept" | "decline") {
    setError("");
    start(async () => {
      try {
        const { error, code } = await reviewRevokeRequest(request.id, decision);
        if (error) setError(error);
        else if (code)
          setApprovals((prev) => [
            { request, code },
            ...prev.filter((a) => a.request.project_id !== request.project_id),
          ]);
      } catch {
        setError("Could not confirm the change. Refresh to check the queue.");
      }
    });
  }

  return (
    <section className="max-w-3xl space-y-4">
      <h2>Revoke Requests</h2>
      <p className="text-muted-foreground">
        Verify the requester’s connection to the project. Accepting generates a
        new code, replaces any previous code and closes other requests for this
        project. Send the code to the requester by email.
      </p>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {approvals.map(({ request, code }) => (
        <RevokeInstructions key={request.id} request={request} code={code} />
      ))}
      {!requests.length && <p>No requests to review.</p>}
      {requests.map((r) => (
        <article className={panel + " wrap-anywhere"} key={r.id}>
          <h3 className="text-lg font-semibold">
            <Link
              className="text-primary hover:underline"
              href={"/projects/" + encodeURIComponent(r.project_id)}
            >
              {r.project} ↗
            </Link>
          </h3>
          <p>
            <strong>{r.name}</strong> · {r.email}
            <br />
            <span className="text-xs text-muted-foreground">
              Project ID · {r.project_id}
            </span>
          </p>
          {r.additional_info && (
            <p className="whitespace-pre-wrap">{r.additional_info}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button disabled={pending} onClick={() => review(r, "accept")}>
              Accept Request
            </Button>
            <Button
              disabled={pending}
              variant="outline"
              onClick={() => review(r, "decline")}
            >
              Decline Request
            </Button>
          </div>
        </article>
      ))}
    </section>
  );
}
