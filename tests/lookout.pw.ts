import { test, expect } from "@playwright/test";
test("Skyline Tower lift, panoramic deck, reload and street return", async ({
  page,
}) => {
  const info = () => page.evaluate(() => (window as any).diagnostics());
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.press("m");
  await page
    .getByRole("button", { name: "Skyline Tower", exact: true })
    .click();
  await expect(page.locator("#ride")).toContainText("260 m");
  await page.keyboard.press("e");
  await expect
    .poll(async () => (await info()).feet, { timeout: 60000 })
    .toBe(260);
  await page.keyboard.press("m");
  await page.reload();
  await page.waitForFunction(() => !!(window as any).diagnostics);
  expect((await info()).feet).toBe(260);
  await page.locator("#go").click();
  await expect(page.locator("#ride")).toContainText("Street");
  await page.keyboard.press("e");
  await expect
    .poll(async () => (await info()).feet, { timeout: 60000 })
    .toBe(0);
  await expect(page.locator("#ride")).toContainText("260 m");
});
