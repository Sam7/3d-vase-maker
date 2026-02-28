import { test, expect } from "@playwright/test";

test("builder page loads with layout shell", async ({ page }) => {
  await page.goto("/builder");
  // Wait for the client-side shell to mount
  await expect(page.getByText("Shape & Surface")).toBeVisible({ timeout: 15000 });
});

test("project title is editable", async ({ page }) => {
  await page.goto("/builder");
  await expect(page.getByText("Vase Draft")).toBeVisible({ timeout: 15000 });
  await page.getByLabel("Edit project title").click();
  const input = page.getByLabel("Project title");
  await input.fill("My Cool Vase");
  await input.press("Enter");
  await expect(page.getByText("My Cool Vase")).toBeVisible();
});

test("template modal opens from toolbar", async ({ page }) => {
  await page.goto("/builder");
  await expect(page.getByRole("button", { name: "Templates" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Templates" }).click();
  await expect(page.getByText("Choose a Template")).toBeVisible();
});

test("inspector shows all parameter sections", async ({ page }) => {
  await page.goto("/builder");
  await expect(page.getByText("Cross Section Shape")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Body Shape")).toBeVisible();
  await expect(page.getByText("Shape Transform")).toBeVisible();
  await expect(page.getByText("Surface Effects")).toBeVisible();
  await expect(page.getByText("Vase Mode")).toBeVisible();
});

test("export button is visible", async ({ page }) => {
  await page.goto("/builder");
  await expect(page.getByRole("button", { name: /export/i })).toBeVisible({ timeout: 15000 });
});
