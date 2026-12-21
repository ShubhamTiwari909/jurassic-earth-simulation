import { test, expect } from "@playwright/test";
test("climb stairs, reload on the upper floor, carry a crate and drop it", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    let q: FrameRequestCallback[] = [],
      t = 0;
    window.requestAnimationFrame = (f) => q.push(f);
    Object.assign(window, {
      tick: () => {
        t = Math.max(t + 190, performance.now() + 190);
        const frames = q;
        q = [];
        frames.forEach((f) => f(t));
      },
    });
  });
  const tick = () => page.evaluate(() => (window as any).tick());
  const ready = () =>
    page.waitForFunction(() => !!(window as any).diagnostics, undefined, {
      polling: 100,
    });
  const click = (s: string) =>
    page.evaluate((s) => document.querySelector<HTMLElement>(s)!.click(), s);
  const info = () => page.evaluate(() => (window as any).diagnostics());
  await page.goto("/?world=city&quality=low");
  await ready();
  await click("#go");
  await page.keyboard.press("m");
  const landmark = async (name: string) =>
    page
      .getByRole("button", { name, exact: true })
      .evaluate((e) => (e as HTMLElement).click());
  const walk = async (key: string, n: number) => {
    await page.keyboard.down("Shift");
    await page.keyboard.down(key);
    for (let i = 0; i < n; i++) await tick();
    await page.keyboard.up(key);
    await page.keyboard.up("Shift");
  };
  await landmark("Sol stairs");
  await walk("w", 12);
  const midway = await info();
  expect(midway.elevation).toBeGreaterThan(2);
  expect(midway.elevation).toBeLessThan(3);
  await page.reload();
  await ready();
  expect((await info()).elevation).toBeCloseTo(midway.elevation, 5);
  await walk("w", 13);
  expect((await info()).elevation).toBeCloseTo(5.1, 2);
  await walk("a", 13);
  const upstairs = await info();
  expect(upstairs.x).toBeCloseTo(-32.5, 0);
  await page.reload();
  await ready();
  expect((await info()).elevation).toBeCloseTo(5.1, 2);
  await walk("ArrowLeft", 11);
  await walk("ArrowDown", 4);
  await expect(page.locator("#ride")).toContainText("Pick up crate");
  await page.keyboard.press("e");
  await walk("d", 2);
  await tick();
  await expect(page.locator("#ride")).toContainText("Drop");
  const crate = async () => (await info()).items[-33][2];
  expect((await crate())[1]).toBeGreaterThan(5.8);
  await page.screenshot({ path: testInfo.outputPath("carrying.jpg") });
  await click("#ride");
  for (let i = 0; i < 12; i++) await tick();
  const down = await crate();
  expect(down[1]).toBeCloseTo(5.41, 1);
  await page.reload();
  await ready();
  expect((await crate())[0]).toBeCloseTo(down[0], 4);
  await page.keyboard.press("m");
  await landmark("Tide stairs");
  await walk("w", 25);
  expect((await info()).elevation).toBeCloseTo(5.1, 2);
  await walk("s", 25);
  expect((await info()).elevation).toBeCloseTo(0, 2);
  await page.keyboard.press("m");
  await landmark("Fern Market");
  await page.keyboard.press("Space");
  await tick();
  expect((await info()).feet).toBeGreaterThan(0.4);
  for (let i = 0; i < 5; i++) await tick();
  await walk("w", 20);
  expect((await info()).elevation).toBeCloseTo(0, 2);
  await walk("d", 14);
  await walk("w", 25);
  expect((await info()).elevation).toBeCloseTo(5.1, 2);
  await page.reload();
  await ready();
  const nursery = await info();
  expect(nursery.elevation).toBeCloseTo(5.1, 2);
  expect(nursery.items.fern).toHaveLength(4);
  expect(nursery.items[-33][2][0]).toBeCloseTo(down[0], 4);
  expect(errors).toEqual([]);
});
