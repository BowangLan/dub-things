import { test, expect } from "@playwright/test";

test("signed-out visitors cannot see admin data", async ({ page }) => {
  for (const path of [
    "/admin",
    "/admin?tab=teams",
    "/admin?edit=cona-uw-floor-plans",
    "/admin?create=1",
  ]) {
    const response = await page.goto(path);
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByText("Admin Access Required")).toBeVisible();
    await expect(page.getByText("New Project")).toHaveCount(0);
    expect(await response?.text()).not.toContain("Cona · UW floor plans");
  }
});

test("verified Clerk test admin can open a project", async ({ page }) => {
  const email = process.env.CLERK_ADMIN_TEST_EMAIL;
  test.skip(!email, "Requires a development admin account");
  expect(email).toMatch(/\+clerk_test@/);
  await page.goto("/admin");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await page.getByLabel("Email address").fill(email!);
  await page.getByRole("button", { name: /^Continue$/i }).click();
  await page
    .locator('input[autocomplete="one-time-code"]')
    .first()
    .pressSequentially("424242");
  await expect(page.locator(".cl-userButtonTrigger")).toBeVisible({
    timeout: 15000,
  });
  await page.goto("/admin");
  await page.getByRole("link", { name: /Cona · UW floor plans/ }).click();
  await expect(
    page.getByRole("button", { name: "Save Changes" }),
  ).toBeVisible();
});
