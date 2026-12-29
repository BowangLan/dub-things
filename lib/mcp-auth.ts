import { clerkClient } from "@clerk/tanstack-react-start/server";
import { parsePublishableKey } from "@clerk/shared/keys";
import { isAdmin } from "./admin";

const scope = "profile";

export function metadata() {
  const resource = process.env.MCP_RESOURCE_URL;
  const key = parsePublishableKey(
    process.env.VITE_CLERK_PUBLISHABLE_KEY ??
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  );
  if (!resource || !key || !URL.canParse(resource)) return;
  const url = new URL(resource);
  if (resource !== url.origin + "/mcp" || url.protocol !== "https:") return;
  return {
    resource,
    authorization_servers: ["https://" + key.frontendApi],
    scopes_supported: [scope],
    bearer_methods_supported: ["header"],
  };
}

export async function authorize(request: Request) {
  const config = metadata();
  if (!config) return new Response("MCP is not configured", { status: 503 });
  const { origin } = new URL(config.resource);
  const caller = request.headers.get("origin");
  if (caller && caller !== origin) return new Response(null, { status: 403 });
  const challenge = (status: number) =>
    new Response(null, {
      status,
      headers: {
        "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp", scope="${scope}"`,
      },
    });
  if (!/^Bearer \S+$/i.test(request.headers.get("authorization") ?? ""))
    return challenge(401);
  const clerk = clerkClient();
  const state = await clerk.authenticateRequest(request, {
    acceptsToken: "oauth_token",
    audience: config.resource,
  });
  const auth = state.toAuth();
  if (!auth?.isAuthenticated || auth.tokenType !== "oauth_token")
    return challenge(401);
  if (!auth.scopes.includes(scope)) return challenge(403);
  const { primaryEmailAddress: email } = await clerk.users.getUser(auth.userId);
  if (!isAdmin(email?.emailAddress, email?.verification?.status === "verified"))
    return new Response("Administrator access required", { status: 403 });
}
