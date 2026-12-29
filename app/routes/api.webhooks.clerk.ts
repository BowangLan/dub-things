import { createFileRoute } from "@tanstack/react-router";
import { POST } from "../api/webhooks/clerk/route";
export const Route = createFileRoute("/api/webhooks/clerk")({
  server: { handlers: { POST: ({ request }) => POST(request) } },
});
