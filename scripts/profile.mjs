// Run with npm run dev in a separate terminal.
import { chromium } from "playwright";
import { existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const samples = Math.min(240, Math.max(4, Number(process.env.SAMPLES) || 60));
  for (const world of ["city", "earth"]) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto(
      "http://localhost:3000/?fixedQuality&quality=" +
        (process.env.QUALITY || "low") +
        "&world=" +
        world,
    );
    await p.waitForFunction(() => !!window.diagnostics);
    const first = await p.evaluate(() => {
      document.querySelector("#go").click();
      const gl = document.querySelector("canvas").getContext("webgl2");
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        ms: performance.now(),
        device: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown",
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      };
    });
    if (process.env.WALK) await p.keyboard.down("w");
    await p.waitForFunction(
      (n) => window.diagnostics().frames.length >= n,
      samples,
      { timeout: 300000 },
    );
    const { frames, cells, calls, triangles, geometries, textures } =
      await p.evaluate(() => window.diagnostics());
    const sample = frames.slice(2).sort((a, b) => a - b);
    console.log(
      JSON.stringify({
        world,
        ...first,
        cells,
        calls,
        triangles,
        geometries,
        textures,
        n: sample.length,
        median: sample[Math.floor(sample.length / 2)],
        stalls: sample.filter((ms) => ms > 100).length,
        p99: sample[Math.ceil(sample.length * 0.99) - 1],
        p95: sample[Math.ceil(sample.length * 0.95) - 1],
      }),
    );
    await p.close();
  }
} finally {
  await browser.close();
}
