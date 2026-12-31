import { expect, test } from "@playwright/test";

test("anonymous likes persist between the directory and project details", async ({
  page,
}) => {
  await page.goto("/projects");
  const like = page.getByRole("button", { name: /^Like Sample 01,/ });
  await expect(like).toHaveAttribute("aria-pressed", "false");
  await like.click();
  await expect(like).toBeEnabled();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect(like).toHaveText("1");
  await page.goto("/projects/sample-1");
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect(like).toHaveText("Liked 1");
  await like.click();
  await expect(like).toBeEnabled();
  await expect(like).toHaveAttribute("aria-pressed", "false");
  await expect(like).toHaveText("Like 0");
  await page.reload();
  await expect(like).toHaveAccessibleName("Like Sample 01, 0 Likes");
});

test("a pending like updates immediately and a failed save rolls it back", async ({
  page,
}) => {
  await page.goto("/projects");
  const like = page.getByRole("button", { name: /^Like Sample 03,/ });
  const save = Promise.withResolvers<void>();
  await page.route("**/_serverFn/**", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await save.promise;
    await route.abort();
  });
  try {
    await like.click();
    await expect(like).toBeDisabled();
    await expect(like).toHaveAttribute("aria-pressed", "true");
    await expect(like).toHaveText("1");
  } finally {
    save.resolve();
  }
  await expect(page.getByRole("alert")).toContainText(
    "Couldn’t save your like",
  );
  await expect(like).toBeEnabled();
  await expect(like).toHaveAttribute("aria-pressed", "false");
  await expect(like).toHaveText("0");
});

test("saving a like survives filtering without reloading the directory", async ({
  page,
}) => {
  await page.goto("/projects");
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/_serverFn/"))
      requests.push(request.method());
  });
  const like = page.getByRole("button", { name: /^Like Sample 04,/ });
  await like.click();
  await expect(like).toBeEnabled();
  const search = page.getByRole("textbox", { name: "Search Projects" });
  await search.fill("Sample 09");
  await expect(like).toHaveCount(0);
  await search.clear();
  await expect(like).toHaveText("1");
  await expect(like).toHaveAttribute("aria-pressed", "true");
  expect(requests).toEqual(["POST"]);
});
