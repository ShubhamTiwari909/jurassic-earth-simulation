import { test, expect } from "@playwright/test";
test("third mode starts independently and fires at the street target", async ({
  page,
}) => {
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#survivalSound").click();
  await expect(page.locator("#survivalSound")).toHaveText("Sound off");
  await page.locator("#survivalSound").click();
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.down("Space");
  await expect(page.locator("#vitals")).toContainText("1 kills", {
    timeout: 30000,
  });
  await page.keyboard.up("Space");
  await page.keyboard.press("m");
  await expect(page.locator("#go")).toHaveText("Resume");
});
test("collect rockets, shoot and cycle back", async ({ page }) => {
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.down("d");
  await expect(page.locator("#ride")).toContainText("Rocket launcher +5", {
    timeout: 30000,
  });
  await page.keyboard.up("d");
  await page.keyboard.press("e");
  const hud = page.locator("#vitals");
  await expect(hud).toContainText("× 5");
  await page.keyboard.down("Space");
  await expect(hud).toContainText("× 4");
  await page.keyboard.up("Space");
  await page.keyboard.press("q");
  await expect(hud).toContainText("Pistol");
});

import { outbreak } from "../src/outbreak";
test("WASD moves the survivor after leaving an angled wreck", async ({
  page,
}) => {
  const g = outbreak(() => 0.5);
  Object.assign(g.player, { x: -3, z: 9 });
  g.use();
  Object.assign(g.car!, { yaw: Math.PI / 4, hull: 0 });
  g.steer(0.02, 0, 0, false);
  const { x, z } = g.car!;
  await page.addInitScript(
    (raw) => localStorage.setItem("wb-run", raw),
    g.snapshot(Math.PI / 4, 0),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#ride")).toContainText("Exit car");
  await page.keyboard.press("e");
  await expect(page.locator("#vitals")).toContainText("Pistol");
  await page.keyboard.down("d");
  await expect(page.locator("#ride")).toBeHidden({ timeout: 20000 });
  await page.keyboard.up("d");
  await page.keyboard.press("m");
  await expect(page.locator("#go")).toHaveText("Resume");
  const pos = await page.evaluate(
    () => JSON.parse(localStorage.getItem("wb-run")!).player,
  );
  expect(Math.hypot(pos.x - x, pos.z - z)).toBeGreaterThan(3.5);
});
test("simple bodies stand in when the models cannot load", async ({ page }) => {
  await page.route("**/*.glb", (r) => r.abort());
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#vitals")).toHaveAttribute(
    "data-bodies",
    "simple",
  );
  await page.unroute("**/*.glb");
  await page.reload();
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#vitals")).toHaveAttribute(
    "data-bodies",
    "recorded",
  );
});
