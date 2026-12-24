import { test, expect, type Page } from "@playwright/test";
// A controller that the test presses.
async function plug(page: Page) {
  await page.addInitScript(() => {
    const pad = {
      index: 0,
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    (window as any).pad = pad;
    navigator.getGamepads = () => [pad] as any;
  });
}
const push = (page: Page, axes: number[]) =>
  page.evaluate((a) => void ((window as any).pad.axes = a), axes);
// Held for two frames, so that a slow computer does not repeat the press.
async function press(page: Page, n: number, ms = 0) {
  for (const value of [1, 0]) {
    await page.evaluate(
      ([i, v]) =>
        new Promise<void>((done) => {
          (window as any).pad.buttons[i] = { pressed: !!v, value: v };
          requestAnimationFrame(() => requestAnimationFrame(() => done()));
        }),
      [n, value],
    );
    if (ms) await page.waitForTimeout(ms);
  }
}
test("picks a mode from the cards and races with a controller", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Wide enough for three columns of cards below the button.
  await page.setViewportSize({ width: 1000, height: 620 });
  await plug(page);
  await page.goto("/?quality=low");
  await expect(page.locator("#worlds button")).toHaveCount(7);
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await expect(page.locator(".pads")).toContainText("Left stick to move");
  // The first push shows the choice. The next ones move it over the cards.
  await press(page, 13);
  await expect(page.locator("#go")).toHaveAttribute("data-chosen", "");
  for (const way of [13, 13, 14, 14]) await press(page, way);
  await expect(page.locator("#worlds [data-chosen]")).toHaveCount(1);
  await expect(page.locator('[data-mode="race"][data-chosen]')).toBeVisible();
  // The page may be gone before the button is released.
  await press(page, 0).catch(() => {});
  await expect(page).toHaveURL(/world=race/);
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await press(page, 9);
  await expect(page.locator("main")).toBeHidden();
  const info = () => page.evaluate(() => (window as any).arcade());
  await page.evaluate(
    () => ((window as any).pad.buttons[7] = { pressed: true, value: 1 }),
  );
  await expect
    .poll(async () => (await info()).speed, { timeout: 60000 })
    .toBeGreaterThan(6);
  await press(page, 9);
  await expect(page.locator("#go")).toHaveText("Resume");
  expect(errors).toEqual([]);
});
test("walks, looks and fires in Dead Streets with a controller", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await plug(page);
  await page.goto("/?world=zombie&quality=low");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await press(page, 0);
  await expect(page.locator("main")).toBeHidden();
  const saved = async () => {
    await press(page, 9);
    await expect(page.locator("main")).toBeVisible();
    const run = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("wb-run")!),
    );
    await press(page, 9);
    return run;
  };
  const from = await saved();
  await push(page, [0, -1, 0.8, 0]);
  await page.waitForTimeout(1500);
  await push(page, [0, 0, 0, 0]);
  await expect(page.locator("#vitals")).toContainText("Pistol 12");
  await press(page, 7, 500);
  await expect(page.locator("#vitals")).not.toContainText("Pistol 12");
  const to = await saved();
  expect(
    Math.hypot(to.player.x - from.player.x, to.player.z - from.player.z),
  ).toBeGreaterThan(0.8);
  expect(to.yaw).toBeLessThan(from.yaw - 0.3);
  expect(errors).toEqual([]);
});

test("the phone of Crosstown Heat works with a controller", async ({
  page,
}) => {
  await plug(page);
  await page.goto("/?quality=low&world=heat");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await page.locator("#go").click();
  await expect(page.locator("#vitals")).toBeVisible();
  await press(page, 8);
  const rows = page.locator("#shop button:visible");
  await expect(rows).toHaveCount(5);
  await press(page, 13);
  await expect(rows.nth(0)).toHaveClass(/aimed/);
  await press(page, 13);
  await press(page, 12);
  await expect(rows.nth(0)).toHaveClass(/aimed/);
  await press(page, 2);
  await expect(page.locator("#cityMap")).toBeVisible();
  await press(page, 8);
  await expect(page.locator("#cityMap")).toBeHidden();
  await expect(page.locator("#vitals")).toBeVisible();
});
