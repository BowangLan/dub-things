import { test, expect } from "@playwright/test";

test("external links open in a new tab and keep the project page open", async ({
  page,
  context,
}) => {
  await context.route("https://example.org/1", (route) =>
    route.fulfill({ body: "Sample project" }),
  );
  await page.goto("/projects");
  const cardLink = page
    .getByRole("article")
    .first()
    .getByRole("link", { name: "example.org/1", exact: true });
  await expect(cardLink).toHaveAttribute("href", "https://example.org/1");
  const cardPopup = page.waitForEvent("popup");
  await cardLink.click();
  await expect(await cardPopup).toHaveURL("https://example.org/1");
  await expect(page).toHaveURL(/\/projects$/);

  await page.getByRole("link", { name: "Sample 01", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/sample-1$/);

  const popup = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Visit Project" }).click();
  await expect(await popup).toHaveURL("https://example.org/1");
  await expect(page).toHaveURL(/\/projects\/sample-1$/);
});

test("search, inspect credits, navigate back and clear", async ({ page }) => {
  await page.goto("/projects");
  const search = page.getByRole("textbox", { name: "Search Projects" });
  await expect(search).toHaveAttribute("aria-keyshortcuts", "/");
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await search.fill("Example Builder");
  await expect(page.locator("article")).toHaveCount(3);
  await page.getByRole("link", { name: "Sample 01", exact: true }).click();
  await page.getByRole("link", { name: "Example Builder" }).click();
  await expect(page.locator("article")).toHaveCount(3);
  const back = page.getByRole("button", { name: "Back", exact: true });
  await back.click();
  await expect(page).toHaveURL("/projects/sample-1");
  await back.click();
  await expect(search).toHaveValue("Example Builder");
  await search.fill("zzzzzzzzzzzzzzz");
  await page.getByText("Clear Filters").click();
  await expect(page.locator("article")).toHaveCount(18);
  await expect(
    page.getByRole("link", { name: "Submit Project" }),
  ).toHaveAttribute("href", "/dashboard?submit=1");
});

for (const view of ["grid", "list", "mobile grid"]) {
  test(`scrolling through the ${view} appends projects until the last batch`, async ({
    page,
  }) => {
    if (view === "mobile grid") {
      await page.setViewportSize({ width: 360, height: 760 });
    }
    await page.goto(view === "list" ? "/projects?view=list" : "/projects");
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

    // Finish scrolling before clicking so history captures the final position.
    await cards.last().scrollIntoViewIfNeeded();
    await expect(cards.last()).toBeInViewport();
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
  await page.goto("/projects?page=2");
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
  await page.goto("/projects");
  await page.getByRole("button", { name: "Show More Projects" }).click();
  await expect(page.getByRole("article")).toHaveCount(36);
});

test("grid columns and list descriptions adapt to the viewport", async ({
  page,
}) => {
  await page.goto("/projects");
  const cards = page.getByRole("article");
  await expect(cards.first()).toBeVisible();
  for (const [width, columns] of [
    [740, 1],
    [741, 2],
    [1130, 2],
    [1131, 3],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    const firstRow = await cards.evaluateAll((items) => {
      const top = items[0].getBoundingClientRect().top;
      return items.filter((item) => item.getBoundingClientRect().top === top)
        .length;
    });
    expect(firstRow).toBe(columns);
  }

  await page.getByLabel("List View").click();
  await expect(cards.first()).toHaveCSS("display", "grid");
  const description = cards.first().getByText("Example description");
  await expect(description).toBeVisible();
  await page.setViewportSize({ width: 740, height: 800 });
  await expect(description).toBeHidden();
});

test("filter, sort and switch layouts", async ({ page }) => {
  await page.goto("/projects");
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

test("mobile filters and sorting share a bottom drawer", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/projects");
  await expect(page.getByRole("article").first()).toBeInViewport({ ratio: 1 });
  const filters = page.getByRole("button", { name: /Filters And Sort/ });
  await filters.click();
  const drawer = page.getByRole("dialog", { name: "Filters And Sort" });
  await expect(drawer).toBeInViewport({ ratio: 1 });
  await expect(drawer).toHaveCSS("bottom", "0px");
  await page.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Courses & Registration" }).click();
  await page.getByRole("combobox", { name: "Platform" }).click();
  await expect(
    page.getByRole("option", { name: "Mobile", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("option", { name: "Browser Extension", exact: true })
    .click();
  await drawer.getByRole("button", { name: "Newest" }).click();
  await drawer.getByRole("button", { name: "Show 1 Project" }).click();
  await expect(drawer).toBeHidden();
  await expect(filters).toBeFocused();
  await expect(filters).toHaveAccessibleName(/3 Active/);
  await expect(page).toHaveURL(/sort=Newest/);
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

test("resetting the mobile drawer preserves search and layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto(
    "/projects?q=Sample&campus=Seattle&sort=Newest&view=list&page=2",
  );
  const filters = page.getByRole("button", { name: /Filters And Sort/ });
  await filters.click();
  await page.getByRole("combobox", { name: "Campus" }).click();
  await page.getByRole("option", { name: "Tacoma" }).click();
  await expect(
    page.getByRole("button", { name: "Show 0 Projects" }),
  ).toBeInViewport();
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("button", { name: "Show 40 Projects" }).click();
  await expect(page).toHaveURL("/projects?q=Sample&view=list");
  await expect(filters).toHaveAccessibleName("Filters And Sort");
  await expect(page.getByLabel("List View")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("mobile header keeps navigation visible and actions in the menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/projects");
  const header = page.getByRole("banner");
  const nav = header.getByRole("navigation");
  await expect(nav.getByRole("link")).toHaveText([
    "Projects",
    "Builders",
    "About",
  ]);
  await expect(nav.getByRole("link", { name: "Projects" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    header.getByRole("link", { name: "Submit Project" }),
  ).toBeHidden();
  await expect(header.getByRole("button", { name: "Sign In" })).toBeHidden();
  await header.getByRole("button", { name: "Open Menu" }).click();
  const drawer = page.getByRole("dialog", { name: "Menu" });
  await expect(
    drawer.getByRole("link", { name: "Submit Project" }),
  ).toHaveAttribute("href", "/dashboard?submit=1");
  await expect(drawer.getByRole("button", { name: "Sign In" })).toBeVisible();
  await drawer.getByRole("button", { name: "Switch To Light Mode" }).click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await drawer.getByRole("button", { name: "Close" }).click();
  await expect(drawer).toBeHidden();
  await nav.getByRole("link", { name: "Builders" }).click();
  await expect(page).toHaveURL("/builders");
  await expect(nav.getByRole("link", { name: "Builders" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await nav.getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL("/projects");
});

test("navbar and toolbar each stay on a single row at mobile widths", async ({
  page,
}) => {
  await page.goto("/projects");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 640, 768, 1023]) {
    await page.setViewportSize({ width, height: 760 });
    if (width <= 740) {
      const center = await page
        .getByRole("banner")
        .getByRole("navigation")
        .evaluate((nav) => {
          const { x, width } = nav.getBoundingClientRect();
          return x + width / 2;
        });
      expect(Math.round(center)).toBe(width / 2);
    }
    for (const bar of [page.getByRole("banner"), page.locator(".toolbar")]) {
      const centers = await bar
        .locator("a:visible, button:visible, input:visible")
        .evaluateAll((elements) =>
          elements.map((element) => {
            const { y, height } = element.getBoundingClientRect();
            return Math.round(y + height / 2);
          }),
        );
      expect(new Set(centers).size).toBe(1);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});

test("starts dark and remembers a visitor's theme across page loads", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/projects");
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
  await page.goto("/projects");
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

test("public navigation preserves the sky and accumulated petals", async ({
  page,
}) => {
  await page.goto("/");
  const backdrop = page.locator(".public-backdrop");
  await expect(backdrop.locator(".sky-orbit circle")).toBeVisible();
  await expect(backdrop.locator("canvas")).toHaveCount(2);
  await expect(backdrop.locator("canvas").first()).toBeVisible();
  const original = await backdrop.locator("svg, canvas").elementHandles();
  for (const [name, url] of [
    ["Projects", "/projects"],
    ["Sample 01", "/projects/sample-1"],
    ["Example Builder", "/builders?person=example"],
    ["Builders", "/builders"],
    ["About", "/about"],
    ["Home", "/"],
  ]) {
    await page
      .getByRole("link", { name, exact: name !== "Example Builder" })
      .click();
    await expect(page).toHaveURL(url);
    await expect(backdrop).toHaveCount(1);
    for (const layer of original) {
      expect(await layer.evaluate((el) => el.isConnected)).toBe(true);
    }
  }
});

test("petals resume after the hidden backdrop is resized in print preview", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto("/projects");
  const air = page.locator(".public-backdrop canvas").first();
  await expect(air).toHaveJSProperty("width", 900);
  await page.emulateMedia({ media: "print" });
  await expect(air).toBeHidden();
  await page.setViewportSize({ width: 850, height: 600 });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await page.emulateMedia({ media: "screen" });
  await expect(air).toHaveJSProperty("width", 850);
  await expect
    .poll(() =>
      air.evaluate((canvas: HTMLCanvasElement) =>
        canvas
          .getContext("2d")!
          .getImageData(0, 0, canvas.width, canvas.height)
          .data.some(Boolean),
      ),
    )
    .toBe(true);
});

for (const width of [390, 1440]) {
  test(`directory controls stay below the navbar at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 480 });
    await page.goto("/projects");
    await expect(page.getByRole("article").first()).toBeVisible();

    const header = page.getByRole("banner");
    const toolbar = page.locator(".toolbar");
    const search = page.getByRole("textbox", { name: "Search Projects" });
    if (width >= 1024) {
      await expect(toolbar.getByText("All Campuses")).toBeVisible();
      await expect(toolbar.getByText("All Platforms")).toBeVisible();
    }
    await page.evaluate(() => document.fonts.ready);
    const initial = await toolbar.boundingBox();
    const initialSearch = await search.boundingBox();
    const gap = initial!.y - (await header.boundingBox())!.height;
    expect(gap).toBe(24);

    for (const y of [1, 50, 125, 250, 500, 20, 0]) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      expect(await page.evaluate(() => window.scrollY)).toBe(y);
      for (const bar of [header, toolbar]) {
        await expect(bar).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
        await expect(bar).toHaveCSS("backdrop-filter", "none");
      }
      expect((await header.boundingBox())?.y).toBe(0);
      expect(await toolbar.boundingBox()).toEqual(initial);
      expect(await search.boundingBox()).toEqual(initialSearch);
      if (width >= 1024) {
        const sidebar = page.getByRole("complementary");
        expect((await sidebar.boundingBox())?.y).toBe(initial!.y);
        await expect(sidebar).toBeInViewport({ ratio: 1 });
      }
    }
  });

  test(`the backdrop stays in place while projects scroll at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/projects");
    const backdrop = page.locator(".public-backdrop");
    await expect(backdrop.locator("svg")).toBeVisible();
    await expect(backdrop.locator("canvas")).toHaveCount(2);
    const positions = () =>
      backdrop
        .locator("svg, canvas")
        .evaluateAll((layers) =>
          layers.map((layer) => layer.getBoundingClientRect().toJSON()),
        );
    const initial = await positions();
    const disc = backdrop.locator(".sky-orbit circle");
    const needle = backdrop.locator("#space-needle");
    const needleStart = await needle.evaluate(
      (el) => el.getBoundingClientRect().left,
    );
    const first = page.getByRole("article").first();
    await expect(first).toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(first).not.toBeInViewport();
    expect(await backdrop.boundingBox()).toEqual({
      x: 0,
      y: 0,
      width,
      height: 800,
    });
    expect(await positions()).toEqual(initial);
    await expect
      .poll(() =>
        disc.evaluate((el) => {
          const { top, right } = el.getBoundingClientRect();
          return Math.max(Math.abs(top), Math.abs(innerWidth - right));
        }),
      )
      .toBeLessThan(8);
    const needleBox = await needle.boundingBox();
    expect(needleBox!.x).toBeGreaterThanOrEqual(0);
    expect(needleBox!.x).toBeLessThan(Math.min(width * 0.05, needleStart));
  });
}

test("scroll moves the light and its reflection together unless motion is reduced", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects");
  const center = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
  const disc = () => center(".sky-orbit circle");
  const reflection = () => center("ellipse.sky-reflection");
  const clouds = () => center(".sky-clouds-near");
  const city = () => center("#space-needle");
  const initialCity = await city();
  const start = await disc();
  const initialClouds = await clouds();
  expect(start).toBeGreaterThan(page.viewportSize()!.width * 0.58);
  await page.evaluate(() => window.scrollTo(0, 100));
  await expect.poll(disc).toBeGreaterThan(start);
  expect((await disc()) - start).toBeLessThan(
    (page.viewportSize()!.width - start) * 0.2,
  );
  expect(await city()).toBeGreaterThan(initialCity * 0.8);
  expect(await reflection()).toBeCloseTo(await disc(), 1);
  expect(await clouds()).toBeLessThan(initialClouds);
  expect(await city()).toBeLessThan(initialCity);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(disc).toBeCloseTo(start, 1);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => window.scrollTo(0, 100));
  await expect(page.locator(".public-backdrop canvas").first()).toBeHidden();
  expect(await disc()).toBeCloseTo(start, 1);
  expect(await clouds()).toBeCloseTo(initialClouds, 1);
  expect(await city()).toBeCloseTo(initialCity, 1);
});

test.describe("Seattle sky", () => {
  test.use({ timezoneId: "Asia/Tokyo", reducedMotion: "reduce" });

  test("rises and sets on Seattle time independently of theme", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-06-21T11:15:00Z") });
    await page.goto("/projects");
    const sky = page.locator(".seattle-sky");
    const sunY = () =>
      sky
        .locator("g[transform] circle")
        .evaluate((sun) => sun.getBoundingClientRect().top);
    await expect(sky).toHaveAttribute("data-sky", "night");

    await page.clock.fastForward("00:45:00");
    await expect(sky).toHaveAttribute("data-sky", "sunrise");
    const morning = await sunY();
    await page.clock.fastForward("00:30:00");
    await expect.poll(sunY).toBeLessThan(morning);
    await page.clock.fastForward("00:45:00");
    await expect(sky).toHaveAttribute("data-sky", "day");

    await page.clock.fastForward("14:30:00");
    await expect(sky).toHaveAttribute("data-sky", "sunset");
    const darkSky = await sky.evaluate(
      (el) => getComputedStyle(el).backgroundImage,
    );
    await page.getByRole("button", { name: "Switch To Light Mode" }).click();
    await expect(sky).toHaveAttribute("data-sky", "sunset");
    await expect(sky).toHaveCSS("background-image", /radial-gradient/);
    await expect(sky).not.toHaveCSS("background-image", darkSky);
    const evening = await sunY();
    await page.clock.fastForward("00:40:00");
    await expect.poll(sunY).toBeGreaterThan(evening);
    await page.clock.fastForward("00:35:00");
    await expect(sky).toHaveAttribute("data-sky", "night");
  });
});

test("a multi-platform project appears under either platform", async ({
  page,
}) => {
  await page.goto("/projects?platform=Game");
  const filter = page.getByRole("combobox", { name: "Platform" });
  await expect(filter).toHaveText("All Platforms");
  for (const name of ["Web", "Browser Extension"]) {
    await filter.click();
    await expect(
      page.getByRole("option", { name: "Game", exact: true }),
    ).toHaveCount(0);
    await page.getByRole("option", { name, exact: true }).click();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("article")).toContainText("Sample 09");
    await expect(page.getByRole("article")).toContainText("Browser Extension");
  }
  await page.reload();
  await expect(filter).toHaveText("Browser Extension");
});
