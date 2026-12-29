import type { AdminData } from "./shared";

type Request = AdminData["revokeRequests"][number];

export const requestDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Los_Angeles",
});

export function RevokeRequestDetails({ request }: { request: Request }) {
  return (
    <>
      <p>
        <strong>{request.name}</strong> · {request.email}
        <br />
        <span className="text-xs text-muted-foreground">
          Project ID · {request.project_id}
          <br />
          Submitted {requestDate.format(request.created_at * 1000)} PT
        </span>
      </p>
      {request.additional_info && (
        <p className="whitespace-pre-wrap">{request.additional_info}</p>
      )}
    </>
  );
}
