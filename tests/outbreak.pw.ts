import { test, expect } from "@playwright/test";
test("third mode starts independently and fires at the street target", async ({
  page,
}) => {
  await page.goto("/?world=zombie");
  await page.locator("#survivalSound").click();
  await expect(page.locator("#survivalSound")).toHaveText("Sound off");
  await page.locator("#survivalSound").click();
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.down("Space");
  await expect(page.locator("#vitals")).toContainText("1 kills", {
    timeout: 30000,
  });
  await page.keyboard.up("Space");
  await page.keyboard.press("m");
  await expect(page.locator("#go")).toHaveText("Resume");
});
test("collect rockets, shoot and cycle back", async ({ page }) => {
  await page.goto("/?world=zombie");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.down("d");
  await expect(page.locator("#ride")).toContainText("Rocket launcher +5", {
    timeout: 30000,
  });
  await page.keyboard.up("d");
  await page.keyboard.press("e");
  const hud = page.locator("#vitals");
  await expect(hud).toContainText("× 5");
  await page.keyboard.down("Space");
  await expect(hud).toContainText("× 4");
  await page.keyboard.up("Space");
  await page.keyboard.press("q");
  await expect(hud).toContainText("Pistol");
});
