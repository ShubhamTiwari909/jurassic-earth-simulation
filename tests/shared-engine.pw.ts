import { test, expect } from "@playwright/test";
import { outbreak } from "../src/outbreak";
test("mounted explorers stay visible on land and in flight", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "wb-earth",
      JSON.stringify({
        version: 1,
        p: {
          time: 20,
          x: 0,
          z: 0,
          pitch: -0.17,
          yaw: 0,
          mount: 1,
          friends: { 1: { x: 0, z: 0, trust: 3, fed: 10, stay: false } },
        },
      }),
    ),
  );
  await page.goto("/?world=earth&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  const visible = () =>
    page.evaluate(
      () =>
        (
          window as unknown as { diagnostics: () => { avatarVisible: boolean } }
        ).diagnostics().avatarVisible,
    );
  await expect.poll(visible, { timeout: 30000 }).toBe(true);
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "High fern downs" }).click();
  await expect.poll(visible).toBe(false);
  await page.keyboard.press("r");
  await expect(page.locator("#mount")).toContainText("Land");
  await expect.poll(visible).toBe(true);
});
test("Dead Streets restores a storm", async ({ page }) => {
  const g = outbreak();
  g.player.elapsed = 335;
  await page.addInitScript(
    (raw) => localStorage.setItem("wb-run", raw),
    g.snapshot(0, 0),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#vitals")).toHaveAttribute(
    "data-weather",
    /Thunderstorm|Rain/,
  );
});
