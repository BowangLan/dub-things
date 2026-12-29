import { createFileRoute } from "@tanstack/react-router";
import { GET, POST } from "../mcp/route";
export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      GET: ({ request }) => GET(request),
      POST: ({ request }) => POST(request),
    },
  },
});
