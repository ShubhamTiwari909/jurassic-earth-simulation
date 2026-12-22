import { test, expect } from "@playwright/test";
test("ride, reload on board and skip to North Terminal", async ({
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
  await click('#map [data-place="Transit exchange"]');
  await tick();
  await page.keyboard.press("e");
  await tick();
  expect((await info()).deck).toBe(0);
  await click("#ride");
  await tick();
  await expect(page.locator("#ride")).toContainText("Board");
  await page.screenshot({ path: testInfo.outputPath("platform.jpg") });
  // Back into the waiting passenger at the center door. A free walk would
  // cover more than 1.5 m, crossing the passenger's center at 1.27 m.
  await page.keyboard.down("a");
  await page.keyboard.down("s");
  for (let i = 0; i < 7; i++) await tick();
  await page.keyboard.up("s");
  await page.keyboard.up("a");
  const contact = await info();
  const gap = Math.hypot(contact.x + 0.9, contact.z + 94.5);
  expect(gap).toBeGreaterThan(0.65);
  expect(gap).toBeLessThan(0.7);
  expect(contact.pedestrians.some((a: { deck: number }) => a.deck === 0)).toBe(
    true,
  );
  await page.reload();
  await ready();
  expect((await info()).x).toBeCloseTo(contact.x, 6);
  expect((await info()).z).toBeCloseTo(contact.z, 6);
  await click("#ride");
  await tick();
  expect((await info()).deck).toBe("train");
  await page.reload();
  await ready();
  expect((await info()).deck).toBe("train");
  await page.screenshot({ path: testInfo.outputPath("car.jpg") });
  // Advance in normal fixed updates through departure.
  for (let i = 0; i < 54; i++) await tick();
  expect((await info()).x).toBeGreaterThan(3);
  await expect(page.locator("#ride")).toContainText("Skip");
  await click("#ride");
  await tick();
  expect((await info()).deck).toBe(1);
  await page.keyboard.down("d");
  await page.keyboard.down("Shift");
  for (let i = 0; i < 15; i++) await tick();
  await page.keyboard.up("d");
  await page.keyboard.up("Shift");
  await click("#ride");
  await tick();
  expect((await info()).z).toBe(-611);
  expect(errors).toEqual([]);
});
