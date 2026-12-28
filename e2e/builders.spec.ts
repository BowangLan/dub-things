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
  await expect(page.getByText("3 Projects", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Example Builder" })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("link", { name: "example.org/profile" }),
  ).toHaveCount(1);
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
  await expect(
    page.getByRole("link", { name: "example.org/profile" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Sample 01" }).click();
  await expect(page).toHaveURL(/\/projects\/sample-1$/);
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
