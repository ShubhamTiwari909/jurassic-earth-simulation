import { test, expect } from "@playwright/test";
test.use({ screenshot: "on", viewport: { width: 800, height: 480 } });
test("take over a regional train, save in motion and return to passenger mode", async ({
  page,
}) => {
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  const state = () => page.evaluate(() => (window as any).diagnostics());
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "West rail", exact: true }).click();
  await page.keyboard.press("e");
  await expect(page.locator("#mount")).toContainText("Drive train");
  await page.keyboard.press("r");
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await state()).cab?.speed, { timeout: 30000 })
    .toBeGreaterThan(4);
  await page.keyboard.up("w");
  await page.reload();
  await expect(page.locator("#gauge")).toContainText("Crosstown", {
    timeout: 60000,
  });
  await page.keyboard.down("Space");
  await expect
    .poll(async () => (await state()).cab?.speed, { timeout: 30000 })
    .toBe(0);
  await page.keyboard.up("Space");
  await page.keyboard.press("v");
  await expect.poll(async () => (await state()).seated).toBe(true);
  await page.keyboard.press("r");
  await expect(page.locator("#gauge")).toBeHidden();
  await page.keyboard.press("e");
  await expect.poll(async () => (await state()).rail).toBeUndefined();
});
test.describe("touch", () => {
  test.use({ hasTouch: true });
  test("drive the central loop using the on-screen control", async ({
    page,
  }) => {
    await page.goto("/?world=city&quality=low");
    await page.locator("#go").click({ timeout: 60000 });
    await page.keyboard.press("m");
    await page
      .getByRole("button", { name: "Transit exchange", exact: true })
      .click();
    await page.keyboard.press("e");
    for (let n = 0; n < 3; n++) {
      if (await page.locator("#mount").isVisible()) break;
      await page.keyboard.press("e");
    }
    await page.locator("#mount").tap({ timeout: 10000 });
    await page.keyboard.down("w");
    await expect
      .poll(
        () => page.evaluate(() => (window as any).diagnostics().cab?.speed),
        {
          timeout: 30000,
        },
      )
      .toBeGreaterThan(3);
    await page.keyboard.up("w");
    await expect(page.locator("#gauge")).toContainText("North Terminal");
  });
});
