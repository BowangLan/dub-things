import { useState } from "react";
import { Button } from "@/components/ui/controls/button";
import { revokePath } from "@/lib/revoke-path";
import { homeUrl } from "@/lib/seo";
import { panel, type AdminData } from "./shared";

type Request = AdminData["revokeRequests"][number];

export function RevokeInstructions({
  request,
  code,
}: {
  request: Request;
  code: string;
}) {
  const [copyLabel, setCopyLabel] = useState("Copy Message");
  const url = new URL(revokePath(request.project_id), homeUrl).href;
  const message = `Your request to remove ${request.project} was approved. Open ${url} and enter the revoke code ${code} to take down the listing.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopyLabel("Copied");
    } catch {
      setCopyLabel("Copy Manually");
    }
  }

  return (
    <article className={panel + " border-primary wrap-anywhere"} role="status">
      <h3>Send Removal Instructions</h3>
      <p>
        Email this message to <strong>{request.email}</strong> before leaving.
        The code won’t be shown again.
      </p>
      <p className="bg-accent p-4 leading-relaxed select-all">{message}</p>
      <Button onClick={copy}>{copyLabel}</Button>
    </article>
  );
}
