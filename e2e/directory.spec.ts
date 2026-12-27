import { test, expect } from "@playwright/test";
test("search, inspect credits, navigate back and clear", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("textbox");
  await search.fill("Connor Zacharias");
  await expect(page.locator("article")).toHaveCount(3);
  await page.getByRole("link", { name: "DubCheck", exact: true }).click();
  await page.getByRole("link", { name: "Connor Zacharias" }).click();
  await expect(page.locator("article")).toHaveCount(3);
  await page.goBack();
  await page.goBack();
  await expect(search).toHaveValue("Connor Zacharias");
  await search.fill("zzzzzzzzzzzzzzz");
  await page.getByText("Clear filters").click();
  await expect(page.locator("article")).toHaveCount(18);
  await page.getByText("Show more projects").click();
  await expect(page.locator("article")).toHaveCount(36);
  await expect(
    page.getByRole("link", { name: "Submit project" }),
  ).toHaveAttribute("href", /issues\/new\?template=project.yml$/);
});
test("filter, sort and switch layouts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Housing/ }).click();
  await expect(page.locator("article")).toHaveCount(8);
  await page.getByRole("combobox", { name: "Campus" }).click();
  await page.getByRole("option", { name: "Seattle" }).click();
  await page.getByRole("combobox", { name: "Sort by" }).click();
  await page.getByRole("option", { name: "Name A–Z" }).click();
  await expect(page.locator("h3").first()).toContainText("AptSift");
  await page.getByLabel("List view").click();
  await page.reload();
  await expect(page.getByLabel("List view")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("h3").first()).toContainText("AptSift");
});
test("mobile category and format filters fit the viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/");
  await page.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Courses & registration" }).click();
  await page.getByRole("combobox", { name: "Format" }).click();
  await page.getByRole("option", { name: "Chrome", exact: true }).click();
  await expect(page.locator("h3").first()).toHaveText("NoBadProfessors");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
