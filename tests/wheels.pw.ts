import { expect, test, type Page } from "@playwright/test";

type State = {
  x: number;
  z: number;
  radio?: string;
  hop: number;
  kits: Record<number, { coat: number; glow: number; hop: boolean }>;
  shift?: {
    goal: { x: number; z: number };
    phase: string;
    done: number;
    earned: number;
  };
  city: { game?: string; score?: number };
};
const state = (page: Page) =>
  page.evaluate(() => {
    const d = (window as unknown as { diagnostics(): State }).diagnostics();
    const { x, z, radio, hop, kits, shift, city } = d;
    return {
      x,
      z,
      radio,
      hop,
      kits,
      city,
      shift: shift && {
        goal: shift.goal,
        phase: shift.phase,
        done: shift.done,
        earned: shift.earned,
      },
    };
  });
const cash = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem("wb-jobs")!).cash as number,
  );
async function sit(
  page: Page,
  vehicle: number,
  [x, z, yaw]: number[],
  kits?: object,
) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    ([p, kits]) => {
      if (localStorage.getItem("wb-jobs")) return;
      localStorage.setItem(
        "wb-jobs",
        JSON.stringify({
          version: 1,
          cash: 200,
          owned: [false, false],
          job: -1,
          step: 0,
        }),
      );
      localStorage.setItem("wb-city", JSON.stringify({ version: 1, p }));
      if (kits)
        localStorage.setItem("wb-tuning", JSON.stringify({ version: 1, kits }));
    },
    [
      { x, z, yaw, pitch: 0, time: 100, vehicle, trafficVehicle: true },
      kits,
    ] as const,
  );
  await page.goto("/?world=city&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  return errors;
}
test("paint a car and fit hydraulics in the tune bay", async ({ page }) => {
  const errors = await sit(page, 0, [-133, 64.4, 0]);
  await expect(page.locator("#ride")).toContainText("Tune this car");
  await page.keyboard.press("e");
  const card = page.locator("#pastime");
  await card.getByRole("button", { name: /^Mint/ }).click();
  await card.getByRole("button", { name: /^Fit hydraulics/ }).click();
  await expect(card).toContainText("You have 90 cr");
  await expect(card.getByRole("button", { name: /^Mint/ })).toContainText("On");
  // Going back to the factory paint costs nothing, and neither does returning.
  await card.getByRole("button", { name: /^Factory/ }).click();
  await card.getByRole("button", { name: /^Mint/ }).click();
  await expect(card).toContainText("You have 90 cr");
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await page.keyboard.press("h");
  await expect.poll(async () => (await state(page)).hop).toBeGreaterThan(0);
  await expect.poll(async () => (await state(page)).hop).toBe(0);
  await page.reload();
  await expect(page.locator("#hop")).toBeVisible({ timeout: 60000 });
  expect((await state(page)).kits[0]).toMatchObject({ coat: 4, hop: true });
  // The card also lets the driver out.
  await page.keyboard.press("e");
  await card.getByRole("button", { name: "Get out of the car" }).click();
  await expect(page.locator("#ride")).toContainText("Drive Solstice GT");
  expect(errors).toEqual([]);
});
test("bounce to the beat", async ({ page }) => {
  const errors = await sit(page, 0, [-133, 64.4, 0], {
    0: { coat: 0, glow: 1, hop: true, owned: ["g1"] },
  });
  await page.keyboard.press("e");
  await page.getByRole("button", { name: /^Bounce contest/ }).click();
  await expect.poll(async () => (await state(page)).city.game).toBe("bounce");
  const from = await state(page);
  let highest = 0;
  await expect
    .poll(
      async () => {
        for (const k of ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"])
          await page.keyboard.press(k);
        const now = await state(page);
        highest = Math.max(highest, now.hop);
        return now.city.score;
      },
      { timeout: 90000 },
    )
    .toBeGreaterThan(0);
  expect(highest).toBeGreaterThan(0);
  // The arrows do not drive the car away.
  const now = await state(page);
  expect(Math.hypot(now.x - from.x, now.z - from.z)).toBeLessThan(0.1);
  await page.getByRole("button", { name: /Leave/ }).click();
  expect(errors).toEqual([]);
});
test("the radio plays only with sound on and keeps its station", async ({
  page,
}) => {
  const errors = await sit(page, 1, [-150, 104.5, 1.57]);
  const dial = page.locator("#radio");
  await expect(dial).toContainText("Radio: off");
  await page.keyboard.press("b");
  await expect(page.locator("output").first()).toContainText("Switch on Sound");
  await page.keyboard.press("Escape");
  await expect(dial).toBeHidden();
  await page.locator("#audio").click();
  await page.locator("#go").click();
  await expect(dial).toContainText("Pulsar FM");
  expect((await state(page)).radio).toBe("Pulsar FM");
  await page.keyboard.press("b");
  await expect(dial).toContainText("Neon Coast");
  await page.keyboard.press("e");
  await expect(dial).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("wb-radio"))).toBe("1");
  expect(errors).toEqual([]);
});
// Start shifts until the first stop is the wanted one.
async function begin(page: Page, name: string, goal: { x: number; z: number }) {
  await page.keyboard.press("j");
  await expect
    .poll(() => page.evaluate(() => !document.pointerLockElement))
    .toBe(true);
  await page.evaluate(
    ([name, goal]) => {
      const press = (text: string) =>
        [...document.querySelectorAll<HTMLElement>("#jobs button")]
          .find((b) => b.textContent!.startsWith(text))!
          .click();
      const random = Math.random;
      for (let r = 0; r < 1; r += 0.004) {
        Math.random = () => r;
        press(name);
        const at = (window as unknown as { diagnostics(): State }).diagnostics()
          .shift!.goal;
        if (at.x === goal.x && at.z === goal.z) break;
        press("J · Jobs");
        press("End the");
      }
      Math.random = random;
    },
    [name, goal] as const,
  );
}
const first = { x: 167, z: -109.4 };
test("a rider gets into the cab", async ({ page }) => {
  const errors = await sit(page, 7, [118, -104.6, -Math.PI / 2]);
  await expect(page.locator("#gauge")).toBeVisible();
  await begin(page, "Taxi shift", first);
  const card = page.locator("#jobs section");
  await expect(card).toContainText("A rider is waving");
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await state(page)).x, {
      timeout: 60000,
      intervals: [40],
    })
    .toBeGreaterThan(148);
  await page.keyboard.up("w");
  await page.keyboard.down("Space");
  await expect
    .poll(async () => (await state(page)).shift?.phase, { timeout: 60000 })
    .toBe("carry");
  await page.keyboard.up("Space");
  await expect(card).toContainText("s left");
  // Ending early keeps what was earned, here nothing.
  await page.keyboard.press("j");
  await page.getByRole("button", { name: "End the taxi shift" }).click();
  await page.keyboard.press("j");
  await expect(card).toContainText("Taxi shift over · 0 fares");
  expect(await cash(page)).toBe(200);
  expect(errors).toEqual([]);
});
test("a parcel is thrown from the motorcycle", async ({ page }) => {
  const errors = await sit(page, 2, [70, -104.6, -Math.PI / 2]);
  await expect(page.locator("#gauge")).toBeVisible();
  await begin(page, "Courier round", first);
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await state(page)).shift?.done, { timeout: 60000 })
    .toBe(1);
  await page.keyboard.up("w");
  await expect(page.locator("#jobs section")).toContainText("Delivered");
  expect(await cash(page)).toBe(212);
  expect(errors).toEqual([]);
});
