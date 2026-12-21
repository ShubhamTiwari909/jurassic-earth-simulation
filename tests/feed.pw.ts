import { test, expect } from "@playwright/test";
test("feeding bank lands beside the herd and offers shoots", async ({
  page,
}) => {
  await page.goto("/?world=earth&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "Feeding bank" }).click();
  await expect(page.locator("#ride")).toContainText("Feed dinosaur", {
    timeout: 15000,
  });
  await page.keyboard.press("e");
  await expect(page.locator("output")).toContainText("fern shoots", {
    timeout: 15000,
  });
  await expect(page.locator("output")).toContainText("ate your offering", {
    timeout: 45000,
  });
});
