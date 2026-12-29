import { createFileRoute } from "@tanstack/react-router";
import { GET } from "../api/admin-access/route";
export const Route = createFileRoute("/api/admin-access")({
  server: { handlers: { GET } },
});
