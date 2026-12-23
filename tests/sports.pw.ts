import { expect, test, type Page } from "@playwright/test";

type Sport = {
  kind?: string;
  y: number;
  heading: number;
  speed: number;
  flying: boolean;
  pack: boolean;
  canopy: boolean;
  rings?: number;
  run?: { left: number; score: number };
  left?: { x: number; z: number; down: boolean };
};
const state = (page: Page) =>
  page.evaluate(() => {
    const { x, z, feet, sport, tumbling } = (
      window as unknown as {
        diagnostics(): {
          x: number;
          z: number;
          feet: number;
          tumbling: number;
          sport: Sport;
        };
      }
    ).diagnostics();
    return { x, z, feet, tumbling, ...sport };
  });
async function stand(page: Page, x: number, z: number) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    ([x, z]) =>
      localStorage.setItem(
        "wb-city",
        JSON.stringify({
          version: 1,
          p: { x, z, yaw: 0, pitch: 0, time: 100 },
        }),
      ),
    [x, z],
  );
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  return errors;
}
// Steer with the keys along points of [x, z, speed].
const steer = (page: Page, way: number[][], brake = true) =>
  page.evaluate(
    ([way, brake]) =>
      new Promise<boolean>((done) => {
        const set = (code: string, on: boolean) =>
          window.dispatchEvent(
            new KeyboardEvent(on ? "keydown" : "keyup", { code }),
          );
        let i = 0;
        const id = setInterval(() => {
          const { x, z, sport } = (
            window as unknown as {
              diagnostics(): { x: number; z: number; sport: Sport };
            }
          ).diagnostics();
          const [gx, gz, v] = way[i],
            there = Math.hypot(gx - x, gz - z) < 1.4 && ++i === way.length;
          if (there || !sport.kind) {
            clearInterval(id);
            for (const k of ["KeyA", "KeyD", "KeyS"]) set(k, false);
            return done(there);
          }
          const a = Math.atan2(x - gx, z - gz) - sport.heading,
            off = Math.atan2(Math.sin(a), Math.cos(a));
          set("KeyA", off > 0.12);
          set("KeyD", off < -0.12);
          if (!brake) return;
          set("KeyW", sport.speed < v);
          set("KeyS", sport.speed > v + 1.5);
        }, 16);
      }),
    [way, brake] as const,
  );
const ride = "#ride",
  side = "#stunt";
test("ride a bike over the gap, get off and on again", async ({ page }) => {
  const errors = await stand(page, 38, 25);
  await expect(page.locator(ride)).toContainText("Take a bike");
  await page.keyboard.press("e");
  await expect(page.locator(ride)).toContainText("Start a 60 s run");
  await page.keyboard.press("e");
  expect((await state(page)).run).toMatchObject({ score: 0 });
  expect(
    await steer(page, [
      [37, 25.5, 3],
      [33.5, 28.5, 2.4],
      [35.5, 30, 2.4],
      [38, 30, 9],
      [43.5, 30, 12],
    ]),
  ).toBe(true);
  await expect
    .poll(async () => (await state(page)).y, { intervals: [15] })
    .toBeGreaterThan(1);
  await expect
    .poll(async () => (await state(page)).x, { intervals: [30] })
    .toBeGreaterThan(57);
  await page.keyboard.up("w");
  await page.keyboard.down("s");
  await expect.poll(async () => (await state(page)).speed).toBeLessThan(1);
  await page.keyboard.up("s");
  expect((await state(page)).kind).toBe("bmx");
  await expect(page.locator(side)).toContainText("Get off");
  await page.keyboard.press("f");
  await expect.poll(async () => (await state(page)).kind).toBeUndefined();
  expect((await state(page)).left?.down).toBe(false);
  await expect(page.locator(ride)).toContainText("Get on the bike");
  await page.keyboard.press("e");
  expect((await state(page)).kind).toBe("bmx");
  expect(errors).toEqual([]);
});
test("fly the jetpack and land with it", async ({ page }) => {
  const errors = await stand(page, -29, 27);
  await page.keyboard.press("e");
  await expect(page.locator(ride)).toContainText("Hang up the jetpack");
  await page.keyboard.down("Space");
  await expect
    .poll(async () => (await state(page)).y ?? 0, { timeout: 30000 })
    .toBeGreaterThan(12);
  await page.keyboard.up("Space");
  await page.keyboard.down("s");
  await expect.poll(async () => (await state(page)).z).toBeGreaterThan(36);
  await page.keyboard.up("s");
  await page.keyboard.down("c");
  await expect
    .poll(async () => (await state(page)).kind, { timeout: 30000 })
    .toBeUndefined();
  await page.keyboard.up("c");
  expect((await state(page)).pack).toBe(true);
  await expect.poll(async () => (await state(page)).feet).toBeLessThan(0.05);
  await expect(page.locator(side)).toContainText("Take off the jetpack");
  await page.keyboard.press("f");
  expect((await state(page)).pack).toBe(false);
  expect(errors).toEqual([]);
});
test("skydive from the counter to the ground", async ({ page }) => {
  test.setTimeout(150000);
  const errors = await stand(page, -72, 34);
  await expect(page.locator(ride)).toContainText("Skydive from 800 m");
  await page.keyboard.press("e");
  expect((await state(page)).y).toBeGreaterThan(700);
  await expect(page.locator(side)).toContainText("Open the parachute");
  await expect
    .poll(async () => (await state(page)).canopy, { timeout: 60000 })
    .toBe(true);
  expect((await state(page)).rings).toBeGreaterThan(0);
  const { y } = await state(page);
  expect(y).toBeLessThan(200);
  await steer(page, [[-44, 38, 0]], false);
  await expect
    .poll(async () => (await state(page)).kind, { timeout: 60000 })
    .toBeUndefined();
  await expect(page.locator("output").first()).toContainText("rings");
  await expect.poll(async () => (await state(page)).feet).toBeLessThan(20);
  expect(errors).toEqual([]);
});
test.describe("touch", () => {
  test.use({ hasTouch: true });
  test("holding the button lifts the jetpack", async ({ page }) => {
    const errors = await stand(page, -29, 27);
    // The jets are heard only with sound on.
    await page.keyboard.press("m");
    await page.locator("#audio").click();
    await page.locator("#go").click();
    await page.locator(ride).click();
    const jump = page.locator("#jump");
    await expect(jump).toHaveText("Fly");
    await jump.hover();
    await page.mouse.down();
    await expect
      .poll(async () => (await state(page)).y ?? 0, { timeout: 30000 })
      .toBeGreaterThan(6);
    await expect(jump).toHaveText("Rise");
    // Letting go brings the explorer down again.
    await page.mouse.up();
    await expect
      .poll(async () => (await state(page)).kind, { timeout: 40000 })
      .toBeUndefined();
    expect(errors).toEqual([]);
  });
});
