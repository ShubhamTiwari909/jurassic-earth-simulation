import { expect, test } from "@playwright/test";
for (const touch of [false, true]) {
  test.describe(touch ? "touch" : "keyboard", () => {
    test.use({ hasTouch: touch });
    test("boost and brake from the driver's seat", async ({ page }) => {
      await page.goto("/?world=city&quality=low");
      await page.locator("#go").click({ timeout: 90000 });
      await page.keyboard.press("m");
      await page
        .getByRole("button", {
          name: touch ? "Volt sport bike" : "Solstice GT",
          exact: true,
        })
        .click();
      await expect(page.locator("#ride")).toContainText("Drive", {
        timeout: 20000,
      });
      await page.keyboard.press("e");
      const nitro = page.locator("#nitro");
      await expect(nitro).toBeVisible({ timeout: 20000 });
      const state = () => page.evaluate(() => (window as any).diagnostics());
      const finger = await page.context().newCDPSession(page);
      if (touch) {
        const box = (await nitro.boundingBox())!;
        await finger.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x: box.x + 20, y: box.y + 20 }],
        });
      } else await page.keyboard.down("n");
      await expect
        .poll(async () => (await state()).nitro, { timeout: 30000 })
        .toBeLessThan(0.98);
      expect((await state()).velocity).toBeGreaterThan(0);
      if (touch)
        await finger.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      else await page.keyboard.up("n");
      await expect
        .poll(async () => (await state()).boosting, { timeout: 20000 })
        .toBe(false);
      await page.keyboard.down("Space");
      await expect
        .poll(async () => (await state()).velocity, { timeout: 30000 })
        .toBe(0);
      await page.keyboard.up("Space");
      await page.keyboard.press("e");
      await expect(nitro).toBeHidden({ timeout: 20000 });
    });
  });
}
