import { test, expect } from "@playwright/test";
test("bond, ride, fly, dive and reload", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?world=earth&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  async function travel(name: string) {
    await page.keyboard.press("m");
    await page
      .getByRole("button", { name, exact: true })
      .click({ timeout: 30000 });
  }
  await travel("Amber prairie");
  for (let i = 0; i < 3; i++) {
    await expect(page.locator("#ride")).toContainText("Offer shoots", {
      timeout: 90000,
    });
    await page.keyboard.press("e");
    await expect(page.locator("#ride")).toContainText(
      i === 2 ? "Stay here" : "eating",
      { timeout: 15000 },
    );
  }
  await page.keyboard.press("r");
  await expect(page.locator("#mount")).toContainText("Dismount");
  await page.keyboard.press("r");
  await travel("High fern downs");
  await expect(page.locator("#mount")).toContainText("Fly pterosaur");
  await page.keyboard.press("r");
  await expect(page.locator("#mount")).toContainText("Land");
  await page.keyboard.press("r");
  await travel("Blue Reach");
  await expect(page.locator("#ride")).toContainText("Dive");
  await page.keyboard.press("e");
  await expect(page.locator("#ride")).toContainText("Surface");
  await page.reload();
  await expect(page.locator("#ride")).toContainText("Surface", {
    timeout: 60000,
  });
  await page.keyboard.press("e");
  await expect(page.locator("#ride")).toContainText("Dive");
  expect(errors).toEqual([]);
});
test("save defenses and resume a run", async ({ page }) => {
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.press("b");
  await expect(page.locator("#workbench")).toContainText("4 scrap", {
    timeout: 15000,
  });
  await page.keyboard.press("m");
  await expect(page.locator(".awards")).toContainText("Fortified");
  await page.reload();
  await expect(page.locator("#go")).toHaveText("Resume wave 1", {
    timeout: 60000,
  });
  await page.locator("#go").click();
  await expect(page.locator("#workbench")).toContainText("4 scrap");
});
test("bond with Ember at River bend and resume riding", async ({ page }) => {
  await page.goto("/?world=earth&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  for (let i = 0; i < 3; i++) {
    await expect(page.locator("#ride")).toContainText(
      "Ember · Stegosaurus " + i + "/3",
      { timeout: 90000 },
    );
    await page.keyboard.press("e");
  }
  await expect(page.locator("#mount")).toContainText("Ride Ember", {
    timeout: 15000,
  });
  await page.keyboard.press("r");
  await expect(page.locator("#mount")).toContainText("Dismount");
  await page.reload();
  await expect(page.locator("#mount")).toContainText("Dismount", {
    timeout: 15000,
  });
  await page.keyboard.press("r");
  await expect(page.locator("#mount")).toContainText("Ride Ember");
});
