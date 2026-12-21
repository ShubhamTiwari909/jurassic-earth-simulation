import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.pw.ts",
  timeout: 420000,
  workers: 1,
  webServer: {
    command: process.env.PRODUCTION
      ? "npm start -- --port 5182"
      : "npm run dev -- --port 5182",
    url: "http://localhost:5182",
  },
  use: {
    baseURL: "http://localhost:5182",
    viewport: { width: 480, height: 300 },
    reducedMotion: "reduce",
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
      args: ["--enable-unsafe-swiftshader"],
    },
  },
});
