import { test, expect } from "@playwright/test";
test("Conservatory streams nearby rigs and toggles the explorer camera", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?world=city&quality=low&stats=1");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.press("v");
  await page.waitForFunction(
    () => {
      const p = (window as any).diagnostics();
      return p.avatarVisible && p.rigged >= 3;
    },
    undefined,
    { timeout: 90000 },
  );
  const info = () => page.evaluate(() => (window as any).diagnostics());
  const p = await info();
  expect(p.rigged).toBeLessThanOrEqual(4);
  expect(p.cells).toBeGreaterThan(0);
  await page.keyboard.press("c");
  expect((await info()).crouch).toBe(true);
  await page.keyboard.press("v");
  await expect
    .poll(async () => (await info()).avatarVisible, { timeout: 15000 })
    .toBe(false);
  expect(errors).toEqual([]);
});
