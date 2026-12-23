import { expect, test, type Page } from "@playwright/test";

type State = {
  open: boolean;
  game?: string;
  score?: number;
  over?: boolean;
  gun?: number;
  gallery?: { score: number; boards: { at: number; v: number; y: number }[] };
  dash?: { got: boolean[]; list: { name: string; u: number; v: number }[] };
  people: number;
  life: { wear: { hat: number }; owned: string[]; arms: number };
};
const look = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as { diagnostics(): { city: State; x: number } }
      ).diagnostics().city,
  );
const spot = (page: Page) =>
  page.evaluate(() => {
    const { x, z } = (
      window as unknown as { diagnostics(): { x: number; z: number } }
    ).diagnostics();
    return { x, z };
  });
async function walk(page: Page, key: string, there: () => Promise<boolean>) {
  await page.keyboard.down(key);
  await expect.poll(there, { timeout: 60000, intervals: [60] }).toBe(true);
  await page.keyboard.up(key);
}
async function visit(page: Page, x: number, z: number, cash = 100) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    ([x, z, cash]) => {
      if (localStorage.getItem("wb-jobs")) return;
      localStorage.setItem(
        "wb-jobs",
        JSON.stringify({
          version: 1,
          cash,
          owned: [false, false],
          job: -1,
          step: 0,
        }),
      );
      localStorage.setItem(
        "wb-city",
        JSON.stringify({
          version: 1,
          p: { x, z, yaw: 0, pitch: 0, time: 100 },
        }),
      );
    },
    [x, z, cash],
  );
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  return errors;
}

test("try on, buy and keep a hat", async ({ page }) => {
  const errors = await visit(page, -73.5, 61.4);
  await expect(page.locator("#ride")).toContainText("Try on clothes");
  await page.keyboard.press("e");
  const card = page.locator("#pastime");
  await expect(card).toContainText("You have 100 cr");
  await card.getByRole("button", { name: "Hats" }).click();
  await card.getByRole("button", { name: /^Sun hat/ }).click();
  // Trying on is free and is not kept.
  expect((await look(page)).life.wear.hat).toBe(0);
  await card.getByRole("button", { name: /^Buy Sun hat/ }).click();
  await expect(card).toContainText("You have 80 cr");
  // Escape closes the shop, not the game.
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(page.locator("#ride")).toContainText("Try on clothes");
  await page.reload();
  await expect(page.locator("#ride")).toContainText("Try on clothes", {
    timeout: 60000,
  });
  const { life } = await look(page);
  expect(life.wear.hat).toBe(3);
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("wb-jobs")!).cash,
    ),
  ).toBe(80);
  expect(errors).toEqual([]);
});

test("train in the gym without walking away", async ({ page }) => {
  const errors = await visit(page, 62.4, 63);
  await expect(page.locator("#ride")).toContainText("Bench press");
  await page.keyboard.press("e");
  await expect.poll(async () => (await look(page)).game).toBe("press");
  const at = await spot(page);
  // Space only pushes the bar now, and W does not walk away.
  await page.keyboard.down("w");
  await expect
    .poll(
      async () => {
        await page.keyboard.press("Space");
        return (await look(page)).over;
      },
      { timeout: 120000 },
    )
    .toBe(true);
  await page.keyboard.up("w");
  await expect(page.locator("#pastime .result")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator("#pastime")).toBeHidden();
  const now = await spot(page);
  expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeLessThan(0.3);
  expect((await look(page)).life.arms).toBeGreaterThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("dance with sound on and leave again", async ({ page }) => {
  const errors = await visit(page, 167, 66);
  await page.keyboard.press("Escape");
  await page.locator("#audio").click();
  await page.locator("#go").click();
  await expect(page.locator("#ride")).toContainText("Dance");
  await page.keyboard.press("e");
  await expect.poll(async () => (await look(page)).game).toBe("dance");
  // The song needs at least one step to count.
  await expect
    .poll(
      async () => {
        for (const k of ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"])
          await page.keyboard.press(k);
        return (await look(page)).score;
      },
      { timeout: 90000 },
    )
    .toBeGreaterThan(0);
  expect((await look(page)).people).toBeGreaterThan(3);
  await page.getByRole("button", { name: /Leave/ }).click();
  await expect(page.locator("#pastime")).toBeHidden();
  expect(errors).toEqual([]);
});

test("shoot at the range, and hand the gun back at the door", async ({
  page,
}) => {
  const errors = await visit(page, -227, 73.4, 50);
  await expect(page.locator("#ride")).toContainText("Longshot counter");
  await page.keyboard.press("e");
  const card = page.locator("#pastime");
  await expect(card.getByRole("button", { name: /^Marksman/ })).toBeDisabled();
  await card.getByRole("button", { name: /^Carbine/ }).click();
  await expect(card).toBeHidden();
  expect((await look(page)).gun).toBe(1);
  await expect(page.locator("#tally")).toContainText("Carbine · 30");
  // Nobody fires towards the counter.
  await page.keyboard.press("f");
  await expect(page.locator("output").first()).toContainText(
    "only from a lane",
  );
  await expect(page.locator("#tally")).toContainText("Carbine · 30");
  // West to the middle of the hall, then south through the door.
  await walk(page, "a", async () => (await spot(page)).x < -232.4);
  await walk(page, "s", async () => (await look(page)).gun === undefined);
  await expect(page.locator("output").first()).toContainText("handed the gun");
  expect((await spot(page)).z).toBeGreaterThan(77);
  await expect(page.locator("#tally")).toBeHidden();
  expect(errors).toEqual([]);
});

test("a timed round ends with a score", async ({ page }) => {
  test.slow();
  const errors = await visit(page, -233, 69.2);
  await expect(page.locator("#ride")).toContainText("Take the pistol");
  await page.keyboard.press("e");
  await expect(page.locator("#ride")).toContainText("30 second round");
  await page.keyboard.press("e");
  await expect(page.locator("#tally")).toContainText("points");
  await page.keyboard.down("f");
  await expect
    .poll(async () => (await look(page)).gallery, { timeout: 120000 })
    .toBeUndefined();
  await page.keyboard.up("f");
  await expect(page.locator("output").first()).toContainText("targets");
  await expect(page.locator("#tally")).toContainText("Pistol");
  expect(errors).toEqual([]);
});

test("the trolley dash starts at the till and ends at the door", async ({
  page,
}) => {
  const errors = await visit(page, 38.6, 73);
  await expect(page.locator("#ride")).toContainText("dash");
  await page.keyboard.press("e");
  await expect(page.locator("#tally")).toContainText(" s · ");
  const { list } = (await look(page)).dash!;
  expect(list.length).toBeGreaterThan(3);
  // Out into the street ends it.
  await walk(page, "a", async () => (await spot(page)).x < 33.4);
  await walk(page, "s", async () => !(await look(page)).dash);
  expect(errors).toEqual([]);
});

test("shoot in Star Swarm on an arcade cabinet", async ({ page }) => {
  const errors = await visit(page, 224.5, 62.5);
  await expect(page.locator("#ride")).toContainText("Star Swarm");
  await page.keyboard.press("e");
  await expect(page.locator("#pastime canvas")).toBeVisible();
  await page.keyboard.down("Space");
  await expect
    .poll(async () => (await look(page)).score, { timeout: 60000 })
    .toBeGreaterThan(0);
  await page.keyboard.up("Space");
  await page.keyboard.press("Escape");
  await expect(page.locator("#pastime")).toBeHidden();
  await expect(page.locator("#ride")).toContainText("Star Swarm");
  expect(errors).toEqual([]);
});
