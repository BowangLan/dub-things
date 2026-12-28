import { expect, test } from "@playwright/test";

test("project details keep credits and repository stats separate from actions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/projects/sample-1");
  const project = page.getByRole("article");
  await expect(project.getByText("Unclaimed", { exact: true })).toBeVisible();
  await expect(project.getByText("Example Builder")).toHaveCount(1);
  await expect(
    project.getByRole("link", { name: "Another Builder" }),
  ).toBeVisible();
  await expect(
    project.locator('a[href="https://example.org/1"]'),
  ).toHaveCount(1);
  await expect(
    project.getByRole("link", {
      name: "Visit Project: example.org/1",
      exact: true,
    }),
  ).toHaveAttribute("href", "https://example.org/1");
  await expect(
    project.getByRole("link", { name: "GitHub: example/sample", exact: true }),
  ).toHaveAttribute("href", "https://github.com/example/sample");
  await expect(project.getByText("42 Stars")).toBeVisible();
  await expect(project.getByText("3 Forks")).toBeVisible();
  await expect(
    project.getByRole("link", { name: "example.org/source" }),
  ).toBeVisible();
  expect(await project.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});

test("sparse listings omit empty sections and retain unavailable code notices", async ({
  page,
}) => {
  await page.goto("/projects/sample-7");
  const project = page.getByRole("article");
  await expect(
    project.getByRole("heading", { name: "Sample 07" }),
  ).toBeVisible();
  await expect(project.getByRole("heading", { level: 2 })).toHaveCount(0);
  await page.goto("/projects/sample-2");
  await expect(project.getByText("Claimed", { exact: true })).toBeVisible();
  await expect(
    project.getByText("The original code link was marked unavailable."),
  ).toBeVisible();
});

test("the project mark assembles, loops, and rests under reduced motion", async ({
  page,
}) => {
  const animations = () =>
    page
      .locator(".animated-sprite")
      .evaluate((sprite) =>
        sprite
          .getAnimations({ subtree: true })
          .map((animation) => (animation as CSSAnimation).animationName),
      );
  await page.goto("/projects/sample-1");
  await expect.poll(animations).toEqual(["sprite-loop"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(animations).toEqual([]);
  await expect(page.locator(".animated-sprite")).toBeVisible();
});
