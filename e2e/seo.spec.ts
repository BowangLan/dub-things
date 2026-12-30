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
    title: "Sample 01 · Housing At UW Seattle · Dub Things",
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
      await page.locator('head script[type="application/ld+json"]').innerText(),
    );
    expect(data).toMatchObject({ "@type": entry.type, url: entry.canonical });
    await expect(page.locator('head meta[name="description"]')).toHaveCount(1);
    await expect(
      page.locator('head meta[property="og:image:width"]'),
    ).toHaveAttribute("content", "1200");
    await expect(
      page.locator('head meta[property="og:image:alt"]'),
    ).toHaveAttribute("content", /\S/);
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
      "content",
      "max-image-preview:large",
    );
    if (entry.type === "WebSite") {
      expect(data.hasPart.url).toBe(home + "projects");
      expect(data.description).not.toBe(data.hasPart.description);
      for (const list of data.mainEntity) {
        const links = page
          .getByRole("region", { name: list.name })
          .locator('a[href^="/projects/"]');
        expect(
          list.itemListElement.map((item: { url: string }) => item.url),
        ).toEqual(
          (
            await links.evaluateAll((nodes) =>
              nodes.map((node) => node.getAttribute("href")),
            )
          ).map((path) => new URL(path!, home).href),
        );
      }
      expect(data.mainEntity).toHaveLength(2);
    }
    if (entry.type === "WebPage") {
      expect(data.breadcrumb.itemListElement[0].item).toBe(home + "projects");
      const missing = imageUrl.pathname.replace("/sample-1/", "/missing/");
      expect((await request.get(missing)).status()).toBe(404);
      expect(data.mainEntity).toMatchObject({
        "@type": "SoftwareApplication",
        name: "Sample 01",
        applicationCategory: "Housing",
        mainEntityOfPage: entry.canonical,
        "@reverse": {
          targetProduct: [
            { codeRepository: "https://github.com/example/sample" },
          ],
        },
        creator: [
          {
            name: "Example Builder",
            sameAs: [
              "https://example.org/profile",
              "https://github.com/sample-dev",
              "https://www.linkedin.com/in/sample-dev/",
            ],
          },
          { name: "Another Builder" },
        ],
      });
      expect(data.mainEntity.creator[1].sameAs).toBeUndefined();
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
  expect(sitemap).toContain(`<loc>${home}updates</loc>`);
  expect(sitemap.match(/<loc>/g)).toHaveLength(43);
});

test("missing projects have no indexable page", async ({ page }) => {
  expect((await page.goto("/projects/missing"))?.status()).toBe(404);
  await expect(
    page.locator('link[rel="canonical"], script[type="application/ld+json"]'),
  ).toHaveCount(0);
  await expect(
    page.locator('meta[name="robots"][content*="noindex"]').first(),
  ).toBeAttached();
});

test("direct visits expose related projects and escape category text", async ({
  page,
}) => {
  await page.goto("/projects/sample-8");
  const related = page.getByRole("navigation", { name: "Related Projects" });
  await expect(related.getByRole("link")).toHaveText([
    "Sample 01",
    "Sample 02",
    "Sample 03",
  ]);
  await page.goto("/projects/sample-9");
  const data = JSON.parse(
    await page.locator('head script[type="application/ld+json"]').innerText(),
  );
  expect(data.mainEntity.applicationCategory).toBe("Courses & Registration");
  expect(data.mainEntity.creator).toBeUndefined();
});
