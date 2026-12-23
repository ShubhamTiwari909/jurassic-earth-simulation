import { test, expect, type Page } from "@playwright/test";
async function open(page: Page, mode: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=low&world=" + mode);
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  return errors;
}
const info = (page: Page) => page.evaluate(() => (window as any).arcade());
test("races from the menu with a chosen car, pauses and restarts", async ({
  page,
}) => {
  await page.goto("/?quality=low");
  await page.locator('#worlds [data-mode="race"]').click();
  await expect(page).toHaveURL(/world=race/);
  const errors = await open(page, "race");
  await page.getByRole("button", { name: "Night", exact: true }).click();
  await page.getByRole("button", { name: "Volt sport bike" }).click();
  await expect(page.locator("#go")).toHaveText("Start", { timeout: 60000 });
  await page.locator("#go").click();
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await info(page)).speed, { timeout: 60000 })
    .toBeGreaterThan(8);
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await expect(page.locator("#go")).toHaveText("Resume");
  const held = await info(page);
  expect(held.x).toBeGreaterThan(350);
  // Three rivals start ahead and drive off on their own.
  expect(held.rivals).toHaveLength(3);
  for (const r of held.rivals) expect(r.speed).toBeGreaterThan(2);
  expect(held.place).toBeGreaterThan(0);
  await expect(page.locator("#vitals")).toContainText(/\d(st|nd|rd|th) of 4/);
  await page.waitForTimeout(700);
  expect((await info(page)).x).toBe(held.x);
  await page.locator("#newRun").click();
  await expect
    .poll(async () => (await info(page)).x, { timeout: 20000 })
    .toBe(350);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Solo" }).click();
  await page.getByRole("button", { name: "Zephyr wedge" }).click();
  await expect(page.locator("#go")).toHaveText("Start", { timeout: 60000 });
  await page.locator("#go").click();
  await expect
    .poll(async () => (await info(page)).rivals.length, { timeout: 20000 })
    .toBe(0);
  await expect(page.locator("#vitals")).not.toContainText("of 4");
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await info(page)).speed, { timeout: 60000 })
    .toBeGreaterThan(8);
  await page.keyboard.up("w");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Night", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});
test("lava ends an escape when the rider stops", async ({ page }) => {
  const errors = await open(page, "escape");
  await page.getByRole("button", { name: "Stegosaurus" }).click();
  await expect(page.locator("#go")).toHaveText("Start", { timeout: 60000 });
  await page.locator("#go").click();
  await expect
    .poll(async () => (await info(page)).speed, { timeout: 30000 })
    .toBeGreaterThan(4);
  await page.keyboard.down("s");
  await expect(page.locator("#go")).toHaveText("Play again", {
    timeout: 200000,
  });
  await expect(page.locator("#results")).toContainText("% of the way");
  await page.getByRole("button", { name: "Back to exploration" }).click();
  await expect(page.locator("#worlds")).toBeVisible({ timeout: 60000 });
  expect(errors).toEqual([]);
});
test("keeps the raptor hunt apart from the zombie run", async ({ page }) => {
  const errors = await open(page, "hunt");
  await expect(page.locator("h1")).toContainText("Survival");
  await page.locator("#go").click();
  await expect(page.locator("#vitals")).toContainText("28 left");
  await page.keyboard.press("Escape");
  const saved = await page.evaluate(() => [
    localStorage.getItem("wb-hunt"),
    localStorage.getItem("wb-run"),
  ]);
  expect(saved[0]).toBeTruthy();
  expect(saved[1]).toBeNull();
  await page.reload();
  await expect(page.locator("#go")).toHaveText("Resume wave 1", {
    timeout: 60000,
  });
  expect(errors).toEqual([]);
});
test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 740, height: 360 } });
  test("Start stays on a short screen and a retired mode opens exploration", async ({
    page,
  }) => {
    const errors = await open(page, "race");
    await expect(page.locator("#go")).toBeInViewport({ ratio: 1 });
    await page.goto("/?quality=low&world=surf");
    await expect(page.locator('#worlds [data-mode="race"]')).toBeVisible();
    await expect(page.locator('#worlds [data-mode="surf"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
test("starts a drift event in a painted car and a knockout", async ({
  page,
}) => {
  const errors = await open(page, "race");
  await page.getByRole("button", { name: "Drift", exact: true }).click();
  await page.getByRole("button", { name: "Hot pink" }).click();
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#vitals")).toContainText("Bronze at 1200");
  await expect(page.locator("#vitals")).toContainText("90 s");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Knockout" }).click();
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#vitals")).toContainText("of 4");
  await expect(page.locator("#vitals")).toContainText("/ 3");
  await page.keyboard.press("Escape");
  // Both choices are kept for the next visit.
  await page.reload();
  for (const name of ["Knockout", "Hot pink"])
    await expect(page.getByRole("button", { name })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  expect(errors).toEqual([]);
});
