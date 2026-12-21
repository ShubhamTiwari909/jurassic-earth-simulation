import { test, expect } from "@playwright/test";
test("enter the café on foot, stop at the counter, reload and return outside", async ({
  page,
}) => {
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
  await landmark("Sol Café");
  const walk = async (key: string, n: number) => {
    await page.keyboard.down("Shift");
    await page.keyboard.down(key);
    for (let i = 0; i < n; i++) await tick();
    await page.keyboard.up(key);
    await page.keyboard.up("Shift");
  };
  await walk("w", 42);
  const stopped = (await info()).z;
  expect(stopped).toBeGreaterThan(-36.9);
  expect(stopped).toBeLessThan(-36.8);
  await walk("w", 3);
  // Contact resolution converges within a few nanometers.
  expect((await info()).z).toBeCloseTo(stopped, 7);
  await page.reload();
  await ready();
  expect((await info()).z).toBeCloseTo(stopped);
  await walk("s", 26);
  expect((await info()).z).toBeGreaterThan(-23);
  await page.keyboard.press("m");
  await landmark("Tide Gallery");
  await walk("d", 7);
  // A planter sits in front of the window. Step around it before
  // testing the glazing so we exercise both obstacles.
  await tick(); // brake before turning toward the planter
  await walk("w", 3);
  expect((await info()).z).toBeGreaterThan(-12.25);
  await walk("a", 2);
  await tick();
  await walk("w", 21);
  expect((await info()).z).toBeGreaterThan(-22.6);
  expect((await info()).z).toBeLessThan(-22.4);
  await page.keyboard.press("m");
  await click("#earth");
  for (const name of ["River watch", "Herd meadow"]) {
    await landmark(name);
    await tick();
    expect((await info()).x).toEqual(name === "River watch" ? 10 : -16);
    await page.keyboard.press("m");
  }
  expect(errors).toEqual([]);
});
