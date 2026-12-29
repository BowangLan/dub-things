import { expect, test } from "@playwright/test";

test("numeric flags keep their meaning on direct dashboard links", async ({
  request,
}) => {
  const response = await request.get("/dashboard?submit=1");
  expect(response.status()).toBe(200);
  expect(await response.text()).toMatch(/<h1[^>]*>Submit Project<\/h1>/);
});

test("machine endpoints reject unauthenticated requests without sign-in redirects", async ({
  request,
}) => {
  const access = await request.get("/api/admin-access");
  expect(await access.json()).toBeNull();
  expect(access.headers()["cache-control"]).toContain("no-store");
  const webhook = await request.post("/api/webhooks/clerk", {
    data: { type: "user.created" },
  });
  expect([400, 503]).toContain(webhook.status());
  const metadata = await request.get(
    "/.well-known/oauth-protected-resource/mcp",
  );
  expect([200, 503]).toContain(metadata.status());
  const mcp = await request.get("/mcp");
  expect(mcp.status()).toBe(metadata.ok() ? 401 : 503);
});
