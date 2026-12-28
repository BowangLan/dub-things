import { test, expect } from "@playwright/test";

test("Clerk offers Google and passwordless email login", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByRole("button", { name: /Google/i })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  if (!process.env.CLERK_SMOKE_EMAIL) return;
  test.setTimeout(90000);
  expect(process.env.CLERK_SMOKE_EMAIL).toMatch(/\+clerk_test@/);
  await page.getByLabel("Email address").fill(process.env.CLERK_SMOKE_EMAIL);
  await page.getByRole("button", { name: /^Continue$/i }).click();
  await page
    .locator('input[autocomplete="one-time-code"]')
    .first()
    .pressSequentially("424242");
  const account = page.getByRole("button", { name: "Open Account Menu" });
  await expect(account).toBeVisible({ timeout: 15000 });
  await page.reload();
  await account.press("ArrowDown");
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem")).toHaveText([
    "My Dashboard",
    "Manage Account",
    "Sign Out",
  ]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(account).toBeFocused();
  await account.click();
  await menu.getByRole("menuitem", { name: "Manage Account" }).click();
  await expect(menu).toBeHidden();
  const profile = page.locator(".cl-userProfile-root");
  await expect(profile).toBeVisible({ timeout: 15000 });
  await page.keyboard.press("Escape");
  await expect(profile).toBeHidden();
  await account.click();
  await menu.getByRole("menuitem", { name: "Sign Out" }).click();
  await expect(
    page.getByRole("button", { name: "Sign In", exact: true }),
  ).toBeEnabled();
});

test("Google sign-in redirects to Google Accounts", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await context.route("https://accounts.google.com/**", (route) =>
    route.fulfill({ status: 200, body: "" }),
  );
  const redirect = context.waitForEvent(
    "request",
    (request) =>
      request.isNavigationRequest() &&
      new URL(request.url()).hostname === "accounts.google.com",
  );
  await page.getByRole("button", { name: /Google/i }).click();
  await redirect;
});
