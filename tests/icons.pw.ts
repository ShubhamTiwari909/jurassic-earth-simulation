import { test, expect } from "@playwright/test";
test("browser tabs and home screens get an icon", async ({ page, request }) => {
  await page.goto("/?quality=low");
  for (const [selector, type] of [
    ['link[rel="icon"][sizes="any"][type="image/svg+xml"]', /^image\/svg\+xml/],
    [
      'link[rel="icon"][href*="favicon.ico"]',
      /^image\/(x-icon|vnd.microsoft.icon)/,
    ],
    ['link[rel="apple-touch-icon"]', /^image\/png/],
  ] as const) {
    const href = await page.locator(selector).getAttribute("href");
    const reply = await request.get(href!);
    expect(reply.status()).toBe(200);
    expect(reply.headers()["content-type"]).toMatch(type);
  }
});
