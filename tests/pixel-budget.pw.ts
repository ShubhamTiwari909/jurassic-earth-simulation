import { expect, test } from "@playwright/test";
test.use({
  viewport: { width: 1366, height: 1024 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
});
test("caps a tablet drawing buffer without shrinking the controls", async ({
  page,
}) => {
  await page.goto("/?world=city&quality=medium");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 90000 });
  const size = await page
    .locator("canvas")
    .first()
    .evaluate((el: HTMLCanvasElement) => [
      el.width * el.height,
      el.clientWidth,
      el.clientHeight,
    ]);
  expect(size[0]).toBeLessThanOrEqual(1100000);
  expect(size[0]).toBeGreaterThan(1095000);
  expect(size.slice(1)).toEqual([1366, 1024]);
});
