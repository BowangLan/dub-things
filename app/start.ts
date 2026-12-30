import { clerkMiddleware } from "@clerk/tanstack-react-start/server";
import { createMiddleware, createStart } from "@tanstack/react-start";

const avatarPath = /^\/api\/github-avatar\/\d{1,15}$/;

const site = createMiddleware().server(async ({ request, next }) => {
  const url = new URL(request.url);
  if (
    url.pathname === "/" &&
    ["q", "category", "campus", "platform", "sort", "view", "page"].some(
      (key) => url.searchParams.has(key),
    )
  ) {
    return new Response(null, {
      status: 308,
      headers: { Location: "/projects" + url.search },
    });
  }
  const result = await next();
  if (!avatarPath.test(url.pathname) || !result.response.ok)
    result.response.headers.set("Cache-Control", "private, no-store");
  if (/^\/(admin|dashboard)(\/|$)/.test(url.pathname)) {
    result.response.headers.set(
      "Content-Security-Policy",
      "frame-ancestors 'none'",
    );
    result.response.headers.set("X-Frame-Options", "DENY");
    result.response.headers.set("Referrer-Policy", "no-referrer");
  }
  return result;
});

const sessions = createMiddleware().server((ctx) => {
  // MCP authenticates OAuth bearer tokens independently of browser sessions.
  const { pathname } = new URL(ctx.request.url);
  if (
    avatarPath.test(pathname) ||
    pathname === "/mcp" ||
    pathname === "/.well-known/oauth-protected-resource/mcp"
  )
    return ctx.next();
  return clerkMiddleware({
    publishableKey: import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
  }).options.server!(ctx);
});

export const startInstance = createStart(() => ({
  requestMiddleware: [site, sessions],
}));
