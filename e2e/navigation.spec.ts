import { expect, test, type Page } from "@playwright/test";

async function holdRoute(page: Page, path: string) {
  const { promise, resolve } = Promise.withResolvers<void>();
  await page.route(
    (url) => url.pathname === path,
    async (route) => {
      if (route.request().headers().rsc === "1") await promise;
      await route.continue();
    },
  );
  return resolve;
}

test("cold project links respond before data arrives and can be interrupted", async ({
  page,
}) => {
  const release = await holdRoute(page, "/projects/sample-1");
  await page.goto("/projects");
  const loading = page.getByRole("status").filter({ hasText: /Loading/ });
  try {
    await page.getByRole("link", { name: "Sample 01", exact: true }).click();
    await expect(loading).toBeVisible();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "About" })
      .click();
    await expect(
      page.getByRole("heading", { name: "About dub-things" }),
    ).toBeVisible();
  } finally {
    release();
  }
  await expect(loading).toHaveCount(0);
  await expect(page).toHaveURL("/about");
});

test("builder profile query changes give feedback until the profile arrives", async ({
  page,
}) => {
  await page.goto("/builders");
  const release = await holdRoute(page, "/builders");
  const loading = page.getByRole("status").filter({ hasText: /Loading/ });
  try {
    await page.getByRole("link", { name: "Example Builder" }).click();
    await expect(loading).toBeVisible();
  } finally {
    release();
  }
  await expect(
    page.getByRole("heading", { name: "Example Builder" }),
  ).toBeVisible();
  await expect(loading).toHaveCount(0);
});

test("search responds while the directory request is in flight", async ({
  page,
}) => {
  const release = await holdRoute(page, "/projects");
  await page.goto("/");
  const search = page.getByRole("textbox", { name: "Search Projects" });
  const loading = page.getByRole("status").filter({ hasText: /Loading/ });
  try {
    await search.fill("Sample 08");
    await search.press("Enter");
    await expect(loading).toBeVisible();
  } finally {
    release();
  }
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(loading).toHaveCount(0);
});
