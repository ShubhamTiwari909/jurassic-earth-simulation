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
  for (const world of ["city", "earth"]) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto("http://localhost:3000/?quality=low&world=" + world);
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
    console.log(world, first);
    await p.waitForFunction(
      (n) => window.diagnostics().frames.length >= n,
      Number(process.env.SAMPLES || 60),
      { timeout: 300000 },
    );
    const { frames, cells, calls, triangles, geometries, textures } =
      await p.evaluate(() => window.diagnostics());
    const sample = frames.slice(2).sort((a, b) => a - b);
    console.log({
      cells,
      calls,
      triangles,
      geometries,
      textures,
      n: sample.length,
      median: sample[Math.floor(sample.length / 2)],
      p95: sample[Math.ceil(sample.length * 0.95) - 1],
    });
    await p.close();
  }
} finally {
  await browser.close();
}
