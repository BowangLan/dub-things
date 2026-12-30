import { test, expect } from "@playwright/test";

test("the overview links to the public directory and community", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("banner").getByRole("navigation");
  await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const main = page.getByRole("main");
  for (const [name, href] of [
    ["40 Projects", "/projects"],
    ["80 Builders", "/builders"],
    ["2 Clubs", "/clubs"],
    ["2 Events", "/events"],
  ]) {
    await expect(main.getByRole("link", { name, exact: true })).toHaveAttribute(
      "href",
      href,
    );
  }
  const featured = page.getByRole("region", { name: "Featured Projects" });
  await expect(featured.locator("h3")).toHaveText(["Sample 02", "Sample 01"]);
  await expect(
    featured.getByRole("link", { name: "Visit Sample 01" }),
  ).toHaveAttribute("href", "https://example.org/1");
  await featured.getByRole("link", { name: "Sample 01", exact: true }).click();
  await expect(nav.getByRole("link", { name: "Projects" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page).toHaveURL("/");
  await nav.getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL("/projects");
  await expect(page.getByRole("article").first()).toBeVisible();
  await page.getByRole("link", { name: "Dub Things Home" }).click();
  await expect(page).toHaveURL("/");
  await page.getByRole("link", { name: /Courses & Registration 32/ }).click();
  await expect(
    page.getByRole("button", { name: /Courses & Registration/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("article").first()).toContainText("Sample 09");
});

test("commit activity uses the latest dated repo per project independently of listing dates and stars", async ({
  page,
}) => {
  await page.goto("/");
  const recent = page.getByRole("region", { name: "Recent Projects" });
  const updated = page.getByRole("region", { name: "Latest Updates" });
  const starred = page.getByRole("region", { name: "Most Starred On GitHub" });
  await expect(recent.locator("h3").first()).toHaveText("Sample 04");
  await expect(starred.locator("h3")).toHaveText(["Sample 01", "Sample 03"]);
  await expect(updated.locator("h3")).toHaveText(["Sample 03", "Sample 01"]);
  const timestamp = await updated
    .locator("time")
    .first()
    .getAttribute("datetime");
  await expect(recent.locator("time").first()).toHaveAttribute(
    "datetime",
    "2026-04-01",
  );
  for (const section of [recent, updated]) {
    for (const time of await section.locator("time").all()) {
      await expect(time).toHaveText(
        /ago$|^(today|yesterday|last |this |just now|in |next |tomorrow)/,
      );
    }
  }
  const repo = updated.getByRole("link", { name: /example\/api/ });
  const url = "https://github.com/example/api";
  await expect(repo).toHaveAttribute("href", url);
  await expect(repo).toHaveAttribute("target", "_blank");
  await page
    .context()
    .route(url, (route) => route.fulfill({ body: "Repository" }));
  const popup = page.waitForEvent("popup");
  await repo.click();
  const github = await popup;
  await expect(github).toHaveURL(url);
  await github.close();
  await expect(page).toHaveURL("/");
  await expect(
    updated.getByRole("link", { name: "Sample 03" }),
  ).toHaveAttribute("href", "/projects/sample-3");
  await updated.getByRole("link", { name: "Latest Updates" }).click();
  await expect(page).toHaveURL("/updates");
  await expect(page.getByRole("article").first()).toContainText("Sample 03");
  await expect(
    page.getByRole("article").first().getByRole("link", { name: "sample-dev" }),
  ).toHaveAttribute("href", "/builders?person=example");
  await expect(page.locator("article time").first()).toHaveAttribute(
    "datetime",
    timestamp!,
  );
});

test("home search aligns with the headline and Escape preserves the query", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
  const form = page.getByRole("search");
  const box = await form.boundingBox();
  expect(box!.y + box!.height / 2).toBeCloseTo(
    heading!.y + heading!.height / 2,
    0,
  );

  const search = form.getByRole("textbox");
  await search.fill("Sample");
  await search.press("Escape");
  await expect(search).not.toBeFocused();
  await expect(search).toHaveValue("Sample");
  await expect(search).toHaveAttribute("aria-keyshortcuts", "/");
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  expect(await form.boundingBox()).toEqual(box);
});

test("search goes to Projects and clearing the last query stays there", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("textbox", { name: "Search Projects" });
  await expect(search).toHaveAttribute("aria-keyshortcuts", "/");
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await search.fill("Sample 08");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/projects\?q=Sample(\+|%20)08$/);
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear Search" }).click();
  await expect(page).toHaveURL("/projects");
  await expect(page.getByRole("article")).toHaveCount(18);
});

test("bookmarked directory URLs retain their filters", async ({ page }) => {
  await page.goto("/?campus=Bothell&view=list");
  await expect(page).toHaveURL("/projects?campus=Bothell&view=list");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByLabel("List View")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("mobile overview keeps search and navigation reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 660 });
  await page.goto("/");
  await expect(
    page.getByRole("textbox", { name: "Search Projects" }),
  ).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Projects" })
    .click();
  await expect(page).toHaveURL("/projects");
  await expect(page.getByRole("article").first()).toBeVisible();
  await page.getByRole("link", { name: "Dub Things Home" }).click();
  await expect(page).toHaveURL("/");
});
