import { test, expect } from "@playwright/test";
test("third mode starts independently and fires at the street target", async ({
  page,
}) => {
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#survivalSound").click();
  await expect(page.locator("#survivalSound")).toHaveText("Sound off");
  await page.locator("#survivalSound").click();
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.down("f");
  await expect(page.locator("#vitals")).toContainText("1 kills", {
    timeout: 30000,
  });
  await page.keyboard.up("f");
  await page.keyboard.press("m");
  await expect(page.locator("#go")).toHaveText("Resume");
});
test("collect rockets, shoot and cycle back", async ({ page }) => {
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.down("d");
  await expect(page.locator("#ride")).toContainText("Rocket launcher +5", {
    timeout: 30000,
  });
  await page.keyboard.up("d");
  await page.keyboard.press("e");
  const hud = page.locator("#vitals");
  await expect(hud).toContainText("× 5");
  await page.keyboard.down("f");
  await expect(hud).toContainText("× 4");
  await page.keyboard.up("f");
  await page.keyboard.press("q");
  await expect(hud).toContainText("Pistol");
});

import { outbreak } from "../src/outbreak";
import { grass } from "../src/wilds";
import { bench, door, pad } from "../src/haven";
test("WASD moves the survivor after leaving an angled wreck", async ({
  page,
}) => {
  const g = outbreak(() => 0.5);
  Object.assign(g.player, { x: -3, z: 9 });
  g.use();
  Object.assign(g.car!, { yaw: Math.PI / 4, hull: 0 });
  g.steer(0.02, 0, 0, false);
  const { x, z } = g.car!;
  await page.addInitScript(
    (raw) => localStorage.setItem("wb-run", raw),
    g.snapshot(Math.PI / 4, 0),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#ride")).toContainText("Exit car");
  await page.keyboard.press("e");
  await expect(page.locator("#vitals")).toContainText("Pistol");
  await page.keyboard.down("d");
  await expect(page.locator("#ride")).toBeHidden({ timeout: 20000 });
  await page.keyboard.up("d");
  await page.keyboard.press("m");
  await expect(page.locator("#go")).toHaveText("Resume");
  const pos = await page.evaluate(
    () => JSON.parse(localStorage.getItem("wb-run")!).player,
  );
  expect(Math.hypot(pos.x - x, pos.z - z)).toBeGreaterThan(3.5);
});
test("the blood setting starts mild, cycles and is remembered", async ({
  page,
}) => {
  await page.goto("/?world=zombie&quality=low");
  const blood = page.locator("#blood");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await expect(blood).toHaveText("Blood: Mild");
  await blood.click();
  await expect(blood).toHaveText("Blood: Full");
  await blood.click();
  await expect(blood).toHaveText("Blood: Off");
  await page.reload();
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  await expect(blood).toHaveText("Blood: Off");
  await page.goto("/?world=hunt&quality=low");
  await expect(page.locator("#survivalSound")).toBeVisible();
  await expect(blood).toHaveCount(0);
});
test("a kill leaves a body on the lowest quality", async ({ page }) => {
  await page.goto("/?world=zombie&quality=low");
  const go = page.locator("#go"),
    vitals = page.locator("#vitals");
  await go.click({ timeout: 60000 });
  await expect(vitals).toHaveAttribute("data-fallen", "0");
  await page.keyboard.down("f");
  await expect(vitals).toContainText(/[1-9]\d* kills/, { timeout: 40000 });
  await page.keyboard.up("f");
  await expect(vitals).not.toHaveAttribute("data-fallen", "0");
});
test("simple bodies stand in when the models cannot load", async ({ page }) => {
  await page.route("**/*.glb", (r) => r.abort());
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#vitals")).toHaveAttribute(
    "data-bodies",
    "simple",
  );
  await page.unroute("**/*.glb");
  await page.reload();
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#vitals")).toHaveAttribute(
    "data-bodies",
    "recorded",
  );
});
test("climb a fire escape, jump and crouch", async ({ page }) => {
  const g = outbreak(() => 0.5),
    ladder = g.ladders.find((l) => l.loose && l.x === -8.5)!;
  g.enemies.splice(0, g.enemies.length, { x: 80, z: 0, kind: 1, hp: 80 });
  Object.assign(g.player, { ...ladder.foot });
  await page.addInitScript(
    (raw) => localStorage.setItem("wb-run", raw),
    g.snapshot(Math.PI / 2, 0),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#ride")).toContainText("Climb up");
  await page.keyboard.press("e");
  await page.keyboard.down("w");
  await expect(page.locator("#vitals")).toContainText("4 m up", {
    timeout: 40000,
  });
  await page.keyboard.up("w");
  await page.keyboard.press("c");
  await page.keyboard.press("m");
  await expect(page.locator("#go")).toHaveText("Resume");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("wb-run")!),
  );
  expect(saved.version).toBe(3);
  expect(saved.player.y).toBeGreaterThan(3.4);
});
test("magazines empty, reload and the blade swings", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const g = outbreak(() => 0.5);
  g.enemies.splice(0, g.enemies.length, { x: 80, z: 0, kind: 1, hp: 80 });
  g.player.gun = 3;
  await page.addInitScript(
    (raw) => localStorage.setItem("wb-run", raw),
    g.snapshot(0, 0),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  const hud = page.locator("#vitals");
  await expect(hud).toContainText("Marksman 5 / ∞");
  await page.mouse.move(400, 250);
  await page.mouse.down({ button: "right" });
  await expect(page.locator("#scope")).toBeVisible({ timeout: 20000 });
  await page.mouse.down();
  await expect(hud).toContainText("Marksman 4 / ∞", { timeout: 20000 });
  await page.mouse.up();
  await page.mouse.up({ button: "right" });
  await expect(page.locator("#scope")).toBeHidden({ timeout: 20000 });
  await page.keyboard.press("v");
  await page.waitForTimeout(3000);
  await page.keyboard.press("r");
  await expect(hud).toContainText("Marksman reloading", { timeout: 20000 });
  await expect(hud).toContainText("Marksman 5 / ∞", { timeout: 40000 });
  expect(errors).toEqual([]);
});
test("sail a boat, swim and lower the bridge", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const g = outbreak(() => 0.5),
    boat = g.boats[0];
  g.enemies.splice(0, g.enemies.length, { x: 270, z: 80, kind: 1, hp: 1e6 });
  Object.assign(g.player, { x: 349.4, z: boat.z, gun: 1 });
  // Already pointing across the river.
  Object.assign(boat, { x: 356, yaw: -Math.PI / 2 });
  g.player.x = 349.9;
  const quayside = g.snapshot(-Math.PI / 2, 0);
  Object.assign(g.player, { x: 452.6, z: 4.6, y: 6.2 });
  g.lift.winch = 2;
  const winch = g.snapshot(-Math.PI / 2, 0);
  const load = async (raw: string) => {
    await page.goto("/?world=zombie&quality=low");
    await page.evaluate((raw) => {
      // Leaving the page would save the current run over this one.
      window.addEventListener("pagehide", () =>
        localStorage.setItem("wb-run", raw),
      );
    }, raw);
    await page.reload();
    await page.locator("#go").click({ timeout: 60000 });
  };
  const hud = page.locator("#vitals"),
    action = page.locator("#ride");
  await load(quayside);
  await expect(action).toContainText("Take boat");
  await page.keyboard.press("e");
  await expect(action).toContainText("Leave boat");
  await page.keyboard.down("w");
  await page.waitForTimeout(9000);
  await page.keyboard.up("w");
  await page.keyboard.press("e");
  await expect(hud).toContainText("Swimming, pistol only", { timeout: 20000 });
  await expect(hud).toContainText("Pistol");
  await load(winch);
  await expect(hud).toContainText("Bridge lowering");
  await expect(hud).not.toContainText("Bridge lowering", { timeout: 40000 });
  await expect(action).toContainText("Blow up the span");
  expect(errors).toEqual([]);
});
test("hide in the jungle on the far shore and climb a vine", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const g = outbreak(() => 0.5),
    vine = g.wild!.ladders[0];
  g.enemies.splice(0, g.enemies.length, { x: 700, z: 0, kind: 1, hp: 80 });
  Object.assign(g.player, vine.foot);
  const climb = g.snapshot(Math.PI, 0);
  let spot = { x: 0, z: 0 };
  for (let x = 660; x < 760 && !spot.x; x += 2)
    for (let z = 60; z < 200; z += 2)
      if (grass(x, z) && grass(x + 1, z) && grass(x, z + 1)) spot = { x, z };
  Object.assign(g.player, spot, { y: 0 });
  Object.assign(g.enemies[0], { x: spot.x + 60, z: spot.z });
  const hide = g.snapshot(0, 0);
  const load = async (raw: string) => {
    await page.goto("/?world=zombie&quality=low");
    await page.evaluate((raw) => {
      window.addEventListener("pagehide", () =>
        localStorage.setItem("wb-run", raw),
      );
    }, raw);
    await page.reload();
    await page.locator("#go").click({ timeout: 60000 });
  };
  const hud = page.locator("#vitals");
  await load(hide);
  await page.keyboard.press("c");
  await expect(hud).toContainText("HIDDEN", { timeout: 30000 });
  await page.keyboard.press("c");
  await expect(hud).not.toContainText("HIDDEN", { timeout: 30000 });
  await load(climb);
  await expect(page.locator("#ride")).toContainText("Climb up");
  await page.keyboard.press("e");
  await page.keyboard.down("w");
  await expect(hud).toContainText(/([5-9]|1\d) m up/, { timeout: 40000 });
  await page.keyboard.up("w");
  expect(errors).toEqual([]);
});
test("take the metro stairs, hide in the dark and start a generator", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("hader"))
      errors.push(m.text());
  });
  const g = outbreak(() => 0.5),
    motor = g.deep!.motors[1];
  g.enemies.splice(0, g.enemies.length, { x: -200, z: 100, kind: 1, hp: 80 });
  // At the top of the stairs, facing down them.
  Object.assign(g.player, { x: 7, z: -107, y: 0 });
  const above = g.snapshot(-Math.PI / 2, -0.2);
  Object.assign(g.player, { x: motor.x + 1.2, z: motor.z, y: motor.y });
  const inside = g.snapshot(0, 0);
  const load = async (raw: string) => {
    await page.goto("/?world=zombie&quality=low");
    await page.evaluate((raw) => {
      window.addEventListener("pagehide", () =>
        localStorage.setItem("wb-run", raw),
      );
    }, raw);
    await page.reload();
    await page.locator("#go").click({ timeout: 60000 });
  };
  const hud = page.locator("#vitals"),
    flares = page.locator("#flare");
  await load(above);
  await expect(flares).toContainText("Flare 2");
  await page.keyboard.down("w");
  await expect(hud).toContainText("8 m below", { timeout: 40000 });
  await page.keyboard.up("w");
  await page.keyboard.press("l");
  await page.keyboard.press("c");
  await expect(hud).toContainText("HIDDEN", { timeout: 30000 });
  await page.keyboard.press("g");
  await expect(flares).toContainText("Flare 1");
  await load(inside);
  await expect(page.locator("#ride")).toContainText("Start generator");
  await page.keyboard.press("e");
  await expect(hud).toContainText("SIREN", { timeout: 20000 });
  await expect(page.locator("#ride")).toBeHidden();
  expect(errors).toEqual([]);
});
test("fortify the safe house and leave by helicopter", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const g = outbreak(() => 0.5),
    home = g.home!;
  g.enemies.splice(0, g.enemies.length, { x: -200, z: 100, kind: 1, hp: 80 });
  g.player.scrap = 20;
  Object.assign(g.player, bench);
  const work = g.snapshot(0, 0);
  Object.assign(g.player, { x: door.x + 2, z: door.z });
  const gate = g.snapshot(0, 0);
  for (const p of home.pieces) p.found = true;
  Object.assign(home.state, { stage: "board", held: 60 });
  Object.assign(g.player, { x: pad.x, z: pad.z + 4 });
  const last = g.snapshot(0, 0);
  const load = async (raw: string) => {
    await page.goto("/?world=zombie&quality=low");
    await page.evaluate((raw) => {
      window.addEventListener("pagehide", () =>
        localStorage.setItem("wb-run", raw),
      );
    }, raw);
    await page.reload();
    await page.locator("#go").click({ timeout: 60000 });
  };
  const act = page.locator("#ride");
  await load(work);
  await expect(page.locator("#goal")).toContainText("Radio parts 0/4");
  await expect(act).toContainText("Upgrade Pistol to 1");
  await page.keyboard.press("e");
  await expect(act).toContainText("Upgrade Pistol to 2");
  await expect(page.locator("#workbench")).toContainText("12 scrap");
  await load(gate);
  await expect(act).toContainText("Close gate");
  await page.keyboard.press("e");
  await expect(act).toContainText("Open gate");
  await load(last);
  await expect(act).toContainText("Board the helicopter");
  await page.keyboard.press("e");
  await expect(page.locator("#ending")).toContainText("You made it out");
  await expect(page.locator("#go")).toHaveText("Keep surviving");
  await page.locator("#go").click();
  await expect(page.locator("main")).toBeHidden();
  expect(errors).toEqual([]);
});
test("choose a harder run, stay unseen and throw a bottle", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?world=zombie&quality=low");
  const survivor = page.locator("#runSurvivor");
  await expect(survivor).toBeVisible({ timeout: 60000 });
  await survivor.click();
  await expect(survivor).toHaveAttribute("aria-pressed", "true");
  await page.locator("#go").click({ timeout: 60000 });
  const hud = page.locator("#vitals"),
    hand = page.locator("#flare");
  await expect(hud).toContainText("60 left");
  await expect(hud).toContainText(/ [12]?\d hunting/);
  await expect(hand).toContainText("Flare 2");
  await page.keyboard.press("h");
  await expect(hand).toContainText("Bottle 3");
  await page.keyboard.press("g");
  await expect(hand).toContainText("Bottle 2");
  await page.locator("#swap").evaluate((b: HTMLElement) => b.click());
  await expect(hand).toContainText("Radio 2");
  await page.keyboard.press("Escape");
  await expect(page.locator("#runs")).toBeHidden();
  expect(errors).toEqual([]);
});
test("play the daily run with a dog, a turret and a roof gun", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const game = outbreak(() => 0.5);
  game.choose(false, "2026-12-23");
  game.enemies.splice(0, game.enemies.length, {
    x: -200,
    z: 0,
    y: 0,
    kind: 0,
    hp: 80,
    calm: true,
  });
  const { dog } = game.pal!;
  Object.assign(game.player, { x: dog.x - 1.5, y: 0, z: dog.z, scrap: 20 });
  game.cars[0].fit = 7;
  await page.goto("/?world=zombie&quality=low");
  const daily = page.locator("#runDaily");
  await expect(daily).toBeVisible({ timeout: 60000 });
  await daily.click();
  await expect(daily).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#daily")).toContainText("Your best 0");
  await page.evaluate(
    (run) => localStorage.setItem("wb-run", run),
    game.snapshot(0, 0),
  );
  await page.reload();
  await page.locator("#go").click({ timeout: 60000 });
  const ride = page.locator("#ride");
  await expect(ride).toContainText("Befriend Biscuit");
  await page.keyboard.press("e");
  await expect(page.locator(".unlock")).toContainText("Good dog");
  const build = page.locator("#trap");
  await expect(build).toContainText("Trap 3");
  await page.keyboard.press("y");
  await expect(build).toContainText("Nails 2");
  await page.locator("#plan").evaluate((b: HTMLElement) => b.click());
  await expect(build).toContainText("Turret 9");
  await page.keyboard.press("t");
  await expect(page.locator("#workbench span")).toHaveText("11 scrap");
  await page.keyboard.press("Escape");
  await expect(page.locator("#daily")).toContainText("Daily run 2026-12-23");
  await expect(page.locator("#daily")).toContainText("Score 0");
  expect(errors).toEqual([]);
});

test("a chain of kills levels up and a card picks a perk", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const game = outbreak(() => 0.5);
  game.enemies.splice(
    0,
    game.enemies.length,
    ...Array.from({ length: 9 }, (_, i) => ({
      x: 0,
      z: -7 - i,
      y: 0,
      kind: 0,
      hp: 5,
    })),
    { x: -200, z: 0, y: 0, kind: 0, hp: 80, calm: true },
  );
  await page.addInitScript(
    (run) => {
      if (!localStorage.getItem("wb-run")) localStorage.setItem("wb-run", run);
    },
    game.snapshot(0, 0),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await page.keyboard.down("f");
  const cards = page.locator("#cards button");
  await expect(cards).toHaveCount(3, { timeout: 30000 });
  await expect(page.locator("#chain")).toBeVisible();
  await page.keyboard.up("f");
  const name = await cards.nth(1).locator("strong").textContent();
  await page.keyboard.press("2");
  await expect(page.locator("#owned")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.locator("#owned")).toContainText(name!);
  await expect(page.locator("#owned")).toContainText("points");
  expect(errors).toEqual([]);
});

test("contracts, the locker and the report of a run", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem("wb-career"))
      localStorage.setItem(
        "wb-career",
        JSON.stringify({ tags: 150, earned: 150 }),
      );
  });
  await page.goto("/?world=zombie&quality=low");
  await expect(page.locator("#go")).toBeEnabled({ timeout: 60000 });
  const career = page.locator("#career");
  await expect(career.locator(".job")).toHaveCount(3);
  await expect(career.locator(".rank")).toContainText("Survivor");
  await career.getByText("Locker").click();
  await expect(career.locator('[data-item="gold"]')).toBeDisabled();
  await career.locator('[data-item="carbine"]').click();
  await expect(career.locator('[data-item="carbine"]')).toContainText("In use");
  await expect(career.locator(".rank")).toContainText("80 tags");
  await page.locator("#go").click();
  await expect(page.locator("#vitals")).toContainText("Carbine");
  await page.keyboard.press("Escape");
  await expect(career.locator(".report")).toHaveCount(0);
  // A run that ends brings a report.
  const game = outbreak(() => 0.5);
  game.player.hp = 1;
  game.rise.kill(40);
  Object.assign(game.rise.state, { points: 2000 });
  game.enemies.splice(
    0,
    game.enemies.length,
    ...Array.from({ length: 6 }, (_, i) => ({
      x: 0.6 * Math.sin(i),
      z: 0.6 * Math.cos(i),
      y: 0,
      kind: 0,
      hp: 900,
    })),
  );
  await page.evaluate(
    (run) => {
      addEventListener("pagehide", () => localStorage.setItem("wb-run", run));
    },
    game.snapshot(0, 0),
  );
  await page.reload();
  await page.locator("#go").click({ timeout: 60000 });
  await expect(career.locator(".report")).toContainText("Fell in wave 1", {
    timeout: 20000,
  });
  await expect(career.locator(".report")).toContainText("2000 · Your best");
  await expect(career.locator(".rank")).toContainText("90 tags");
  expect(errors).toEqual([]);
});

test("a supply drop lands and can be collected", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const game = outbreak(() => 0.5);
  Object.assign(game.player, { hp: 40 });
  game.enemies.splice(
    0,
    game.enemies.length,
    ...Array.from({ length: 16 }, (_, i) => ({
      x: 85,
      z: i,
      y: 0,
      kind: 0,
      hp: 80,
      calm: true,
    })),
  );
  Object.assign(game.show!.state, {
    now: "drop",
    left: 71.5,
    age: 8.5,
    x: 0,
    y: 0,
    z: 0,
  });
  await page.addInitScript(
    (run) => {
      if (!localStorage.getItem("wb-run")) localStorage.setItem("wb-run", run);
    },
    game.snapshot(0, 0),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  const banner = page.locator("#live");
  await expect(banner).toContainText("Supply drop");
  await expect(banner).toContainText("Supplies collected", { timeout: 30000 });
  await expect(page.locator("#vitals")).toContainText("♥ 80");
  await expect(banner).toBeHidden({ timeout: 20000 });
  expect(errors).toEqual([]);
});

test("a T. rex comes through a rift and a raptor can be ridden", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const game = outbreak(() => 0.5);
  game.player.elapsed = 125;
  game.enemies.splice(
    0,
    game.enemies.length,
    ...Array.from({ length: 16 }, (_, i) => ({
      x: 85,
      z: i,
      y: 0,
      kind: 0,
      hp: 80,
      calm: true,
    })),
  );
  Object.assign(game.show!.state, {
    now: "rift",
    left: 88,
    age: 2,
    x: 0,
    y: 0,
    z: -40,
  });
  game.fauna!.befriend({ x: 0.5, y: 0, z: -1 });
  await page.addInitScript(
    (run) => {
      if (!localStorage.getItem("wb-run")) localStorage.setItem("wb-run", run);
    },
    game.snapshot(0, 0),
  );
  await page.goto("/?world=zombie&quality=low");
  await page.locator("#go").click({ timeout: 60000 });
  await expect(page.locator("#live")).toContainText("A rift opens");
  await expect(page.getByText("Ride raptor")).toBeVisible();
  await page.keyboard.press("e");
  await expect(page.getByText("Leave raptor")).toBeVisible();
  // A contract of the day may be done in the same moment and go first.
  await expect(page.locator(".unlock")).toContainText("Raptor rider", {
    timeout: 15000,
  });
  await page.waitForTimeout(3500);
  await page.keyboard.press("Escape");
  // Nothing of the run may cover the menu.
  await expect(page.locator("#outbreak main")).toBeVisible();
  for (const id of ["#goal", "#rise", "#live"])
    await expect(page.locator(id)).toBeHidden();
  const run = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("wb-run")!),
  );
  expect(run.wild.raptor.riding).toBe(true);
  expect(run.wild.rex.hp).toBeGreaterThan(1000);
  expect(errors).toEqual([]);
});
