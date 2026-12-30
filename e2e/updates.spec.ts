import { expect, test } from "@playwright/test";

test("activity and rankings lead, followed by individual commits on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/updates");
  const stats = page.getByRole("region", {
    name: "Global Activity And Rankings",
  });
  const recent = page.getByRole("complementary", { name: "Recent Commits" });
  expect((await stats.boundingBox())!.y).toBeLessThan(
    (await recent.boundingBox())!.y,
  );
  await expect(stats.getByRole("link", { name: /sample-dev/ })).toHaveAttribute(
    "href",
    "/builders?person=example",
  );
  await stats.getByRole("button", { name: "Past 90 Days" }).click();
  await stats
    .getByRole("group", { name: "Activity Metric" })
    .getByRole("button", { name: /Contributors/ })
    .click();
  await expect(
    stats.getByRole("slider", { name: "Daily Contributors" }),
  ).toBeVisible();
  await stats
    .getByRole("group", { name: "Rank By" })
    .getByRole("button", { name: "Projects" })
    .click();
  await expect(stats.getByRole("link", { name: /Sample 03/ })).toHaveAttribute(
    "href",
    "/projects/sample-3",
  );
  await expect(
    stats.getByRole("img", { name: "Daily Commits Over The Past Year" }),
  ).toBeVisible();
  await stats.getByRole("button", { name: "Star Growth Over 30 Days" }).click();
  await expect(stats).toContainText("30-day comparison");
  await page.getByRole("link", { name: "Recent Commits" }).click();
  await expect(recent).toBeInViewport();
  const commits = recent.getByRole("article");
  await expect(commits).toHaveCount(2);
  await expect(commits.first().getByRole("link").first()).toHaveText(
    "sample-dev",
  );
  await expect(commits.first().getByRole("link").first()).toHaveAttribute(
    "href",
    "/builders?person=example",
  );
  await expect(
    commits.first().getByRole("link", { name: "Add course search" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/example/api/commit/" + "1".repeat(40),
  );
  const search = recent.getByRole("textbox", { name: "Search Commits" });
  await search.fill("fix course");
  await expect(commits).toHaveCount(1);
  await expect(commits.first()).toContainText("Fix course links");
  await search.fill("no match");
  await expect(recent.getByRole("status")).toContainText("No matching");
  await search.press("Escape");
  await expect(commits).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
