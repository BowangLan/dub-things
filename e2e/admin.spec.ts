import { test, expect } from "@playwright/test";

test("signed-out visitors cannot see admin data", async ({ page }) => {
  for (const path of [
    "/admin",
    "/admin?tab=teams",
    "/admin?tab=revoke-requests",
    "/admin?tab=featured",
    "/admin?edit=sample-1",
    "/admin?create=1",
  ]) {
    const response = await page.goto(path);
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByText("Admin Access Required")).toBeVisible();
    await expect(page.locator('header a[href="/admin"]')).toHaveCount(0);
    await expect(page.locator(".public-backdrop")).toHaveCount(0);
    await expect(page.getByText("New Project")).toHaveCount(0);
    expect(await response?.text()).not.toContain("Sample 01");
  }
});

test("signed-out builders can request removal only for published unclaimed projects", async ({
  page,
}) => {
  test.setTimeout(150000);
  await page.goto("/projects/sample-2");
  await expect(page.getByText("Request Removal")).toHaveCount(0);
  for (const query of [
    "",
    "?projectId=missing",
    "?projectId=sample-2",
    "?projectId=sample-1&projectId=sample-3",
  ]) {
    await page.goto("/revoke-projects" + query);
    await expect(page.getByLabel("Revoke Code")).toHaveCount(0);
    await expect(page.getByLabel("Contact Email")).toHaveCount(0);
  }
  await page.goto("/projects/sample-39");
  await expect(page.getByLabel("Revoke Code")).toHaveCount(0);
  await page.getByRole("link", { name: "Request Removal" }).click();
  await expect(page.getByText("Project ID · sample-39")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Sample Builder");
  await page.getByLabel("Contact Email").fill("builder@example.org");
  await page
    .getByLabel(/Additional Information/)
    .fill("We retired this project.");
  await page.getByRole("button", { name: "Submit Request" }).click();
  await expect(page.getByText(/Your request is in review/)).toBeVisible();
  await page.getByRole("link", { name: "Enter A Revoke Code" }).click();
  await page.getByLabel("Revoke Code").fill("wrong");
  await page.getByRole("button", { name: "Take Down Project" }).click();
  await expect(page.getByText(/Couldn’t take down/)).toBeVisible();
});

test("admin approves removal requests and can also issue codes directly", async ({
  page,
}) => {
  test.setTimeout(150000);
  const email = process.env.CLERK_ADMIN_TEST_EMAIL;
  test.skip(!email, "Requires a development admin account");
  expect(email).toMatch(/\+clerk_test@/);
  await page.goto("/revoke-projects?projectId=sample-38&request=1");
  await page.getByLabel("Name", { exact: true }).fill("Sample Owner");
  await page.getByLabel("Contact Email").fill("owner@example.org");
  await page.getByRole("button", { name: "Submit Request" }).click();
  await expect(page.getByText(/Your request is in review/)).toBeVisible();
  await page.goto("/");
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
  await page.getByRole("link", { name: "Admin", exact: true }).click();
  await page.getByRole("link", { name: /Revoke Requests/ }).click();
  await page
    .locator("article")
    .filter({ hasText: "owner@example.org" })
    .getByRole("button", { name: "Accept Request" })
    .click();
  const instructions = page.getByText(/Your request to remove Sample 38/);
  await expect(instructions).toContainText(
    "/revoke-projects?projectId=sample-38",
  );
  const approved = (await instructions.innerText()).match(
    /revoke code ([0-9a-f]{8})/,
  )![1];
  await page.goto("/revoke-projects?projectId=sample-38");
  await page.getByLabel("Revoke Code").fill(approved);
  await page.getByRole("button", { name: "Take Down Project" }).click();
  await expect(page).toHaveURL(/\/projects$/, { timeout: 30000 });
  await page.goto("/admin?tab=revoke-requests");
  const past = page
    .locator("details")
    .filter({ hasText: /Sample 38 · Accepted/ });
  await past.locator("summary").click();
  await expect(past).toContainText("owner@example.org");
  await expect(past).not.toContainText(approved);
  await expect(past.getByRole("button")).toHaveCount(0);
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
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  const copyMessage = page.getByRole("button", { name: "Copy Message" });
  await copyMessage.click();
  await expect(
    page.getByRole("button", { name: "Message Copied" }),
  ).toBeVisible();
  const message = await page.evaluate(() => navigator.clipboard.readText());
  expect(message).toContain("Sample 40");
  expect(message).toContain(
    "https://dubthings.fyi/revoke-projects?projectId=sample-40",
  );
  expect(message).toContain(first);
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(first);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  await expect(name).toHaveValue("Sample 40");
  await expect(code).toHaveCount(0);
  await expect(copyMessage).toHaveCount(0);
  await expect(page.getByText("A code is active.")).toBeVisible();
  await generate.click();
  await expect(code).toHaveText(/^[0-9a-f]{8}$/);
  const current = await code.innerText();
  await page.goto("/projects/sample-40");
  await page.getByRole("link", { name: "Request Removal" }).click();
  await page.getByRole("link", { name: "Enter A Revoke Code" }).click();
  const takeDown = page.getByRole("button", { name: "Take Down Project" });
  await page.getByLabel("Revoke Code").fill(first);
  await takeDown.click();
  await expect(page.getByText(/Couldn’t take down/)).toBeVisible();
  await page.getByLabel("Revoke Code").fill(current);
  await takeDown.click();
  await expect(page).toHaveURL(/\/projects$/, { timeout: 30000 });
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
