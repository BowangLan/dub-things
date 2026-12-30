import { test, expect } from "@playwright/test";

test("builder search keeps matching links connected to their projects", async ({
  page,
}) => {
  await page.goto("/builders");
  const search = page.getByRole("textbox", { name: "Search Builders" });
  const example = page.getByRole("link", { name: "Example Builder" });
  const another = page.getByRole("link", { name: "Another Builder" });

  await search.fill(" EXAMPLE ");
  await expect(example).toBeVisible();
  await expect(another).toHaveCount(0);
  await search.fill("@SAMPLE-DEV");
  await expect(example).toBeVisible();
  await expect(another).toHaveCount(0);
  await expect(
    page
      .getByRole("group", { name: "Profiles For Example Builder" })
      .getByRole("link", { name: "GitHub" }),
  ).toHaveAttribute("href", "https://github.com/sample-dev");
  await search.clear();
  await expect(another).toBeVisible();
  await example.click();
  await expect(page).toHaveURL(/\/builders\?person=example$/);
  await expect(page.getByRole("article")).toHaveCount(3);
});

test("builder profiles connect projects, contributors and deduplicated links on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/builders?person=example");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Example Builder",
  );
  await expect(
    page.getByRole("heading", { name: "Commits Across Dub Things" }),
  ).toBeVisible();
  await expect(page.getByText("2 commits in 365 days")).toBeVisible();
  await expect(
    page.locator('img[src="/api/github-avatar/1"]').first(),
  ).toBeVisible();
  await expect(page.getByText("3 Projects", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Example Builder" })).toHaveCount(
    0,
  );
  const profiles = page.getByRole("group", {
    name: "Profiles For Example Builder",
  });
  await expect(profiles.getByRole("link", { name: "Website" })).toHaveAttribute(
    "href",
    "https://example.org/profile",
  );
  await expect(profiles.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/sample-dev",
  );
  await expect(
    profiles.getByRole("link", { name: "LinkedIn" }),
  ).toHaveAttribute("href", "https://www.linkedin.com/in/sample-dev/");
  await expect(
    page.locator('a[href="https://example.org/team-profile"]'),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "example.org/source" }),
  ).toHaveCount(0);
  const first = page.getByRole("article").filter({ hasText: "Sample 01" });
  await expect(
    first.getByRole("link", { name: "Visit Project" }),
  ).toHaveAttribute("href", "https://example.org/1");
  await expect(first.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/example/sample",
  );
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.getByRole("link", { name: "Another Builder" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Another Builder",
  );
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("group", { name: /Profiles For/ })).toHaveCount(
    0,
  );
  await page.getByRole("link", { name: "Sample 01" }).click();
  await expect(page).toHaveURL(/\/projects\/sample-1$/);
  await expect(profiles.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/sample-dev",
  );
  await expect(
    page.getByRole("group", { name: "Profiles For Another Builder" }),
  ).toHaveCount(0);
});

test("projects show unassigned team links separately and avoid duplicate profile links", async ({
  page,
}) => {
  await page.goto("/projects/sample-2");
  await expect(
    page.locator('a[href="https://example.org/profile"]'),
  ).toHaveCount(1);
  await page.goto("/projects/sample-3");
  await expect(
    page.getByRole("link", { name: "example.org/team-profile" }),
  ).toBeVisible();
});

test("club and event links lead back to public builders and projects", async ({
  page,
}) => {
  await page.goto("/clubs");
  await expect(
    page.getByRole("link", { name: "Coding Club", exact: true }),
  ).toHaveAttribute("href", "https://example.org/club");
  const huskyLinks = page.getByRole("link", { name: /On Husky Search/ });
  await expect(huskyLinks).toHaveCount(1);
  await expect(huskyLinks).toHaveAttribute(
    "href",
    "https://huskysearch.fyi/clubs/code",
  );
  await page
    .locator("#code")
    .getByRole("link", { name: "Example Builder" })
    .click();
  await expect(
    page.getByRole("link", { name: "Source For Coding Club" }),
  ).toHaveAttribute("href", "https://example.org/roster");
  await page.getByRole("link", { name: "Campus Expo", exact: true }).click();
  await expect(page).toHaveURL(/\/events#expo$/);
  await expect(page.locator("#expo")).not.toContainText("Another Builder");
  await page.locator("#expo").getByRole("link", { name: "Sample 01" }).click();
  await expect(
    page.getByRole("link", { name: "Demo Day", exact: true }),
  ).toHaveAttribute("href", "/events#demo");
  await expect(
    page.getByRole("link", { name: "Source For Campus Expo" }),
  ).toHaveAttribute("href", "https://example.org/submission");
});
