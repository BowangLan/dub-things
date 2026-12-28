import { test, expect } from "@playwright/test";
test("search, inspect credits, navigate back and clear", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("textbox", { name: "Search Projects" });
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await search.fill("Connor Zacharias");
  await expect(page.locator("article")).toHaveCount(3);
  await page.getByRole("link", { name: "DubCheck", exact: true }).click();
  await page.getByRole("link", { name: "Connor Zacharias" }).click();
  await expect(page.locator("article")).toHaveCount(3);
  await page.goBack();
  await page.goBack();
  await expect(search).toHaveValue("Connor Zacharias");
  await search.fill("zzzzzzzzzzzzzzz");
  await page.getByText("Clear Filters").click();
  await expect(page.locator("article")).toHaveCount(18);
  await page.getByText("Show More Projects").click();
  await expect(page.locator("article")).toHaveCount(36);
  await expect(
    page.getByRole("link", { name: "Submit Project" }),
  ).toHaveAttribute("href", /issues\/new\?template=project.yml$/);
});
test("filter, sort and switch layouts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Housing/ }).click();
  await expect(page.locator("article")).toHaveCount(8);
  await page.getByRole("combobox", { name: "Campus" }).click();
  await page.getByRole("option", { name: "Seattle" }).click();
  await page.getByRole("combobox", { name: "Sort By" }).click();
  await page.getByRole("option", { name: "Name A–Z" }).click();
  await expect(page.locator("h3").first()).toContainText("AptSift");
  await page.getByLabel("List View").click();
  await page.reload();
  await expect(page.getByLabel("List View")).toHaveAttribute(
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
  await expect(page.getByRole("article").first()).toBeInViewport({ ratio: 1 });
  await page.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Courses & Registration" }).click();
  await page.getByRole("combobox", { name: "Format" }).click();
  await expect(
    page.getByRole("option", { name: "iOS", exact: true }),
  ).toBeVisible();
  await page.getByRole("option", { name: "Chrome", exact: true }).click();
  await expect(page.locator("h3").first()).toHaveText("NoBadProfessors");
  const tag = "Courses & Registration";
  await expect(
    page.locator("article").first().getByText(tag, { exact: true }),
  ).toBeVisible();
  expect(new URL(page.url()).searchParams.get("category")).toBe(
    "Courses & registration",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page
    .getByRole("link", { name: "NoBadProfessors", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "NoBadProfessors" }),
  ).toBeVisible();
  await expect(page.getByText(tag, { exact: true })).toBeVisible();
});

test("starts dark and remembers a visitor's theme across page loads", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveCSS("color-scheme", "dark");
  await page.getByRole("button", { name: "Switch To Light Mode" }).click();
  await expect(root).toHaveCSS("color-scheme", "light");
  await page.goto("/builders");
  await expect(root).toHaveCSS("color-scheme", "light");
  await page.getByRole("button", { name: "Switch To Dark Mode" }).click();
  await expect(root).toHaveCSS("color-scheme", "dark");
});

test("keyboard filters open immediately and restore focus under reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const campus = page.getByRole("combobox", { name: "Campus" });
  const menu = page.getByRole("listbox");
  await campus.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(campus).toBeFocused();

  await campus.press("Enter");
  await expect(menu).toHaveCSS("animation-name", "none");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(campus).toBeFocused();
  await page.getByLabel("List View").click();
  await expect(page.getByLabel("List View")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Grid View").press("Space");
  await expect(page.getByLabel("Grid View")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
