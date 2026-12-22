import { test, expect } from "@playwright/test";
test("failed destination preserves the source and allows a walk-in retry", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let time = performance.now();
    let queue: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (f) => queue.push(f);
    Object.assign(window, {
      stepFrame() {
        time = Math.max(time + 184, performance.now() + 184);
        const pending = queue;
        queue = [];
        pending.forEach((fn) => fn(time));
      },
    });
  });
  await page.goto("/?quality=low");
  await page.waitForFunction(() => !!(window as any).diagnostics, undefined, {
    polling: 100,
  });
  const click = (id: string) =>
    page.evaluate((id) => document.querySelector<HTMLElement>(id)!.click(), id);
  await click("#go");
  await page.keyboard.press("m");
  await click('#map [data-place="Fern passage"]');
  // Fail the first city sign texture during preparation and synchronous retry.
  await page.evaluate(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.assign(window, {
      repair: () => (HTMLCanvasElement.prototype.getContext = getContext),
    });
    HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
      apply(target, canvas, args) {
        if (args[0] === "2d") throw Error("Injected city texture failure");
        return Reflect.apply(target, canvas, args);
      },
    });
  });
  async function walk() {
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    const arrived = await page.evaluate(() => {
      const api = window as any;
      for (let j = 0; j < 13; j++) {
        api.stepFrame();
        if (!api.diagnostics().playing || api.diagnostics().id === "city")
          break;
      }
      return api.diagnostics();
    });
    await page.keyboard.up("Shift");
    await page.keyboard.up("w");
    return arrived;
  }
  const failed = await walk();
  expect(failed).toMatchObject({ id: "earth", playing: false, z: -27 });
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("wb-earth")!).p.z,
    ),
  ).toBe(-27);
  await page.evaluate(() => (window as any).repair());
  await click("#go");
  expect(await walk()).toMatchObject({ id: "city", playing: true, z: -27 });
});
