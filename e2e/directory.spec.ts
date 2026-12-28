import { test, expect } from "@playwright/test";

test("external links open in a new tab and keep the project page open", async ({
  page,
  context,
}) => {
  await context.route("https://example.org/1", (route) =>
    route.fulfill({ body: "Sample project" }),
  );
  await page.goto("/");
  await page.getByRole("link", { name: "Sample 01", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/sample-1$/);

  const popup = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Visit Project" }).click();
  await expect(await popup).toHaveURL("https://example.org/1");
  await expect(page).toHaveURL(/\/projects\/sample-1$/);
});

test("search, inspect credits, navigate back and clear", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("textbox", { name: "Search Projects" });
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await search.fill("Example Builder");
  await expect(page.locator("article")).toHaveCount(3);
  await page.getByRole("link", { name: "Sample 01", exact: true }).click();
  await page.getByRole("link", { name: "Example Builder" }).click();
  await expect(page.locator("article")).toHaveCount(3);
  await page.goBack();
  await page.goBack();
  await expect(search).toHaveValue("Example Builder");
  await search.fill("zzzzzzzzzzzzzzz");
  await page.getByText("Clear Filters").click();
  await expect(page.locator("article")).toHaveCount(18);
  await expect(
    page.getByRole("link", { name: "Submit Project" }),
  ).toHaveAttribute("href", /issues\/new\?template=project.yml$/);
});

for (const view of ["grid", "list", "mobile grid"]) {
  test(`scrolling through the ${view} appends projects until the last batch`, async ({
    page,
  }) => {
    if (view === "mobile grid") {
      await page.setViewportSize({ width: 360, height: 760 });
    }
    await page.goto(view === "list" ? "/?view=list" : "/");
    const cards = page.getByRole("article");
    await expect(cards).toHaveCount(18);
    await cards.last().scrollIntoViewIfNeeded();
    await expect(cards).toHaveCount(36);
    await expect(page.getByRole("status")).toHaveText(
      "Showing 36 of 40 projects",
    );
    await expect(page).toHaveURL(/page=2/);
    await cards.last().scrollIntoViewIfNeeded();
    await expect(cards).toHaveCount(40);
    await expect(cards.last()).toContainText("Sample 40");
    await expect(page.getByText("Show More Projects")).toHaveCount(0);

    await page.getByRole("link", { name: "Sample 40", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Sample 40",
    );
    await page.goBack();
    await expect(cards).toHaveCount(40);
    await expect(cards.last()).toBeInViewport();
  });
}

test("switching views keeps loaded projects and filtering resets the batch", async ({
  page,
}) => {
  await page.goto("/?page=2");
  const cards = page.getByRole("article");
  await page.getByLabel("List View").click();
  await expect(page.getByLabel("List View")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(cards).toHaveCount(36);
  await page.getByRole("button", { name: /Courses & Registration/ }).click();
  await expect(cards).toHaveCount(18);
  await cards.last().scrollIntoViewIfNeeded();
  await expect(cards).toHaveCount(32);
  await expect(cards.first()).toContainText("Sample 09");
});

test("more projects can be shown manually without IntersectionObserver", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "IntersectionObserver");
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Show More Projects" }).click();
  await expect(page.getByRole("article")).toHaveCount(36);
});

test("filter, sort and switch layouts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Housing/ }).click();
  await expect(page.locator("article")).toHaveCount(8);
  await page.getByRole("combobox", { name: "Campus" }).click();
  await page.getByRole("option", { name: "Seattle" }).click();
  await page.getByRole("combobox", { name: "Sort By" }).click();
  await page.getByRole("option", { name: "Name A–Z" }).click();
  await expect(page.locator("h3").first()).toContainText("Sample 01");
  await page.getByLabel("List View").click();
  await page.reload();
  await expect(page.getByLabel("List View")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("h3").first()).toContainText("Sample 01");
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
  await expect(page.locator("h3").first()).toHaveText("Sample 09");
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
  await page.getByRole("link", { name: "Sample 09", exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Sample 09" }),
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
