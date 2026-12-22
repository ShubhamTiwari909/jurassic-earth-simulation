import { expect, test } from "@playwright/test";
test("selects a graphics preset without changing the saved world", async ({
  page,
}) => {
  await page.goto("/?world=earth&quality=low");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  const select = page.getByLabel("Graphics quality");
  for (const value of [
    "medium",
    "high",
    "ultra",
    "auto",
    "low",
    "medium",
    "high",
    "ultra",
    "auto",
    "low",
  ])
    await select.selectOption(value);
  await page.reload();
  await expect(page.locator("#quality")).toHaveText("Low");
  await expect(select).toHaveValue("low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("canvas").first()).toBeVisible();
});
