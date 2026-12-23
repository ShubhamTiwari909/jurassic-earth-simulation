import { test, expect } from "@playwright/test";
test("drive, brake, park and switch to a bike", async ({ page }) => {
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  const state = () => page.evaluate(() => (window as any).diagnostics());
  for (const name of ["Solstice GT", "Volt sport bike"]) {
    await page.keyboard.press("m");
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator("#ride")).toContainText("Drive " + name, {
      timeout: 10000,
    });
    await page.keyboard.press("e");
    await expect(page.locator("#gauge")).toContainText(name);
    await page.keyboard.down("w");
    await expect
      .poll(async () => (await state()).velocity, { timeout: 20000 })
      .toBeGreaterThan(3);
    await page.keyboard.up("w");
    await page.keyboard.down("Space");
    await expect
      .poll(async () => (await state()).velocity, { timeout: 20000 })
      .toBe(0);
    await page.keyboard.up("Space");
    expect((await state()).z).toBeLessThan(66.7);
    await page.keyboard.press("e");
    await expect(page.locator("#gauge")).toBeHidden();
  }
});
test("take the extra GT beside the conservatory across unmarked ground and reload", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("wb-city"))
      localStorage.setItem(
        "wb-city",
        JSON.stringify({
          version: 1,
          p: { time: 0, x: 19, z: 0.2, yaw: 0, pitch: 0 },
        }),
      );
  });
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#ride")).toContainText("Drive Solstice GT");
  await page.keyboard.press("e");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => (window as any).diagnostics().z < -10,
    undefined,
    { timeout: 30000 },
  );
  await page.keyboard.up("w");
  await page.keyboard.press("m");
  const read = () => page.evaluate(() => (window as any).diagnostics());
  const before = await read();
  expect(before.vehicleBay).toBeGreaterThan(3);
  await page.reload();
  await page.waitForFunction(() => !!(window as any).diagnostics);
  expect(await read()).toMatchObject({
    vehicle: 0,
    vehicleBay: before.vehicleBay,
    z: before.z,
    x: 19,
  });
});
test("drive and reload in the outer districts beyond the original map", async ({
  page,
}) => {
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  const info = () => page.evaluate(() => (window as any).diagnostics());
  for (const [name, key, dir] of [
    ["West express · GT", "x", 1],
    ["North express · Volt", "z", 1],
  ] as const) {
    await page.keyboard.press("m");
    await page.getByRole("button", { name, exact: true }).click();
    const arrival = await info();
    expect(arrival[key]).toBeLessThan(-3500);
    await expect(page.locator("#ride")).toContainText("Drive");
    await page.keyboard.press("e");
    await page.keyboard.down("w");
    await expect
      .poll(async () => ((await info())[key] - arrival[key]) * dir, {
        timeout: 40000,
      })
      .toBeGreaterThan(15);
    await page.keyboard.up("w");
    await page.keyboard.press("m");
    const parked = await info();
    expect(parked.cells).toBeLessThanOrEqual(25);
    await page.reload();
    await page.waitForFunction(() => !!(window as any).diagnostics);
    expect(await info()).toMatchObject({
      vehicle: parked.vehicle,
      x: parked.x,
      z: parked.z,
    });
    await page.locator("#go").click();
  }
});
test("the menu and the button name the key for city jobs", async ({ page }) => {
  await page.goto("/?world=city&quality=low");
  await expect(page.locator("footer")).toContainText("J · Jobs", {
    timeout: 60000,
  });
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#jobs > button")).toHaveText("J · Jobs");
  await page.keyboard.press("j");
  await expect(page.getByText("City jobs")).toBeVisible();
  // A job says what to do, how far it is and what it pays.
  await page.getByRole("button", { name: "Grocery delivery" }).click();
  const card = page.locator("#jobs section");
  await expect(card).toContainText("Step 1 of 2");
  await expect(card).toContainText("collect the groceries");
  await expect(card).toContainText(/\d+ m · pays 120 cr/);
  // The next step is kept across a reload.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem("wb-career")!);
    localStorage.setItem("wb-career", JSON.stringify({ ...save, step: 1 }));
  });
  // A reload during a visit goes straight back to it.
  await page.reload();
  await expect(card).toContainText("Harbor Apartments", { timeout: 60000 });
});
