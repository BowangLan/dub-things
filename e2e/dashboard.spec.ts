import { expect, test } from "@playwright/test";

test("only unclaimed listings offer a claim, which requires sign-in", async ({
  page,
}) => {
  await page.goto("/projects/sample-2");
  await expect(page.getByRole("link", { name: "Claim Project" })).toHaveCount(
    0,
  );
  await page.goto("/projects/sample-1");
  await page.getByRole("link", { name: "Claim Project" }).click();
  await expect(page).toHaveURL(/\/dashboard\?claim=sample-1$/);
  await expect(page.getByText(/Sign in with a verified email/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit Claim" })).toHaveCount(
    0,
  );
});

test("guests cannot open management pages or read private data", async ({
  request,
}) => {
  for (const path of [
    "/dashboard",
    "/dashboard?team=sample-team",
    "/dashboard?edit=sample-2",
    "/dashboard?placement=sample-2",
    "/admin?tab=claims",
  ]) {
    const response = await request.get(path);
    expect(response.headers()["x-frame-options"]).toBe("DENY");
    expect(response.headers()["cache-control"]).toContain("no-store");
    const html = await response.text();
    expect(html).not.toContain("Sample Team");
    expect(html).not.toContain("Sample 02");
  }
});

test("a verified user can claim, review and edit a listing with the test admin account", async ({
  page,
}) => {
  const email = process.env.CLERK_ADMIN_TEST_EMAIL;
  test.skip(!email, "Requires the development Clerk test admin");
  test.setTimeout(150000);
  const check = expect.configure({ timeout: 25000 });
  expect(email).toMatch(/\+clerk_test@/);
  await page.goto("/dashboard?claim=sample-9");
  await page.getByRole("button", { name: "Sign In To Continue" }).click();
  await page.getByLabel("Email address").fill(email!);
  await page.getByRole("button", { name: /^Continue$/i }).click();
  await page
    .locator('input[autocomplete="one-time-code"]')
    .first()
    .pressSequentially("424242");
  await expect(
    page.getByRole("button", { name: "Open Account Menu" }),
  ).toBeVisible({
    timeout: 20000,
  });
  await page.getByLabel("Team Name").fill("Sample Owners");
  await page.getByRole("button", { name: "Create Team" }).click();
  await page.getByLabel("Proof Of Ownership").fill("Example evidence");
  await page.getByRole("button", { name: "Submit Claim" }).click();
  await check(page.getByText(/Pending Review/)).toBeVisible();
  await page.goto("/admin?tab=claims");
  await page.getByRole("button", { name: "Approve Claim" }).click();
  await check(page.getByText("No claims to review.")).toBeVisible();
  await page.getByRole("button", { name: "Open Account Menu" }).click();
  await page.getByRole("menuitem", { name: "My Dashboard" }).click();
  await page.getByRole("link", { name: /Sample Owners/ }).click();
  await page.getByLabel("Email Address").fill("teammate@example.org");
  await page.getByRole("button", { name: "Invite Member" }).click();
  await check(page.getByText("teammate@example.org")).toBeVisible();
  await page.getByRole("button", { name: "Cancel Invitation" }).click();
  await check(page.getByText("teammate@example.org")).toHaveCount(0);
  await page.getByRole("link", { name: "My Dashboard" }).click();
  await page.getByRole("link", { name: "Edit Project" }).click();
  await page.getByLabel("Description").fill("Updated by the team");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await check(
    page.getByRole("heading", { name: "My Dashboard" }),
  ).toBeVisible();
  await page.getByText("Apply For Homepage Placement").click();
  await page
    .getByLabel("Note To Reviewers (Optional)")
    .fill("New semester update");
  await page.getByRole("button", { name: "Submit Application" }).click();
  await check(
    page.getByText(/Homepage Placement · Pending Review/),
  ).toBeVisible();
  await page.goto("/admin?tab=featured");
  await page.getByRole("button", { name: "Requests (1)" }).click();
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await check(dialog.getByText(/New semester update/)).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await dialog.getByRole("button", { name: "Accept And Schedule" }).click();
  await check(page.getByText("Schedule saved.")).toBeVisible();
  await page.getByRole("button", { name: "Auto-Fill" }).click();
  await check(dialog.getByText("Preview")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.goto("/dashboard");
  await check(page.getByText(/Homepage Placement · Approved/)).toBeVisible();
  await page.getByRole("link", { name: "Sample 09" }).click();
  await check(page.getByText("Updated by the team")).toBeVisible();
});

test("a direct submission link requires sign-in", async ({ page }) => {
  await page.goto("/dashboard?submit=1");
  await expect(
    page.getByRole("heading", { name: "Submit Project" }),
  ).toBeVisible();
  await expect(page.getByText(/Sign in with a verified email/)).toBeVisible();
  await expect(page.getByLabel("Project Name")).toHaveCount(0);
});

test("mobile submission signs in, returns to the form and publishes only after approval", async ({
  page,
}) => {
  const email = process.env.CLERK_ADMIN_TEST_EMAIL;
  test.skip(!email, "Requires the development Clerk test admin");
  expect(email).toMatch(/\+clerk_test@/);
  test.setTimeout(150000);
  const check = expect.configure({ timeout: 25000 });
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("/projects/sample-1");
  await page.getByRole("button", { name: "Open Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await check(menu.getByRole("button", { name: "Sign In" })).toBeEnabled();
  await menu.getByRole("link", { name: "Submit Project" }).click();
  await page.getByLabel("Email address").fill(email!);
  await page.getByRole("button", { name: /^Continue$/i }).click();
  await page
    .locator('input[autocomplete="one-time-code"]')
    .first()
    .pressSequentially("424242");
  await check(page).toHaveURL(/\/dashboard\?submit=1$/);
  const createTeam = page.getByRole("link", { name: "Create Team" });
  const team = page.getByRole("combobox", { name: "Team" });
  await check(createTeam.or(team)).toBeVisible();
  // The claim test may already have created a team for this account.
  if (await createTeam.isVisible()) {
    await expect(page.getByLabel("Project Name")).toHaveCount(0);
    await createTeam.click();
    await page.getByLabel("Team Name").fill("Sample Owners");
    await page.getByRole("button", { name: "Create Team" }).click();
    await check(page).toHaveURL(/dashboard\?submit=1&saved=1$/);
  }
  await check(team).toHaveJSProperty("required", true);
  await check(team.locator("option:checked")).toHaveText("Sample Owners");
  await page.getByLabel("Project Name").fill("Sample Submission");
  await page.getByLabel("Description").fill("Public description");
  await page.getByLabel("Category").selectOption("Housing");
  await page.getByRole("checkbox", { name: "Web", exact: true }).check();
  await page.getByLabel("Project URL").fill("https://example.org/demo");
  await page.getByLabel("UW Connection").fill("Private reviewer note");
  await page.getByRole("button", { name: "Submit Project" }).click();
  await check(page.getByText("Project submitted for review.")).toBeVisible();
  await check(page.getByText(/Sample Owners · Pending Review/)).toBeVisible();
  await page.setViewportSize({ width: 1200, height: 880 });
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Submit Project" })
    .click();
  await check(page.getByLabel("Project Name")).toBeVisible();
  await page.goto("/admin?tab=submissions");
  await check(page.getByText("Private reviewer note")).toBeVisible();
  await page.getByRole("button", { name: "Approve And Publish" }).click();
  await check(page.getByText("No submissions to review.")).toBeVisible();
  await page.goto("/projects/sample-submission");
  await check(page.getByText("Public description")).toBeVisible();
  await expect(page.getByText("Private reviewer note")).toHaveCount(0);
});
