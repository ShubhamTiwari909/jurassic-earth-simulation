import { test, expect } from "@playwright/test";
test.use({ hasTouch: true, viewport: { width: 740, height: 390 } });
test("mounted contact, voluntary sparring and withdrawal with touch controls", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "wb-earth",
      JSON.stringify({
        version: 1,
        p: {
          time: 20,
          x: 1850,
          z: -657,
          pitch: -0.17,
          yaw: 0,
          mount: 15,
          friends: { 15: { x: 1850, z: -657, trust: 3, fed: 10, stay: false } },
        },
      }),
    ),
  );
  await page.goto("/?world=earth&quality=low");
  await page.locator("#go").tap({ timeout: 60000 });
  await page.keyboard.down("w");
  await page.waitForFunction(
    () =>
      (window as unknown as { diagnostics: () => { z: number } }).diagnostics()
        .z < -659.35,
  );
  await page.keyboard.up("w");
  const ride = page.locator("#ride");
  await expect(ride).toContainText("Spar with Tundra");
  await ride.tap();
  await expect(page.locator("output")).toContainText("Tundra 100");
  await ride.tap();
  await expect(page.locator("output")).toContainText("Tundra 80", {
    timeout: 15000,
  });
  await page.locator("#jump").tap();
  await page.locator("#mount").tap();
  await expect(page.locator("#jump")).toBeHidden();
  await expect(page.locator("#mount")).toContainText("Ride Frost");
});
