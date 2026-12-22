import { test, expect } from "@playwright/test";
test("entry, saved movement, landmarks and repeated passage", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // Drive the real render loop explicitly so software WebGL doesn't queue frames between assertions.
  await page.addInitScript(() => {
    let raf: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (f) => raf.push(f);
    let t = 0;
    Object.assign(window, {
      tick: () => {
        t = Math.max(performance.now(), t + 181);
        const q = raf;
        raf = [];
        q.forEach((f) => f(t));
      },
    });
  });
  const info = () => page.evaluate(() => (window as any).diagnostics());
  const tick = () => page.evaluate(() => (window as any).tick());
  const click = (selector: string) =>
    page.evaluate(
      (s) => document.querySelector<HTMLElement>(s)!.click(),
      selector,
    );
  await page.goto("/?quality=low");
  await page.waitForFunction(() => !!(window as any).diagnostics, undefined, {
    polling: 100,
  });
  await click("#city");
  expect((await info()).id).toBe("city");
  await click("#go");
  await page.keyboard.down("w");
  await tick();
  await tick();
  await page.keyboard.up("w");
  const z = (await info()).z;
  expect(z).toBeLessThan(0);
  await page.keyboard.press("m");
  expect((await info()).playing).toBe(false);
  await page.reload();
  await page.waitForFunction(() => !!(window as any).diagnostics, undefined, {
    polling: 100,
  });
  expect((await info()).id).toBe("city");
  expect((await info()).z).toBeCloseTo(z);
  await click("#earth");
  let retained = 0;
  for (let i = 0; i < Number(process.env.TRIPS || 1) * 2; i++) {
    if (i === 0) {
      await click("#go");
      await page.keyboard.press("m");
      await click('#map [data-place="Fern passage"]');
      expect((await info()).z).toBe(-25);
    }
    await page.keyboard.down("Shift");
    await page.keyboard.down(i ? "s" : "w");
    for (let j = 0; j < 12; j++) {
      await tick();
      if ((await info()).id === (i % 2 ? "earth" : "city")) break;
    }
    await page.keyboard.up(i ? "s" : "w");
    await page.keyboard.up("Shift");
    const state = await info();
    console.log(
      i,
      state.id,
      state.z,
      state.geometries,
      state.textures,
      state.calls,
    );
    expect(state.id).toBe(i % 2 ? "earth" : "city");
    expect(state.z).toBe(-27);
    if (i === 1) retained = state.geometries;
    if (i > 1 && i % 2)
      expect(state.geometries).toBeLessThanOrEqual(retained + 3);
  }
  expect(errors).toEqual([]);
});
