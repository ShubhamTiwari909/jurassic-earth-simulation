import { test, expect } from "@playwright/test";
import { activity } from "../src/eruption";
import { caldera } from "../src/geo";
test.use({ screenshot: "on", viewport: { width: 780, height: 440 } });
for (const crater of [false, true]) {
  test(
    crater
      ? "lava burns and rescues the player with bonds intact"
      : "tremors precede an eruption at the safe lookout",
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      const seed = 11,
        start = 10 - activity(10, seed).age;
      const p = {
        x: caldera.x + (crater ? 0 : caldera.lookout),
        z: caldera.z,
        time: start + (crater ? 2 : -3.6),
        pitch: 0.44,
        yaw: Math.PI / 2,
        bond: { trust: 3, fed: 0, x: -90, z: -36, stay: true },
      };
      await page.addInitScript(
        ({ p, seed }) => {
          localStorage.setItem("wb-ember-seed", String(seed));
          localStorage.setItem("wb-earth", JSON.stringify({ version: 1, p }));
        },
        { p, seed },
      );
      await page.goto("/?world=earth&quality=low");
      await page.locator("#audio").click({ timeout: 60000 });
      await expect(page.locator("#audio")).toHaveText("Sound on");
      await page.locator("#go").click({ timeout: 60000 });
      const state = () => page.evaluate(() => (window as any).diagnostics());
      const message = page.locator("output");
      await expect(message).toContainText(crater ? "Lava burns" : "Tremors", {
        timeout: 15000,
      });
      if (crater) {
        expect((await state()).health).toBeLessThan(100);
        await expect(message).toContainText("Rescued", { timeout: 60000 });
        const q = await state();
        expect(q.x).toBe(caldera.x + caldera.lookout);
        expect(q.health).toBeUndefined();
        expect(q.bond.trust).toBe(3);
      } else {
        await expect(message).toContainText("erupting", { timeout: 60000 });
        await expect
          .poll(async () => (await state()).volcano.power)
          .toBeGreaterThan(0.4);
        expect((await state()).health).toBeUndefined();
      }
      expect(errors).toEqual([]);
    },
  );
}
