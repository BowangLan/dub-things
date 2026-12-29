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
