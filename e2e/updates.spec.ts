import { expect, test } from "@playwright/test";

test("updates link to commits and profiles, expand and filter on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/updates");
  const first = page.getByRole("article").first();
  await expect(
    first.getByRole("link", { name: "Add course search" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/example/api/commit/" + "1".repeat(40),
  );
  await first.getByRole("button", { name: "2 Commits In 30 Days" }).click();
  await expect(first.getByText("Fix course links")).toBeVisible();
  const stats = page.getByRole("complementary");
  await expect(stats).toContainText("2 commits across 1 project");
  await expect(stats.getByRole("link", { name: /example/ })).toHaveAttribute(
    "href",
    "https://github.com/example",
  );
  await expect(stats.getByRole("link", { name: /Sample 03/ })).toHaveAttribute(
    "href",
    "/projects/sample-3",
  );
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth),
  ).resolves.toBe(320);
  const search = page.getByRole("textbox", { name: "Search Updates" });
  await search.fill("example/sample");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(first).toContainText("Sample 01");
  await search.fill("no match");
  await expect(page.getByRole("status")).toContainText("No matching");
  await search.press("Escape");
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByRole("link", { name: "Activity And Rankings" }).click();
  await expect(stats).toBeInViewport();
  await stats.getByRole("button", { name: "Past 90 Days" }).click();
  await expect(
    stats.getByRole("button", { name: "Past 90 Days" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    stats.getByRole("img", { name: "Daily Commits Over The Past Year" }),
  ).toBeVisible();
  await stats.getByRole("button", { name: "Star Growth Over 30 Days" }).click();
  await expect(stats).toContainText("30-day comparison");
  await expect(stats).toContainText("1 contributor");
});
