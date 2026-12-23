import { expect, it, vi } from "vitest";
import { best, dice, rules, score, seedOf, today, valid } from "./daily";
import {
  builds,
  crossbow,
  fittings,
  flamer,
  outbreak,
  weapons,
  type Infected,
} from "./outbreak";
import { door, garage, tuned, yard } from "./haven";
import { kennel } from "./hound";

vi.setConfig({ testTimeout: 40000 });
type Game = ReturnType<typeof outbreak>;
const place = (...list: Partial<Infected>[]) => {
  const cues: string[] = [];
  const g = outbreak(
    () => 0.5,
    (event) => cues.push(event),
  );
  g.enemies.splice(
    0,
    g.enemies.length,
    ...list.map((e) => ({ x: 0, z: -20, y: 0, kind: 0, hp: 80, ...e })),
    { x: -224, z: 112, y: 0, kind: 1, hp: 1e6 },
  );
  return Object.assign(g, { cues });
};
const run = (g: Game, seconds: number, fire = false, dx = 0, dz = 0) => {
  for (let t = 0; t < seconds - 1e-6; t += 0.02) {
    g.step(0.02, dx, dz, fire, 0, 0);
    g.player.hp = 100;
  }
};
const go = (g: Game, at: { x: number; z: number }) => {
  Object.assign(g.player, { x: at.x, z: at.z, y: 0 });
  Object.assign(g.body, { from: 0, grounded: true, vy: 0 });
};

it("sets fire to everyone close in front, and nobody else", () => {
  const g = place(
    { z: -5, hp: 900 },
    { x: 1, z: -6, kind: 7, hp: 900 },
    { z: -13, hp: 900 },
    { z: 5, hp: 900 },
  );
  g.player.gun = flamer;
  run(g, 0.5, true);
  const [a, officer, far, behind] = g.enemies.map((e) => e.hp);
  expect(a).toBeLessThan(860);
  // Armour does not help.
  expect(officer).toBeLessThan(860);
  expect([far, behind]).toEqual([900, 900]);
  expect(g.burning.size).toBe(2);
  // They burn on for three seconds.
  run(g, 2);
  expect(g.enemies[0].hp).toBeLessThan(a - 30);
  run(g, 2);
  expect(g.burning.size).toBe(0);
});
it("empties and refills the flamethrower", () => {
  const g = place();
  g.player.gun = flamer;
  run(g, 13, true);
  expect(g.mags[flamer]).toBeLessThan(weapons[flamer].mag);
  expect(g.cues).toContain("loaded");
});
it("shoots the crossbow without waking the street", () => {
  const g = place(
    { z: -9, hp: 100 },
    ...Array.from({ length: 14 }, (_, i) => ({
      x: -224 + i,
      z: 116,
      calm: true,
    })),
    { x: 3, z: -28, calm: true },
  );
  g.crouch();
  g.player.gun = crossbow;
  g.aim(true);
  g.step(0.02, 0, 0, true, 0, 0);
  expect(g.player.kills).toBe(1);
  expect(g.mags[crossbow]).toBe(0);
  expect(g.enemies[15].calm).toBe(true);
  run(g, weapons[crossbow].load + 0.5);
  expect(g.mags[crossbow]).toBe(1);
});
it("builds nail boards that slow and cripple", () => {
  const g = place({ z: -9, hp: 400 }),
    h = place({ z: -9, hp: 400 });
  g.plan();
  expect(builds[g.player.build].name).toBe("Nails");
  expect(g.place(0, true)).toBe(true);
  expect(g.player.scrap).toBe(6 - builds[1].cost);
  run(g, 9);
  run(h, 9);
  expect(g.enemies[0].z).toBeLessThan(h.enemies[0].z - 0.5);
  run(g, 6);
  expect(g.enemies[0].crawl).toBe(true);
  expect(g.defenses[0]?.hp ?? 0).toBeLessThan(100);
  // Boards do not stop the player.
  expect(g.blasts).toHaveLength(0);
});
it("builds a turret that shoots until it is empty", () => {
  const g = place({ z: -16, hp: 400 });
  g.player.scrap = 9;
  g.plan();
  g.plan();
  expect(g.place(0, true)).toBe(true);
  expect(g.player.scrap).toBe(0);
  run(g, 3);
  expect(g.enemies[0].hp).toBeLessThan(250);
  const turret = g.defenses[0];
  expect(turret.rounds).toBeLessThan(160);
  const other = outbreak(() => 0.5);
  expect(other.resume(g.snapshot(0, 0))).toBeTruthy();
  expect(other.defenses[0]).toMatchObject({ kind: "turret" });
  turret.rounds = 1;
  g.enemies[0].hp = 400;
  run(g, 1);
  expect(g.defenses).toHaveLength(0);
});
it("fits out a car part by part", () => {
  const g = place();
  g.cars.splice(1);
  const [car] = g.cars;
  Object.assign(car, { x: door.x - 80, z: door.z, hull: 60 });
  go(g, garage);
  expect(g.motorAction()).toContain("Park a car");
  Object.assign(car, { x: door.x - 5, z: garage.z });
  g.player.scrap = 30;
  for (const f of fittings) {
    expect(g.motorAction()).toContain("Fit " + f.name);
    g.use();
  }
  expect(g.motorAction()).toContain("everything");
  expect(g.player.scrap).toBe(6);
  expect(car).toMatchObject({ fit: 7, hull: 100 });
  // The roof gun fires by itself while someone drives.
  go(g, { x: car.x + 2, z: car.z });
  g.use();
  expect(g.car).toBe(car);
  g.enemies.unshift({ x: car.x, z: car.z - 14, y: 0, kind: 0, hp: 300 });
  run(g, 1.5);
  expect(g.enemies[0].hp).toBeLessThan(200);
});
it("spares a car with a ram", () => {
  const lost = (fit: number) => {
    const g = place(
      ...Array.from({ length: 9 }, () => ({ x: 0, z: 0, hp: 80 })),
    );
    g.cars.splice(1);
    Object.assign(g.cars[0], { x: 0, z: 0, fit });
    go(g, { x: 1.5, z: 0 });
    g.use();
    g.engine.speed = 15;
    g.step(0.02, 0, 0, false, 0, 0);
    return 100 - g.cars[0].hull;
  };
  expect(lost(0)).toBe(9);
  expect(lost(1)).toBe(3);
});
it("tames a dog that follows, warns and fetches", () => {
  const g = place();
  const { dog } = g.pal!;
  go(g, { x: kennel.x - 1.5, z: kennel.z });
  expect(g.motorAction()).toContain("Befriend");
  g.use();
  expect(dog.tame).toBe(true);
  go(g, { x: 0, z: 20 });
  run(g, 4);
  expect(Math.hypot(dog.x - g.player.x, dog.z - g.player.z)).toBeLessThan(3);
  // Danger behind the player, who looks north.
  g.cues.length = 0;
  g.enemies.unshift({ x: 0, z: 34, y: 0, kind: 0, hp: 80 });
  run(g, 0.6);
  expect(g.cues).toContain("bark");
  expect(dog.side).toBe("behind");
  g.enemies.shift();
  // The only supplies in sight are a depot crate up the street.
  for (const c of g.crates) c.used = true;
  const crate = g.crates.find((c) => c.gun === -2)!;
  Object.assign(crate, { x: 0, z: -4, y: 0, used: false });
  const { scrap } = g.player;
  for (let i = 0; i < 90 && !(crate.used && dog.mode === "follow"); i++) {
    g.enemies.splice(1);
    run(g, 0.5);
  }
  expect(crate.used).toBe(true);
  expect(g.player.scrap).toBe(scrap + 4);
  const other = outbreak(() => 0.5);
  other.resume(g.snapshot(0, 0));
  expect(other.pal!.dog.tame).toBe(true);
});
it("starts the daily run the same for everyone", () => {
  const start = (date: string) => {
    const g = outbreak();
    g.choose(false, date);
    return {
      gun: g.player.gun,
      tough: g.tough,
      crates: g.crates.map((c) => [c.gun, c.x, c.z]),
      horde: g.enemies.map((e) => [e.x, e.z, e.kind, !!e.calm]),
    };
  };
  expect(start("2026-12-23")).toEqual(start("2026-12-23"));
  expect(start("2026-12-23").horde).not.toEqual(start("2026-12-24").horde);
  const g = outbreak();
  g.choose(false, "2026-12-23");
  expect(g.daily).toBe("2026-12-23");
  const other = outbreak();
  other.resume(g.snapshot(0, 0));
  expect(other.daily).toBe("2026-12-23");
  g.choose(false);
  expect(g.daily).toBe("");
  expect(g.player.gun).toBe(0);
});
it("turns down saves with impossible extras", () => {
  const g = outbreak(() => 0.5);
  g.player.scrap = 9;
  Object.assign(g.player, { build: 2 });
  g.place(0, true);
  const good = g.snapshot(0, 0),
    opens = (change: (a: ReturnType<typeof JSON.parse>) => void) => {
      const a = JSON.parse(good);
      change(a);
      return !!outbreak(() => 0.5).resume(JSON.stringify(a));
    };
  expect(opens(() => {})).toBe(true);
  expect(opens((a) => (a.cars[0].fit = 9))).toBe(false);
  expect(opens((a) => (a.defenses[0].rounds = null))).toBe(false);
  expect(opens((a) => (a.defenses[0].kind = "x"))).toBe(false);
  expect(opens((a) => (a.player.build = 7))).toBe(false);
});
it("scores and dates a daily run", () => {
  expect(today(new Date("2026-12-23T23:30:00Z"))).toBe("2026-12-23");
  expect([valid("2026-12-23"), valid("x"), valid(3)]).toEqual([
    true,
    false,
    false,
  ]);
  const roll = dice(seedOf("a")),
    list = Array.from({ length: 500 }, roll);
  expect(Math.min(...list)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...list)).toBeLessThan(1);
  expect(list.reduce((a, b) => a + b) / 500).toBeCloseTo(0.5, 1);
  for (let i = 1; i < 28; i++)
    expect(
      weapons[rules("2026-02-" + String(i).padStart(2, "0")).gun],
    ).toBeTruthy();
  const a = { points: 120, wave: 2, parts: 1, saved: 1, out: false };
  expect(score(a)).toBe(870);
  expect(score({ ...a, out: true })).toBe(3870);
  // Without storage the current score is the best one.
  expect(best("2026-12-23", 40)).toBe(40);
});
it("opens saves from before the two new guns", () => {
  const g = outbreak(() => 0.5),
    old = JSON.parse(g.snapshot(0, 0));
  const blades = old.crates.filter((c: { gun: number }) => c.gun >= 10).length;
  expect(blades).toBeGreaterThan(0);
  old.crates.length -= 4;
  for (const c of old.crates) if (c.gun >= 10) c.gun -= 2;
  old.ammo.length = old.mags.length = 8;
  old.home.tune.length = 6;
  old.home.tune[1] = 2;
  for (const key of ["dog", "daily", "seed"]) delete old[key];
  delete old.player.build;
  const other = outbreak(() => 0.5);
  expect(other.resume(JSON.stringify(old))).toBeTruthy();
  expect(other.crates).toHaveLength(g.crates.length);
  expect(other.crates.filter((c) => c.gun >= weapons.length)).toHaveLength(
    blades,
  );
  expect(other.mags[flamer]).toBe(weapons[flamer].mag);
  expect(other.kit(1).damage).toBe(
    Math.round(weapons[1].damage * tuned(2).damage),
  );
  expect(other.player.build).toBe(0);
  expect(yard.w).toBeGreaterThan(0);
});
