import { expect, test } from "@playwright/test";

test("campus options stay fixed even when a campus has no listings", async ({
  page,
}) => {
  await page.goto("/projects?campus=Tri-campus");
  const campus = page.getByRole("combobox", { name: "Campus" });
  await expect(campus).toHaveText("All Campuses");
  await campus.click();
  await expect(page.getByRole("option")).toHaveText([
    "All Campuses",
    "Bothell",
    "Seattle",
    "Tacoma",
  ]);
  await page.getByRole("option", { name: "Bothell" }).click();
  await expect(page).toHaveURL(/campus=Bothell/);
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article")).toContainText("Sample 08");
  await campus.click();
  await page.getByRole("option", { name: "Tacoma" }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.getByText("Clear Filters").click();
  await expect(campus).toHaveText("All Campuses");
  await expect(page.getByRole("article")).toHaveCount(18);
});

test("projects without a campus appear only under All Campuses", async ({
  page,
}) => {
  await page.goto("/projects?q=Sample+07&campus=Seattle");
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.getByRole("combobox", { name: "Campus" }).click();
  await page.getByRole("option", { name: "All Campuses" }).click();
  await page.getByRole("link", { name: "Sample 07", exact: true }).click();
  const project = page.getByRole("article");
  await expect(
    project.getByRole("heading", { name: "Sample 07" }),
  ).toBeVisible();
  await expect(project.getByText("Housing", { exact: true })).toBeVisible();
  await expect(project.getByText("Mobile", { exact: true })).toBeVisible();
  await expect(project.getByText("Published · 2026-01")).toBeVisible();
  await expect(project.getByText(/Seattle|Bothell|Tacoma/)).toHaveCount(0);
});
