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
  await page.locator('#modes [data-mode="race"]').click();
  await expect(page).toHaveURL(/world=race/);
  const errors = await open(page, "race");
  await page.getByRole("button", { name: "Night" }).click();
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
  await expect(page.locator("#go")).toHaveText("Start", { timeout: 60000 });
  await page.locator("#go").click();
  await expect
    .poll(async () => (await info(page)).rivals.length, { timeout: 20000 })
    .toBe(0);
  await expect(page.locator("#vitals")).not.toContainText("of 4");
  await page.reload();
  await expect(page.getByRole("button", { name: "Night" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(errors).toEqual([]);
});
test("surfs across the tracks until the lives run out", async ({ page }) => {
  const errors = await open(page, "surf");
  await page.locator("#go").click();
  await page.keyboard.press("a");
  await expect.poll(async () => (await info(page)).lane).toBe(-1);
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await info(page)).lane).toBe(0);
  await page.keyboard.press("w");
  await expect
    .poll(async () => (await info(page)).height, { timeout: 20000 })
    .toBeGreaterThan(0.2);
  await expect(page.locator("#results h2")).toContainText("metres", {
    timeout: 200000,
  });
  await expect(page.locator("#go")).toHaveText("Play again");
  expect(
    await page.evaluate(() => localStorage.getItem("wb-best-surf")),
  ).toBeTruthy();
  await page.locator("#go").click();
  await expect.poll(async () => (await info(page)).lives).toBe(3);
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
  await expect(page.locator("#tabs")).toBeVisible({ timeout: 60000 });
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
  test("swipes change track and Start stays on a short screen", async ({
    page,
  }) => {
    const errors = await open(page, "surf");
    await expect(page.locator("#go")).toBeInViewport({ ratio: 1 });
    await page.locator("#go").tap();
    const swipe = (dx: number, dy: number) =>
      page.evaluate(
        ([dx, dy]) => {
          const canvas = document.querySelector("canvas")!;
          canvas.setPointerCapture = () => {};
          const send = (type: string, x: number, y: number) =>
            canvas.dispatchEvent(
              new PointerEvent(type, {
                pointerId: 9,
                pointerType: "touch",
                clientX: x,
                clientY: y,
                bubbles: true,
              }),
            );
          send("pointerdown", 400, 180);
          for (let i = 1; i <= 4; i++)
            send("pointermove", 400 + (dx * i) / 4, 180 + (dy * i) / 4);
          send("pointerup", 400 + dx, 180 + dy);
        },
        [dx, dy],
      );
    await swipe(90, 5);
    await expect.poll(async () => (await info(page)).lane).toBe(1);
    await swipe(-90, 0);
    await expect.poll(async () => (await info(page)).lane).toBe(0);
    expect(errors).toEqual([]);
  });
});
