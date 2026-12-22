import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 700, height: 410 } });
test("drift under power, catch the slide and silence the motor", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/?world=city&quality=low&fixedQuality");
  await page.locator("#audio").click({ timeout: 90000 });
  await page.locator("#go").click();
  await page.keyboard.press("m");
  await page
    .getByRole("button", { name: "Solstice GT", exact: true })
    .click({ timeout: 30000 });
  await expect(page.locator("#ride")).toContainText("Drive", {
    timeout: 20000,
  });
  await page.keyboard.press("e");
  // Hold the camera mid-slide, even on a slow software renderer.
  await page.evaluate(async () => {
    const original = window.requestAnimationFrame.bind(window);
    let pending: FrameRequestCallback[] = [],
      now = performance.now();
    window.requestAnimationFrame = (cb) => pending.push(cb);
    await new Promise((resolve) => original(resolve));
    Object.assign(window, {
      tick() {
        const queue = pending;
        pending = [];
        now = Math.max(now + 160, performance.now());
        queue.forEach((cb) => cb(now));
        return (window as any).diagnostics();
      },
      resumeFrames() {
        window.requestAnimationFrame = original;
        pending.forEach((cb) => original(cb));
      },
    });
  });
  const tick = () => page.evaluate(() => (window as any).tick());
  await page.keyboard.down("n");
  for (let i = 0; i < 6; i++) await tick();
  await page.keyboard.up("n");
  await page.keyboard.down("w");
  await page.keyboard.down("d");
  await page.keyboard.down("Space");
  await tick();
  await tick();
  const sliding = await tick();
  expect(sliding.skid).toBeGreaterThan(0.25);
  expect(sliding.velocity).toBeGreaterThan(7);
  await page.screenshot({ path: info.outputPath("slide.jpg") });
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  expect((await tick()).skid).toBe(0);
  await page.evaluate(() => (window as any).resumeFrames());
  await page.keyboard.up("Space");
  await page.keyboard.press("m");
  await page.locator("#audio").click();
  await expect(page.locator("#audio")).toHaveText("Sound off");
  expect(errors).toEqual([]);
});
