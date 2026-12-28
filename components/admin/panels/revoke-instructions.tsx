import { useState } from "react";
import { Button } from "@/components/ui/controls/button";
import { revokeMessage } from "../revoke-message";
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
  const message = revokeMessage(
    request.project_id,
    request.project,
    code,
    "approval",
  );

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
      <p className="bg-accent p-4 leading-relaxed whitespace-pre-wrap select-all">
        {message}
      </p>
      <Button onClick={copy}>{copyLabel}</Button>
    </article>
  );
}
