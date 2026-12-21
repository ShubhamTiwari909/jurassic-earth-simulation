import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
test("mobile stick, simultaneous drag, rotation, active reload and per-world reset", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    let frames: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (f) => frames.push(f);
    let now = 0;
    Object.assign(window, {
      advance: () => {
        now = Math.max(performance.now() + 190, now + 190);
        const q = frames;
        frames = [];
        q.forEach((f) => f(now));
      },
    });
  });
  const info = () => page.evaluate(() => (window as any).diagnostics());
  const tick = () => page.evaluate(() => (window as any).advance());
  const ready = () =>
    page.waitForFunction(() => !!(window as any).diagnostics, undefined, {
      polling: 100,
    });
  const tap = async (selector: string) => {
    const box = await page.locator(selector).boundingBox();
    if (!box) throw Error("Missing " + selector);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  await page.goto("/?world=earth");
  await ready();
  await expect(page.locator("#quality")).toHaveText("Low");
  await page.screenshot({ path: testInfo.outputPath("portrait.jpg") });
  await tap("#city");
  await tap("#go");
  await expect(page.locator("#walk")).toBeVisible();
  await tap("#jump");
  await tick();
  expect((await info()).feet).toBeGreaterThan(0.4);
  for (let i = 0; i < 5; i++) await tick();
  expect((await info()).feet).toBeCloseTo(0, 2);
  const cdp = await page.context().newCDPSession(page);
  const pad = (await page.locator("#walk").boundingBox())!;
  const x = pad.x + pad.width / 2,
    y = pad.y + pad.height / 2;
  const dispatch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    touchPoints: { x: number; y: number; id: number }[],
  ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await dispatch("touchStart", [{ x, y, id: 1 }]);
  await dispatch("touchStart", [
    { x, y, id: 1 },
    { x: 300, y: 420, id: 2 },
  ]);
  await dispatch("touchMove", [
    { x, y: y - 38, id: 1 },
    { x: 235, y: 385, id: 2 },
  ]);
  await tick();
  await tick();
  await dispatch("touchEnd", []);
  await tick();
  const before = await info();
  expect(before.z).toBeLessThan(-0.2);
  expect(before.yaw).toBeGreaterThan(0.1);
  expect(before.pitch).toBeGreaterThan(0.05);
  await page.reload();
  await ready();
  const after = await info();
  expect(after.id).toBe("city");
  expect(after.playing).toBe(true);
  for (const k of ["x", "z", "yaw", "pitch", "time"])
    expect(after[k]).toBeCloseTo(before[k], 5);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () => document.querySelector("canvas")?.clientWidth === 844,
    undefined,
    { polling: 100, timeout: 10000 },
  );
  await tick();
  await page.screenshot({ path: testInfo.outputPath("landscape.jpg") });
  await tap("#menu");
  await page
    .locator("#reset-position")
    .evaluate((el: HTMLElement) => el.click());
  expect((await info()).z).toBe(0);
  expect((await info()).time).toBeGreaterThan(0);
  await page.reload();
  await ready();
  expect((await info()).z).toBe(0);
  await tap("#earth");
  await page
    .locator("#map button")
    .getByText("Mist gorge")
    .evaluate((el: HTMLElement) => el.click());
  const earth = await info();
  expect(earth.z).toBe(800);
  await page.reload();
  await ready();
  expect((await info()).z).toBe(800);
  expect((await info()).id).toBe("earth");
  expect(errors).toEqual([]);
});
