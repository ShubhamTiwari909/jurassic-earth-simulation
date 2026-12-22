import { test, expect } from "@playwright/test";
test("take a city bus from traffic, reload, exit and walk", async ({
  page,
}) => {
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "East bus crossing" }).click();
  await expect(page.locator("#ride")).toContainText("Drive City bus", {
    timeout: 30000,
  });
  await page.keyboard.press("e");
  await expect(page.locator("#gauge")).toContainText("City bus");
  const state = () => page.evaluate(() => (window as any).diagnostics());
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await state()).velocity, { timeout: 30000 })
    .toBeGreaterThan(4);
  await page.keyboard.up("w");
  await page.keyboard.press("v");
  await expect.poll(async () => (await state()).seated).toBe(true);
  await page.keyboard.down("Space");
  await expect(page.locator("#ride")).toContainText("Exit vehicle", {
    timeout: 30000,
  });
  await page.keyboard.up("Space");
  await page.reload();
  await expect(page.locator("#gauge")).toBeVisible({ timeout: 60000 });
  expect((await state()).vehicle).toBe(4);
  await page.keyboard.press("e");
  await expect(page.locator("#gauge")).toBeHidden();
  const start = await state();
  await page.keyboard.down("w");
  await expect
    .poll(
      async () => {
        const p = await state();
        return Math.hypot(p.x - start.x, p.z - start.z);
      },
      { timeout: 15000 },
    )
    .toBeGreaterThan(0.5);
  await page.keyboard.up("w");
});
