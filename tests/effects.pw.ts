import { test, expect } from "@playwright/test";

// Shader mistakes only show as console errors, so every scene is drawn once
// with bloom, contact shading, reflections and distant shadows switched on.
for (const world of [
  "city",
  "earth",
  "zombie",
  "hunt",
  "race",
  "escape",
  "heat",
])
  test(world + " draws with every effect on", async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    // Late evening, so lamps and headlights are drawn as well.
    await page.addInitScript(() =>
      localStorage.setItem(
        "wb-city",
        JSON.stringify({
          version: 1,
          p: { x: 196, z: -24, yaw: 0.1, pitch: 0, time: 740 },
        }),
      ),
    );
    await page.goto("/?quality=high&world=" + world);
    const go = page.locator("#go");
    await expect(go).toBeEnabled({ timeout: 120000 });
    await go.evaluate((el: HTMLElement) => el.click());
    await page.waitForTimeout(6000);
    if (world === "city" || world === "earth")
      expect(
        await page.evaluate(() => (window as any).diagnostics()),
      ).toMatchObject({ effects: true, lost: false });
    await page.screenshot({
      path: testInfo.outputPath(world + ".jpg"),
      timeout: 60000,
    });
    expect(errors).toEqual([]);
  });
