import { test, expect } from "@playwright/test";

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
  await search.clear();
  await expect(another).toBeVisible();
  await example.click();
  await expect(page).toHaveURL(/\/builders\?person=example$/);
  await expect(page.getByRole("article")).toHaveCount(3);
});
