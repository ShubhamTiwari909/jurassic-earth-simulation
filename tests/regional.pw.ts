import { expect, test } from "@playwright/test";
test("regional train boarding, reload and exit", async ({ page }) => {
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "West rail", exact: true }).click();
  await expect(page.locator("#ride")).toContainText("Board Crosstown");
  await page.keyboard.press("e");
  await expect(page.locator("#ride")).toContainText("Exit");
  await page.keyboard.press("m");
  await page.reload();
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#ride")).toContainText("Exit");
  await page.keyboard.press("e");
  await expect(page.locator("#ride")).toContainText("Board Crosstown");
});
