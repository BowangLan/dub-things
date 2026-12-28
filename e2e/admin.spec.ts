import { test, expect } from "@playwright/test";

test("signed-out visitors cannot see admin data", async ({ page }) => {
  for (const path of [
    "/admin",
    "/admin?tab=teams",
    "/admin?tab=featured",
    "/admin?edit=sample-1",
    "/admin?create=1",
  ]) {
    const response = await page.goto(path);
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByText("Admin Access Required")).toBeVisible();
    await expect(page.locator(".public-backdrop")).toHaveCount(0);
    await expect(page.getByText("New Project")).toHaveCount(0);
    expect(await response?.text()).not.toContain("Sample 01");
  }
});

test("admin generates a revoke code independently of project edits", async ({
  page,
}) => {
  test.setTimeout(150000);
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
  await expect(
    page.getByRole("button", { name: "Open Account Menu" }),
  ).toBeVisible({
    timeout: 15000,
  });
  await page.goto("/admin");
  await page.getByRole("link", { name: /Sample 40/ }).click();
  await expect(
    page.getByRole("button", { name: "Save Changes" }),
  ).toBeVisible();
  const name = page.getByLabel("Name", { exact: true });
  const generate = page.getByRole("button", { name: "Generate Revoke Code" });
  const code = page.locator("main code");
  await expect(page.locator('input[name="code"]')).toHaveCount(0);
  const team = page.getByRole("checkbox", { name: /Sample Team/ });
  await team.check();
  await expect(generate).toBeHidden();
  await team.uncheck();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(generate).toBeInViewport();
  await name.fill("Unsaved Name");
  await generate.click();
  await expect(code).toHaveText(/^[0-9a-f]{8}$/);
  await expect(name).toHaveValue("Unsaved Name");
  const first = await code.innerText();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  await expect(name).toHaveValue("Sample 40");
  await expect(code).toHaveCount(0);
  await expect(page.getByText("A code is active.")).toBeVisible();
  await generate.click();
  await expect(code).toHaveText(/^[0-9a-f]{8}$/);
  const current = await code.innerText();
  await page.goto("/projects/sample-40");
  await page.getByText("Take Down This Project").click();
  const takeDown = page.getByRole("button", { name: "Take Down Project" });
  await page.getByLabel("Revoke Code").fill(first);
  await takeDown.click();
  await expect(page.getByText(/Couldn’t take down/)).toBeVisible();
  await page.getByLabel("Revoke Code").fill(current);
  await takeDown.click();
  await expect(page).not.toHaveURL(/projects\/sample-40/, { timeout: 30000 });
  await page.goto("/admin?edit=sample-40");
  await expect(
    page.getByRole("button", { name: "Restore Project" }),
  ).toBeVisible();
  await expect(generate).toHaveCount(0);
  await page.getByRole("button", { name: "Restore Project" }).click();
  await expect(generate).toBeVisible();
  await page.goto("/admin?edit=sample-2");
  await expect(page.getByText("Claimed", { exact: true })).toBeVisible();
  await expect(generate).toHaveCount(0);
});
