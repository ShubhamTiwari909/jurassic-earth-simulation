import { test, expect } from "@playwright/test";

test("idle menus stop drawing and real WebGL context loss preserves a visit", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=low&world=city");
  const info = () => page.evaluate(() => (window as any).diagnostics());
  await page.waitForFunction(() => !!(window as any).diagnostics);
  const tap = async (selector: string) =>
    page.locator(selector).evaluate((el: HTMLElement) => el.click());
  await tap("#go");
  await page.keyboard.press("m");
  await page
    .getByText("Reading room", { exact: true })
    .evaluate((el: HTMLElement) => el.click());
  await page.waitForFunction(() => (window as any).diagnostics().time > 0);
  const before = await info();
  await page.evaluate(() => {
    const gl = document.querySelector("canvas")!.getContext("webgl2")!;
    const ext = gl.getExtension("WEBGL_lose_context");
    if (!ext) throw Error("WEBGL_lose_context unavailable");
    (window as any).restoreGPU = () => ext.restoreContext();
    ext.loseContext();
  });
  await expect(page.locator("main").getByRole("alert")).toContainText("Graphics interrupted");
  await expect(page.locator("#city")).toBeDisabled();
  const paused = await info();
  expect(paused).toMatchObject({
    lost: true,
    playing: false,
    x: before.x,
    z: before.z,
    id: "city",
  });
  await page.evaluate(() => (window as any).restoreGPU());
  await expect(page.locator("output")).toContainText("Graphics restored");
  const recovered = await info();
  expect(recovered.rendered).toBeGreaterThan(paused.rendered);
  await page.waitForTimeout(600);
  expect((await info()).rendered).toBe(recovered.rendered);
  await tap("#go");
  await page.waitForFunction(
    (time) => (window as any).diagnostics().time > time,
    recovered.time,
  );
  expect(await info()).toMatchObject({
    id: "city",
    playing: true,
    x: 33,
    z: -24,
    lost: false,
  });
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.screenshot({ path: testInfo.outputPath("restored.jpg") });
  expect(errors).toEqual([]);
});
