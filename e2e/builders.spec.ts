import { test, expect, type Request } from "@playwright/test";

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
  await expect(page).toHaveURL(/\/builders\/example$/);
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByText("Longest Streak")).toBeInViewport();
});

test("old profile links redirect to the canonical builder route", async ({
  page,
}) => {
  await page.goto("/builders?person=example");
  await expect(page).toHaveURL("/builders/example");
  await expect(page).toHaveTitle("Example Builder · Dub Things");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://dubthings.fyi/builders/example",
  );
  const missing = await page.request.get("/builders/missing");
  expect(missing.status()).toBe(404);
});

test("builder profiles connect projects, contributors and deduplicated links on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/builders/example");
  await expect(
    page.getByRole("link", { name: "All Builders" }),
  ).toHaveAttribute("href", "/builders");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Example Builder",
  );
  await expect(
    page.getByRole("heading", { name: "Commits Across Dub Things" }),
  ).toBeVisible();
  await expect(page.getByText("2 commits in 365 days")).toBeVisible();
  await expect(
    page.locator('img[src^="/api/github-avatar/1"]').first(),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Daily Commits Over The Past Year" }),
  ).toBeInViewport();
  await expect(page.getByText("Longest Streak")).toBeInViewport();
  await expect(page.getByRole("heading", { name: "Projects 3" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Example Builder" })).toHaveCount(
    0,
  );
  const profiles = page.getByRole("group", {
    name: "Profiles For Example Builder",
  });
  await expect(
    profiles.getByRole("link", { name: "Website example.org/profile" }),
  ).toHaveAttribute("href", "https://example.org/profile");
  await expect(
    profiles.getByRole("link", { name: "GitHub @sample-dev" }),
  ).toHaveAttribute("href", "https://github.com/sample-dev");
  await expect(
    profiles.getByRole("link", { name: "LinkedIn @sample-dev" }),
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
  await expect(
    page.getByRole("heading", { name: "Projects 1" }),
  ).toBeInViewport();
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

test("scroll loads one more page and Back restores the builder you opened", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/builders");
  const cards = page.locator('main li a[href^="/builders/"]');
  await expect(cards).toHaveCount(36);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(360);
  await page
    .getByRole("button", { name: "Show More Builders" })
    .scrollIntoViewIfNeeded();
  await expect(cards).toHaveCount(72);
  const target = page.getByRole("link", { name: "Zeta Student 55" });
  await target.evaluate((link) => link.scrollIntoView({ block: "center" }));
  await target.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Zeta Student 55",
  );
  const last = page.getByRole("link", { name: "Zeta Student 78" });
  await expect(last).toBeHidden();
  await page.getByText("Show 72 More").click();
  await expect(last).toBeVisible();
  await page.getByText("Show Fewer").click();
  await expect(last).toBeHidden();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(cards).toHaveCount(72);
  await expect(target).toBeInViewport();
  await page
    .getByRole("button", { name: "Show More Builders" })
    .scrollIntoViewIfNeeded();
  await expect(cards).toHaveCount(80);
  await expect(
    page.getByRole("button", { name: "Show More Builders" }),
  ).toHaveCount(0);
});

test("page links, full-directory search, and empty results work together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 700 });
  await page.goto("/builders");
  const search = page.getByRole("textbox", { name: "Search Builders" });
  const cards = page.locator('main li a[href^="/builders/"]');
  await search.fill("@late-handle");
  await expect(cards).toHaveText(["Zeta Student 78"]);
  await expect(search).toBeFocused();
  await search.fill("Zeta");
  await page.getByRole("link", { name: "Page 3" }).click();
  await expect(page).toHaveURL("/builders?q=Zeta&page=3");
  await expect(cards).toHaveCount(6);
  await expect(cards.first()).toHaveText("Zeta Student 73");
  await page.reload();
  await expect(cards).toHaveCount(6);
  await search.fill("no such builder");
  await expect(
    page.getByRole("heading", { name: "No Builders Found" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show All Builders" }).click();
  await expect(cards).toHaveCount(36);
  await expect(page).toHaveURL("/builders");
  await expect(search).toBeFocused();
});

test("manual pagination keeps the current rows after a failed request and retries", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "IntersectionObserver");
  });
  await page.goto("/builders?page=2");
  const cards = page.locator('main li a[href^="/builders/"]');
  await expect(cards).toHaveCount(36);
  await page.route(
    (url) => url.pathname.startsWith("/_serverFn/"),
    (route) => route.abort(),
    { times: 1 },
  );
  await page.getByRole("button", { name: "Show More Builders" }).click();
  await expect(page.getByText("Couldn’t load more builders.")).toBeVisible();
  await expect(cards).toHaveCount(36);
  await page.getByRole("button", { name: "Try Again" }).click();
  await expect(cards).toHaveCount(44);
  await expect(cards.last()).toHaveText("Zeta Student 78");
});

test("slow and failed searches keep the input usable and never replace a newer result", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/builders");
  const search = page.getByRole("textbox", { name: "Search Builders" });
  const server = (url: URL) => url.pathname.startsWith("/_serverFn/");
  await page.route(server, (route) => route.abort(), { times: 1 });
  await search.fill("another");
  await expect(page.getByText("Search failed.")).toBeVisible();
  await page.getByRole("button", { name: "Try Again" }).click();
  await expect(page).toHaveURL("/builders?q=another");

  const held = Promise.withResolvers<Request>();
  const release = Promise.withResolvers<void>();
  await page.route(
    server,
    async (route) => {
      held.resolve(route.request());
      await release.promise;
      await route.continue();
    },
    { times: 1 },
  );
  await search.fill("Zeta");
  try {
    await held.promise;
    await expect(search).toBeFocused();
    await search.fill("example");
    await expect(page).toHaveURL("/builders?q=example");
  } finally {
    release.resolve();
  }
  const delayed = await (await held.promise).response();
  expect(await delayed?.finished()).toBeNull();
  await expect(page).toHaveURL("/builders?q=example");
  await expect(search).toHaveValue("example");
  await expect(page.locator('main li a[href^="/builders/"]')).toHaveText([
    "Example Builder",
  ]);
});
