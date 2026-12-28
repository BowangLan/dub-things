import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false, userAgent: "Twitterbot/1.0" });

const home = "https://dubthings.fyi/";
for (const entry of [
  {
    path: "",
    canonical: home,
    title: "University of Washington Student Projects · Dub Things",
    type: "WebSite",
  },
  {
    path: "projects?q=sample&view=list&page=2",
    canonical: home + "projects",
    title: "Project Directory · Dub Things",
    type: "CollectionPage",
  },
  {
    path: "projects/sample-1?failed=1",
    canonical: home + "projects/sample-1",
    title: "Sample 01 · UW Seattle · Dub Things",
    type: "WebPage",
  },
]) {
  test(`crawler receives canonical metadata for /${entry.path}`, async ({
    page,
    request,
  }) => {
    await page.goto("/" + entry.path);
    await expect(page).toHaveTitle(entry.title);
    const canonical = await page
      .locator('head link[rel="canonical"]')
      .getAttribute("href");
    const socialUrl = await page
      .locator('head meta[property="og:url"]')
      .getAttribute("content");
    expect(new URL(canonical!).href).toBe(entry.canonical);
    expect(new URL(socialUrl!).href).toBe(entry.canonical);
    const image = await page
      .locator('head meta[property="og:image"]')
      .getAttribute("content");
    const imageUrl = new URL(image!);
    expect(imageUrl.origin).toBe(new URL(home).origin);
    const route = new URL(entry.canonical).pathname.replace(/\/$/, "");
    expect(imageUrl.pathname.startsWith(route + "/opengraph-image")).toBe(true);
    await expect(
      page.locator('head meta[name="twitter:image"]'),
    ).toHaveAttribute("content", image!);
    const preview = await request.get(imageUrl.pathname);
    expect(preview.headers()["content-type"]).toContain("image/png");
    const png = await preview.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    const data = JSON.parse(
      await page.locator('script[type="application/ld+json"]').innerText(),
    );
    expect(data).toMatchObject({ "@type": entry.type, url: entry.canonical });
    if (entry.type === "WebSite")
      expect(data.hasPart.url).toBe(home + "projects");
    if (entry.type === "WebPage") {
      expect(data.breadcrumb.itemListElement[0].item).toBe(home + "projects");
      const missing = imageUrl.pathname.replace("/sample-1/", "/missing/");
      expect((await request.get(missing)).status()).toBe(404);
      expect(data.mainEntity).toMatchObject({
        name: "Sample 01",
        creator: [{ name: "Example Builder" }, { name: "Another Builder" }],
      });
    }
  });
}

test("robots advertises all public listings including later batches", async ({
  request,
}) => {
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "Sitemap: " + home + "sitemap.xml",
  );
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${home}</loc>`);
  expect(sitemap).toContain(`<loc>${home}projects/sample-40</loc>`);
  expect(sitemap).toContain(`<loc>${home}projects</loc>`);
  expect(sitemap.match(/<loc>/g)).toHaveLength(42);
});

test("missing projects have no indexable page", async ({ page }) => {
  await page.goto("/projects/missing");
  await expect(
    page.locator('meta[name="robots"][content*="noindex"]').first(),
  ).toBeAttached();
});
