import { createFileRoute } from "@tanstack/react-router";
import { GET } from "../mcp/metadata";
export const Route = createFileRoute(
  "/.well-known/oauth-protected-resource/mcp",
)({ server: { handlers: { GET } } });
