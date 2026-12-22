import { test, expect, type Page } from "@playwright/test";
async function start(page: Page, world: string, pose?: object) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (pose)
    await page.addInitScript(
      ([k, v]) => {
        if (!localStorage.getItem(k)) localStorage.setItem(k, v);
      },
      [
        "wb-" + world,
        JSON.stringify({
          version: 1,
          p: { x: 0, z: 0, yaw: 0, pitch: 0, time: 60, ...pose },
        }),
      ],
    );
  await page.goto("/?quality=low&world=" + world);
  await page.locator("#go").click({ timeout: 60000 });
  return errors;
}
const info = async (page: Page) => {
  // Right after a reload the page is up before the game is.
  await page.waitForFunction(() => !!(window as any).diagnostics);
  return page.evaluate(() => (window as any).diagnostics());
};
test("leaves a moving train, runs on the track and falls to the street", async ({
  page,
}) => {
  const errors = await start(page, "city", {
    x: -2983.59375,
    z: -700,
    rail: 0,
  });
  await expect(page.locator("#stunt")).toContainText("Jump off the train");
  await page.keyboard.press("f");
  await expect
    .poll(async () => (await info(page)).tumbling, { timeout: 20000 })
    .toBe(0);
  const p = await info(page);
  expect(p.rail).toBeUndefined();
  expect(p.feet).toBeCloseTo(13.46, 1);
  await page.reload();
  await expect
    .poll(async () => (await info(page)).feet, { timeout: 60000 })
    .toBeCloseTo(13.46, 1);
  // Face south, off the side of the beam.
  await page.evaluate(() => (document.querySelector("#menu") as any).click());
  await page.locator("#go").click();
  await page.keyboard.down("Shift");
  await page.keyboard.down("d");
  await expect
    .poll(async () => (await info(page)).feet, { timeout: 45000 })
    .toBeLessThan(0.1);
  await page.keyboard.up("d");
  await page.keyboard.up("Shift");
  expect(errors).toEqual([]);
});
test("glides from Skyline Tower and grapples back to a roof", async ({
  page,
}) => {
  const errors = await start(page, "city", {
    x: 133,
    z: 121,
    yaw: 0.6,
    express: { progress: 1, direction: 0 },
  });
  await expect(page.locator("#stunt")).toContainText("Glide off the tower");
  await page.keyboard.press("f");
  await expect
    .poll(async () => (await info(page)).gliding, { timeout: 15000 })
    .toBe(true);
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await info(page)).feet, { timeout: 60000 })
    .toBeLessThan(245);
  await page.keyboard.up("w");
  await page.keyboard.press("f");
  await expect
    .poll(async () => (await info(page)).gliding, { timeout: 15000 })
    .toBe(false);
  // Reopening in mid-air always works above the rooftops.
  await expect(page.locator("#stunt")).toContainText("Open glider");
  await page.keyboard.press("f");
  await expect
    .poll(async () => (await info(page)).gliding, { timeout: 15000 })
    .toBe(true);
  expect(errors).toEqual([]);
});
test("grapples from the street to a roof", async ({ page }) => {
  const errors = await start(page, "city", {
    x: 102,
    z: 48,
    yaw: 0.5,
    pitch: 0.45,
  });
  await expect(page.locator("#hook")).toContainText("Grapple");
  await page.keyboard.press("g");
  await expect(page.locator("output")).toContainText("Reel in");
  await expect(page.locator("#hook")).toContainText("Let go");
  await expect
    .poll(async () => (await info(page)).feet, { timeout: 60000 })
    .toBeGreaterThan(20);
  await expect
    .poll(async () => (await info(page)).grappling, { timeout: 60000 })
    .toBe(false);
  expect((await info(page)).feet).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});
test("lets go of the rope half way and falls free", async ({ page }) => {
  const errors = await start(page, "city", {
    x: 102,
    z: 48,
    yaw: 0.5,
    pitch: 0.45,
  });
  await expect(page.locator("#hook")).toContainText("Grapple");
  await page.keyboard.press("g");
  await expect
    .poll(async () => (await info(page)).feet, { timeout: 60000 })
    .toBeGreaterThan(3);
  await page.keyboard.press("Space");
  await expect
    .poll(async () => (await info(page)).grappling, { timeout: 15000 })
    .toBe(false);
  // Speed from the swing carries on, so the landing may be on a lower roof.
  await expect
    .poll(async () => (await info(page)).airborne, { timeout: 60000 })
    .toBe(false);
  expect((await info(page)).feet).toBeLessThan(40);
  expect(errors).toEqual([]);
});
test("photographs a nest into the field guide and starts a gorge run", async ({
  page,
}) => {
  const errors = await start(page, "earth", {
    x: -5,
    z: 15.5,
    yaw: 0.35,
    pitch: -0.22,
  });
  await page.keyboard.press("p");
  await expect(page.locator("#photo")).toBeVisible();
  const time = (await info(page)).time;
  await page.locator("#photo button", { hasText: "Noir" }).click();
  const download = page.waitForEvent("download");
  await page.locator("#shutter").click();
  expect((await download).suggestedFilename()).toMatch(/\.jpg$/);
  await expect(page.locator("#photo span")).toContainText("Nest");
  expect((await info(page)).time).toBe(time);
  await page.keyboard.press("p");
  await expect(page.locator("#photo")).toBeHidden();
  await page.keyboard.press("m");
  await expect(page.locator("#guide summary")).not.toContainText("0 / 10");
  await page.locator('#map [data-place="Mist gorge"]').click();
  await expect(page.locator("#stunt")).toContainText("Gorge ring run");
  await page.keyboard.press("f");
  await expect(page.locator("output")).toContainText("gold rings");
  await expect
    .poll(async () => (await info(page)).course?.next ?? 0, { timeout: 90000 })
    .toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
