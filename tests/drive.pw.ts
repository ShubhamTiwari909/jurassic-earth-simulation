import { test, expect } from "@playwright/test";
test("drive, brake, park and switch to a bike", async ({ page }) => {
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  const state = () => page.evaluate(() => (window as any).diagnostics());
  for (const name of ["Solstice GT", "Volt sport bike"]) {
    await page.keyboard.press("m");
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator("#ride")).toContainText("Drive " + name, {
      timeout: 10000,
    });
    await page.keyboard.press("e");
    await expect(page.locator("#gauge")).toContainText(name);
    await page.keyboard.down("w");
    await expect
      .poll(async () => (await state()).velocity, { timeout: 20000 })
      .toBeGreaterThan(3);
    await page.keyboard.up("w");
    await page.keyboard.down("Space");
    await expect
      .poll(async () => (await state()).velocity, { timeout: 20000 })
      .toBe(0);
    await page.keyboard.up("Space");
    expect((await state()).z).toBeLessThan(66.7);
    await page.keyboard.press("e");
    await expect(page.locator("#gauge")).toBeHidden();
  }
});
