import { expect, test } from "@playwright/test";
import { outbreak } from "../src/outbreak";

function edge(x: number, z: number) {
  const game = outbreak(() => 0.5);
  game.enemies.splice(1);
  Object.assign(game.enemies[0], { x: 200, z: 0, calm: true });
  Object.assign(game.player, { x, z, y: 0, elapsed: 20 });
  return game.snapshot(Math.PI / 2, 0);
}
test("the end of the map says so and shows a wall with detail", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    (s) => {
      localStorage.setItem("wb-run", s);
    },
    edge(-333, 60),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.down("w");
  await expect(page.locator("#vitals")).toContainText("End of the map");
  await page.waitForTimeout(1500);
  // Contrast across the wall, away from the text and the weapon.
  const picture = await page.screenshot({
    clip: { x: 10, y: 112, width: 210, height: 130 },
  });
  const contrast = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const c = document.createElement("canvas");
    c.width = image.width;
    c.height = image.height;
    const g = c.getContext("2d")!;
    g.drawImage(image, 0, 0);
    const { data: p } = g.getImageData(0, 0, c.width, c.height),
      tones: number[] = [];
    for (let i = 0; i < p.length; i += 4)
      tones.push((p[i] + p[i + 1] + p[i + 2]) / 3);
    const mean = tones.reduce((a, b) => a + b) / tones.length;
    return Math.sqrt(
      tones.reduce((a, b) => a + (b - mean) ** 2, 0) / tones.length,
    );
  }, picture.toString("base64"));
  // The old plain wall came to 0.4, this one to between 12 and 21.
  expect(contrast).toBeGreaterThan(5);
  await page.keyboard.up("w");
  // Walking away clears the notice.
  await page.keyboard.down("s");
  await expect(page.locator("#vitals")).not.toContainText("End of the map", {
    timeout: 20000,
  });
  await page.keyboard.up("s");
  expect(errors).toEqual([]);
});

for (const world of ["zombie", "race"])
  test(
    "a lost graphics card pauses and recovers in " + world,
    async ({ page }) => {
      await page.addInitScript(
        ([key, s]) => {
          if (!sessionStorage.getItem("once")) localStorage.setItem(key, s);
          sessionStorage.setItem("once", "1");
        },
        ["wb-run", edge(-320, 60)],
      );
      await page.goto("/?world=" + world + "&quality=low");
      await page.locator("#go").click({ timeout: 60000 });
      await expect(page.locator("aside")).toBeVisible({ timeout: 60000 });
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        const gl = document.querySelector("canvas")!.getContext("webgl2")!,
          card = gl.getExtension("WEBGL_lose_context")!;
        Object.assign(window, { card });
        card.loseContext();
      });
      await expect(page.locator(".trouble")).toContainText("graphics card");
      await expect(page.locator("#go")).toHaveText("Reload");
      // The page loads anew as soon as the graphics return.
      const fresh = page.waitForEvent("load");
      await page.evaluate(() =>
        (
          window as unknown as { card: WEBGL_lose_context }
        ).card.restoreContext(),
      );
      await fresh;
      await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
      await expect(page.locator(".trouble")).toHaveCount(0);
      if (world === "zombie")
        await expect(page.locator("#go")).toContainText("Resume wave");
    },
  );
