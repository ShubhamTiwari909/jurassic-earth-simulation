import { test, expect } from "@playwright/test";

// A graphics card may give a pixel no valid value: a highlight overflows or a
// shader leaves its range at an edge. Glow used to spread one such pixel into
// black boxes across the screen. Plant some in the light under each street lamp.
for (const [name, bits] of [
  ["overflowing", "0x7f800000u"],
  ["undefined", "0x7fc00000u"],
])
  test(
    "glow does not spread " + name + " pixels",
    async ({ page }, testInfo) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await page.addInitScript((bits) => {
        const { prototype } = WebGL2RenderingContext,
          source = prototype.shaderSource;
        prototype.shaderSource = function (shader, text) {
          // Only the lamp pools use this falloff.
          if (text.includes(".34*pow(")) {
            (window as any).planted = true;
            text = text.replace(
              /\}\s*$/,
              `if(length(at)<.12)gl_FragColor=vec4(uintBitsToFloat(${bits}));}`,
            );
          }
          source.call(this, shader, text);
        };
        localStorage.setItem(
          "wb-city",
          JSON.stringify({
            version: 1,
            p: { x: 196, z: -24, yaw: 0.1, pitch: -0.1, time: 740 },
          }),
        );
      }, bits);
      await page.setViewportSize({ width: 640, height: 360 });
      await page.goto("/?quality=high&world=city");
      const go = page.locator("#go");
      await expect(go).toBeEnabled({ timeout: 120000 });
      await go.evaluate((el: HTMLElement) => el.click());
      await page.waitForTimeout(5000);
      expect(await page.evaluate(() => (window as any).planted)).toBe(true);
      const shot = await page.screenshot({
        path: testInfo.outputPath("glow.png"),
        timeout: 60000,
      });
      // Share of the picture that is exactly black or exactly white.
      const lost = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = "data:image/png;base64," + data;
        await image.decode();
        const c = document.createElement("canvas");
        c.width = image.width;
        c.height = image.height;
        const g = c.getContext("2d")!;
        g.drawImage(image, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) {
          const sum = d[i] + d[i + 1] + d[i + 2];
          if (sum < 6 || sum > 759) n++;
        }
        return (n * 4) / d.length;
      }, shot.toString("base64"));
      expect(lost).toBeLessThan(0.02);
      expect(errors).toEqual([]);
    },
  );
