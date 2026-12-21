import { test, expect } from "@playwright/test";

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
});
test("walk into a six-floor lift, tap a destination, resume mid-ride and return by keyboard", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    let q: FrameRequestCallback[] = [],
      now = 0;
    window.requestAnimationFrame = (f) => q.push(f);
    Object.assign(window, {
      advance() {
        now = Math.max(now + 190, performance.now() + 190);
        const curr = q;
        q = [];
        curr.forEach((f) => f(now));
      },
    });
  });
  const ready = () =>
    page.waitForFunction(() => !!(window as any).diagnostics, undefined, {
      polling: 100,
    });
  const info = () => page.evaluate(() => (window as any).diagnostics());
  const run = async (n: number, key?: string) => {
    if (key) {
      await page.keyboard.down("Shift");
      await page.keyboard.down(key);
    }
    for (let i = 0; i < n; i++)
      await page.evaluate(() => (window as any).advance());
    if (key) {
      await page.keyboard.up(key);
      await page.keyboard.up("Shift");
    }
  };
  await page.goto("/?world=city&quality=low");
  await ready();
  await page.locator("#go").evaluate((el: HTMLElement) => el.click());
  await page.keyboard.press("m");
  await page
    .getByRole("button", { name: "Aurora Hall", exact: true })
    .evaluate((el: HTMLElement) => el.click());
  await run(43, "w");
  const buttons = page.locator("#elevator button");
  await expect(buttons).toHaveCount(6);
  await expect(buttons.first()).toBeDisabled();
  await page.screenshot({ path: testInfo.outputPath("lift-phone.jpg") });
  const button = (await buttons.last().boundingBox())!;
  await page.touchscreen.tap(
    button.x + button.width / 2,
    button.y + button.height / 2,
  );
  await run(19, "s");
  const riding = await info();
  expect(riding.lift.to).toBe(5);
  expect(riding.elevation).toBeGreaterThan(2);
  expect(riding.elevation).toBeLessThan(24);
  expect(riding.z).toBeLessThan(561);
  await page.reload();
  await ready();
  expect((await info()).elevation).toBeCloseTo(riding.elevation, 4);
  await run(38);
  await expect(buttons.last()).toBeDisabled();
  expect((await info()).elevation).toBeCloseTo(25.5, 2);
  await run(11, "s");
  await expect(buttons).toHaveCount(0);
  expect((await info()).elevation).toBeCloseTo(25.5, 2);
  await run(11, "w");
  await expect(buttons).toHaveCount(6);
  await page.keyboard.press("1");
  await run(57);
  expect((await info()).elevation).toBeCloseTo(0, 2);
  await run(30, "s");
  expect((await info()).lift).toBeUndefined();
  expect(errors).toEqual([]);
});
