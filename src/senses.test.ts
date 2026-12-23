import { expect, it, vi } from "vitest";
import { outbreak, strains, type Infected } from "./outbreak";
import { radioCost } from "./senses";

vi.setConfig({ testTimeout: 40000 });
type Game = ReturnType<typeof outbreak>;
const north = 0;
const place = (...list: Partial<Infected>[]) => {
  const g = outbreak(() => 0.5);
  g.enemies.splice(
    0,
    g.enemies.length,
    ...list.map((e) => ({ x: 0, z: -20, y: 0, kind: 0, hp: 80, ...e })),
    // Enough others, far off, that nobody is left to be hunted down.
    ...Array.from({ length: 14 }, (_, i) => ({
      x: -224 + (i % 7),
      z: 112 + Math.floor(i / 7),
      y: 0,
      kind: 0,
      hp: 80,
      calm: true,
    })),
  );
  return g;
};
const run = (g: Game, seconds: number, dx = 0, dz = 0) => {
  for (let t = 0; t < seconds; t += 0.02) {
    g.step(0.02, dx, dz, false, north, 0);
    g.player.hp = 100;
  }
};
const far = (g: Game, e: Infected) =>
  Math.hypot(e.x - g.player.x, e.z - g.player.z);

it("starts with most of the horde unaware", () => {
  const g = outbreak();
  const calm = g.enemies.filter((e) => e.calm).length;
  expect(calm).toBeGreaterThan(150);
  expect(calm).toBeLessThan(215);
});
it("notices a standing player sooner than a crouched one", () => {
  const seen = (crouch: boolean, z: number) => {
    const g = place({ z, calm: true });
    if (crouch) g.crouch();
    run(g, 0.5);
    return !g.enemies[0].calm;
  };
  expect(seen(false, -15)).toBe(true);
  expect(seen(true, -15)).toBe(false);
  expect(seen(true, -6)).toBe(true);
  expect(seen(false, -34)).toBe(false);
});
it("does not see through buildings", () => {
  // The player stands on the street, the zombie round the corner.
  const g = place({ x: 28, z: 56, calm: true });
  Object.assign(g.player, { x: 0, z: 44 });
  Object.assign(g.enemies[0], { x: 13, z: 56 });
  run(g, 0.4);
  const open = !g.enemies[0].calm;
  const h = place({ calm: true });
  Object.assign(h.player, { x: 0, z: 28 });
  Object.assign(h.enemies[0], { x: 14, z: 52 });
  run(h, 0.4);
  expect(open).toBe(true);
  expect(h.enemies[0].calm).toBe(true);
});
it("stops for a moment when it notices, then hunts", () => {
  const g = place({ z: -15, calm: true });
  run(g, 0.3);
  const e = g.enemies[0],
    z = e.z;
  expect(e.calm).toBeUndefined();
  expect(g.wits!.startled.has(e)).toBe(true);
  run(g, 0.2);
  expect(e.z).toBe(z);
  run(g, 3);
  expect(e.z).toBeGreaterThan(z + 1);
});
it("hears shots further than steps", () => {
  const g = place({ z: -28, calm: true }, { z: -44, calm: true });
  g.crouch();
  run(g, 1);
  expect(g.enemies[0].calm).toBe(true);
  g.step(0.02, 0, 0, true, Math.PI, 0);
  expect(g.enemies[0].calm).toBeUndefined();
  expect(g.enemies[1].calm).toBe(true);
  g.player.gun = 3;
  run(g, 1);
  g.step(0.02, 0, 0, true, Math.PI, 0);
  expect(g.enemies[1].calm).toBeUndefined();
});
it("follows a bottle and then a radio instead of the player", () => {
  const g = place({ z: -22 });
  g.swap();
  const e = g.enemies[0],
    start = far(g, e);
  expect(g.flare(north, 0.9)).toBe(true);
  expect(g.player.bottles).toBe(2);
  run(g, 2.6);
  const bottle = g.wits!.lures[0];
  expect(bottle.kind).toBe("bottle");
  expect(g.wits!.heed.get(e)).toBe(bottle);
  g.swap();
  expect(g.flare(Math.PI, 0.6)).toBe(true);
  expect(g.player.scrap).toBe(6 - radioCost);
  expect(start).toBeGreaterThan(15);
  g.player.scrap = 0;
  expect(g.flare(north, 0)).toBe(false);
  g.swap();
  expect(g.player.hand).toBe(0);
});
it("sets off a car alarm that draws the street", () => {
  const g = place({ x: 0, z: -30, calm: true });
  g.cars.splice(1);
  Object.assign(g.cars[0], { x: 0, z: 12, y: 0, yaw: 0, hull: 100 });
  g.step(0.02, 0, 0, true, Math.PI, -0.08);
  expect(g.alarms.size).toBe(1);
  expect(g.wits!.lures[0].kind).toBe("alarm");
});
it("spends armour before health", () => {
  // Five metres ahead, aimed at the chest and then at the head.
  const shots = (kind: number, pitch: number) => {
    const g = place({ kind, z: -5, hp: 1000 });
    g.player.gun = 3;
    g.aim(true);
    g.step(0.001, 0, 0, true, north, pitch);
    return 1000 - g.enemies[0].hp;
  };
  const chest = Math.atan2(1.2 - 1.55, 5),
    head = (k: number) => Math.atan2(strains[k].height * 0.93 - 1.55, 5);
  expect(shots(7, chest)).toBeLessThan(shots(0, chest) / 4);
  expect(shots(7, head(7))).toBeGreaterThan(shots(7, chest) * 4);
  expect(shots(8, head(8))).toBeLessThan(shots(0, head(0)) / 4);
  const g = place({ kind: 7, z: -5, hp: 1000, dent: 500 });
  g.player.gun = 3;
  g.aim(true);
  g.step(0.001, 0, 0, true, north, chest);
  expect(1000 - g.enemies[0].hp).toBe(shots(0, chest));
});
it("lets a brute through a wall in seconds", () => {
  const left = (kind: number) => {
    const g = place({ kind, z: -9, hp: 5000 });
    g.place(north, false);
    const wall = g.defenses[0];
    Object.assign(g.enemies[0], { x: wall.x, z: wall.z - 0.9 });
    run(g, 2);
    return g.defenses.length ? wall.hp : 0;
  };
  expect(left(0)).toBeGreaterThan(70);
  expect(left(6)).toBeLessThan(25);
});
it("offers a smaller, harder run and keeps it in a save", () => {
  const g = outbreak(() => 0.5);
  g.choose(true);
  expect(g.enemies).toHaveLength(60);
  expect(g.enemies[1].hp).toBeGreaterThan(strains[1].hp);
  const other = outbreak(() => 0.5);
  other.resume(g.snapshot(0, 0));
  expect(other.tough).toBe(true);
  g.player.elapsed = 30;
  g.choose(false);
  expect(g.tough).toBe(true);
  const [a, b] = [false, true].map((harder) => {
    const h = outbreak(() => 0.5);
    h.choose(harder);
    h.enemies.splice(0, h.enemies.length, { x: 0.8, z: 0, kind: 0, hp: 80 });
    h.step(0.02, 0, 0, false, 0, 0);
    return 100 - h.player.hp;
  });
  expect(b).toBeGreaterThan(a);
});
