import { expect, test, type Locator } from "@playwright/test";

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

test("touch feedback follows the pressed surface and clears on cancel or release", async ({
  page,
}) => {
  const session = await page.context().newCDPSession(page);
  async function hold(target: Locator) {
    const point = await target.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [point],
    });
  }
  async function release(type: "touchEnd" | "touchCancel") {
    await session.send("Input.dispatchTouchEvent", { type, touchPoints: [] });
  }

  await page.goto("/projects");
  const card = page.getByRole("article").first();
  const project = card.getByRole("link", { name: "Sample 01", exact: true });
  const repo = card.getByRole("link", { name: /On GitHub/ });
  const cardTint = () =>
    project.evaluate(
      (link) => getComputedStyle(link, "::after").backgroundImage,
    );

  await hold(card);
  expect(await cardTint()).toContain("linear-gradient");
  await expect(repo).toHaveCSS("background-image", "none");
  await release("touchCancel");
  expect(await cardTint()).toBe("none");

  await hold(repo);
  expect(await cardTint()).toBe("none");
  await expect(repo).toHaveCSS("background-image", /linear-gradient/);
  await release("touchCancel");
  await expect(repo).toHaveCSS("background-image", "none");

  const filters = page.getByRole("button", {
    name: "Filters And Sort",
    includeHidden: true,
  });
  const search = page.getByRole("textbox", { name: "Search Projects" });
  await hold(search);
  await expect(search.locator("..")).toHaveCSS(
    "background-image",
    /linear-gradient/,
  );
  await release("touchCancel");

  await hold(filters);
  await expect(filters).toHaveCSS("background-image", /linear-gradient/);
  await release("touchEnd");
  await expect(filters).toHaveCSS("background-image", "none");
  await expect(page.getByRole("dialog")).toBeInViewport({ ratio: 1 });

  const reset = page.getByRole("button", { name: "Reset" });
  await expect(reset).toBeDisabled();
  await hold(reset);
  await expect(reset).toHaveCSS("background-image", "none");
  await release("touchCancel");

  const category = page.getByRole("combobox", { name: "Category" });
  await category.tap();
  const option = page.getByRole("option", { name: "Courses & Registration" });
  await expect(option).toBeInViewport();
  await hold(option);
  await expect(option).toHaveCSS("background-image", /linear-gradient/);
  await release("touchEnd");
  await expect(category).toHaveText("Courses & Registration");
});
