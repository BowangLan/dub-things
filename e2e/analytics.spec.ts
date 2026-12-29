import { expect, test, type Page } from "@playwright/test";

async function captureEvents(page: Page) {
  const events: unknown[] = [];
  await page.exposeFunction("captureEvent", (...args: unknown[]) => {
    events.push(args);
  });
  await page.route("**/script.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "window.umami = { track: window.captureEvent }",
    }),
  );
  return events;
}

test("home and live directory searches count once without sending search text", async ({
  page,
}) => {
  const events = await captureEvents(page);
  await page.goto("/");
  await expect(page.locator("script[data-website-id]")).toHaveAttribute(
    "data-exclude-search",
    "true",
  );
  const search = page.getByRole("textbox", { name: "Search Projects" });
  await search.fill("Sample 08");
  await search.press("Enter");
  await expect(page.getByRole("article")).toHaveCount(1);
  await search.fill("Example");
  await search.pressSequentially(" Builder");
  await expect
    .poll(() => events)
    .toEqual([
      ["project_search", { source: "home" }],
      ["project_search", { source: "directory" }],
    ]);
  await page.getByLabel("Clear Search").click();
  await expect
    .poll(() => events)
    .toEqual([
      ["project_search", { source: "home" }],
      ["project_search", { source: "directory" }],
      ["directory_reset", { scope: "search" }],
    ]);
});

test("project clicks retain their source across home and directory navigation", async ({
  page,
}) => {
  const events = await captureEvents(page);
  await page.goto("/");
  await page
    .getByRole("region", { name: "Featured Projects" })
    .getByRole("link", { name: "Sample 01", exact: true })
    .click();
  await expect(page).toHaveURL("/projects/sample-1");
  await page.goBack();
  await page.getByRole("link", { name: "40 Projects" }).click();
  await page.getByLabel("Grid View").click();
  await page.getByLabel("List View").click();
  await page.getByRole("button", { name: /Housing/ }).click();
  await page.getByRole("combobox", { name: "Sort By" }).click();
  await page.getByRole("option", { name: "Name A–Z" }).click();
  await page.getByRole("link", { name: "Sample 01", exact: true }).click();
  await expect(page).toHaveURL("/projects/sample-1");
  await expect
    .poll(() => events)
    .toEqual([
      ["project_open", { project: "sample-1", source: "featured" }],
      ["home_total", { destination: "/projects" }],
      ["directory_view", { view: "list" }],
      ["directory_filter", { filter: "category", value: "Housing" }],
      ["directory_sort", { sort: "Name A–Z" }],
      ["project_open", { project: "sample-1", source: "list" }],
    ]);
});

test("directory likes are recorded when saved", async ({ page }) => {
  const events = await captureEvents(page);
  await page.goto("/projects");
  const like = page.getByRole("button", { name: /^Like Sample 02,/ });
  await like.click();
  await expect(like).toBeEnabled();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await like.click();
  await expect
    .poll(() => events)
    .toEqual([
      ["project_like", { project: "sample-2", source: "grid" }],
      ["project_unlike", { project: "sample-2", source: "grid" }],
    ]);
});
