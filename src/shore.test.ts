import { describe, expect, it, vi } from "vitest";
import { outbreak, winding } from "./outbreak";
import {
  bed,
  crossing,
  deck,
  panels,
  pylonTop,
  quay,
  river,
  roadway,
  shore,
  span,
  tide,
} from "./shore";

vi.setConfig({ testTimeout: 40000 });
type Game = ReturnType<typeof outbreak>;
const alone = () => {
  const g = outbreak(() => 0.5);
  g.enemies.splice(0, g.enemies.length, { x: 80, z: 0, kind: 1, hp: 1e6 });
  return g;
};
const run = (g: Game, seconds: number, dx = 0, dz = 0) => {
  for (let i = 0; i < seconds * 50; i++) g.step(0.02, dx, dz, false, 0, 0);
};
function go(g: Game, x: number, z: number, seconds = 40, speed = 6) {
  for (let i = 0; i < seconds * 50; i++) {
    const dx = x - g.player.x,
      dz = z - g.player.z,
      d = Math.hypot(dx, dz);
    if (d < 0.5) return true;
    g.step(0.02, (dx / d) * speed, (dz / d) * speed, false, 0, 0);
  }
  return false;
}
const lower = (g: Game) => {
  Object.assign(g.player, { ...panels[0], z: 4.6 });
  expect(g.motorAction()).toBe("Lower the bridge");
  g.use();
  // Keep the wave from piling in while the winch runs.
  for (let i = 0; i < (winding + 1) * 50; i++) {
    g.player.hp = 100;
    g.step(0.02, 0, 0, false, 0, 0);
  }
  expect(g.lift.down).toBe(true);
};
describe("the bridge", () => {
  it("can be walked from the street to the far shore once lowered", () => {
    const g = alone(),
      p = g.player;
    Object.assign(p, { x: 284, z: 0 });
    // Weave between the wrecks.
    expect(go(g, 350, 0)).toBe(true);
    expect(p.y).toBeCloseTo(deck, 1);
    for (const [x, z] of [
      [370, 0],
      [381, 1],
      [400, 0],
      [413, -2],
      [430, 3.6],
      [450, 4],
    ])
      expect(go(g, x, z)).toBe(true);
    // The raised span leaves a gap above the water.
    run(g, 3, 4, 0);
    expect(p.y).toBeLessThan(0);
    expect(p.hp).toBe(100);
    lower(g);
    for (const [x, z] of [
      [487, 4],
      [503, -4.5],
      [530, -4.5],
      [545, -1],
      [571, -2],
      [600, 0],
      [660, 0],
    ])
      expect(go(g, x, z)).toBe(true);
    expect(p.y).toBe(0);
  });
  it("brings zombies across after the player", () => {
    const g = alone(),
      e = g.enemies[0];
    lower(g);
    Object.assign(g.player, { x: 500, z: -4, y: deck });
    Object.assign(e, { x: 440, z: 3, y: deck, kind: 2, wet: undefined });
    for (let i = 0; i < 90 * 50 && g.player.hp === 100; i++)
      g.step(0.02, 0, 0, false, 0, 0);
    expect(g.player.hp).toBeLessThan(100);
    expect(e.y).toBeCloseTo(deck, 1);
  });
  it("drops the horde into the river when the span is blown up", () => {
    const g = alone(),
      e = g.enemies[0];
    lower(g);
    g.player.scrap = 6;
    Object.assign(g.player, { ...panels[1], z: 4.6 });
    Object.assign(e, { x: 470, z: 0, y: deck, wet: undefined, hp: 1e6 });
    expect(g.motorAction()).toBe("Blow up the span · 6 scrap");
    g.use();
    Object.assign(g.player, { x: 530, z: -4 });
    for (let i = 0; i < 11 * 50; i++) {
      Object.assign(
        e,
        i < 7.9 * 50 ? { x: 470, z: 0, y: deck, wet: undefined } : {},
      );
      g.player.hp = 100;
      g.step(0.02, 0, 0, false, 0, 0);
    }
    expect(g.lift.down).toBe(false);
    expect(e.y).toBeLessThan(0);
    expect(e.wet).toBe(true);
    expect(g.world.floor(470, 0, deck)).toBe(-4);
  });
  it("carries a car up the ramp and over the lowered span", () => {
    const g = alone();
    lower(g);
    const car = g.cars.find((c) => c.y === deck)!;
    Object.assign(g.player, { x: car.x, z: car.z - 2.4, y: deck });
    expect(g.motorAction()).toContain("car");
    g.use();
    expect(g.car).toBe(car);
    Object.assign(car, { x: 292, z: 0, y: 0, yaw: -Math.PI / 2 });
    Object.assign(g.player, { x: 292, z: 0, y: 0 });
    let top = 0;
    for (let i = 0; i < 40 * 50 && car.x < 360; i++) {
      g.steer(0.02, 0.6, 0, false);
      g.step(0.02, 0, 0, false, 0, 0);
      top = Math.max(top, Math.abs(car.y - roadway(car.x)));
    }
    expect(car.x).toBeGreaterThan(359);
    expect(car.y).toBeCloseTo(deck, 1);
    expect(top).toBeLessThan(0.5);
    Object.assign(car, { x: 450, z: 0, y: deck });
    for (let i = 0; i < 20 * 50 && car.x < 490; i++)
      g.steer(0.02, 0.6, 0, false);
    expect(car.x).toBeGreaterThan(489);
    expect(car.y).toBeCloseTo(deck, 1);
    expect(car.hull).toBe(100);
  });
  it("sinks a car that leaves the quay and lets the driver swim", () => {
    const g = alone(),
      car = g.cars[0];
    Object.assign(g.player, { x: car.x + 2, z: car.z });
    g.use();
    Object.assign(car, { x: 352, z: 30, y: 0 });
    for (let i = 0; i < 100 && g.car; i++) g.steer(0.02, 0, 0, false);
    expect(g.car).toBeUndefined();
    run(g, 2);
    expect(g.body.swim).toBe(true);
    expect(car.hull).toBe(0);
  });
});
describe("the river", () => {
  it("carries swimmers downstream, allows only the pistol and lets them out", () => {
    const g = alone(),
      p = g.player;
    p.gun = 0;
    Object.assign(p, { x: 480, z: 40, y: 3 });
    Object.assign(g.body, { grounded: false, from: 14 });
    run(g, 3);
    expect(g.body.swim).toBe(true);
    expect(p.hp).toBe(100);
    expect(g.eye).toBeGreaterThan(g.water);
    const z = p.z;
    run(g, 4);
    expect(p.z - z).toBeGreaterThan(2.5);
    g.cycle();
    expect(p.gun).toBe(0);
    // Walk out up the beach.
    expect(go(g, shore + 4, p.z + 30, 60)).toBe(true);
    expect(g.body.swim).toBe(false);
    expect(p.y).toBe(0);
    // Climb out over the quay wall on the other side.
    Object.assign(p, { x: quay + 0.6, z: 20, y: -2.45 });
    run(g, 1, -3, 0);
    expect(p.x).toBeGreaterThan(quay);
    g.hop(-3, 0, 0);
    run(g, 1);
    expect(p.y).toBeGreaterThan(-0.1);
    expect(p.x).toBeLessThan(quay);
  });
  it("is crossed by boat", () => {
    const g = alone(),
      p = g.player,
      boat = g.boats[0];
    Object.assign(p, { x: quay - 0.6, z: boat.z });
    expect(g.motorAction()).toBe("Take boat");
    g.use();
    expect(g.boat).toBe(boat);
    for (let i = 0; i < 90 * 50 && boat.x < 575; i++) {
      const turn = Math.sin(-Math.PI / 2 - boat.yaw);
      g.helm(1, turn);
      g.step(0.02, 0, 0, false, 0, 0);
    }
    expect(p.x).toBeGreaterThan(574);
    g.helm(0, 0);
    expect(g.motorAction()).toBe("Leave boat");
    g.use();
    expect(g.boat).toBeUndefined();
    expect(go(g, shore + 3, p.z, 30)).toBe(true);
  });
  it("rises in storms", () => {
    const levels = Array.from({ length: 600 }, (_, t) => tide(t));
    expect(Math.min(...levels)).toBeCloseTo(-1.1, 1);
    expect(Math.max(...levels)).toBeGreaterThan(-0.6);
    expect(Math.max(...levels)).toBeLessThan(-0.2);
  });
  it("hides the drowned, who come for swimmers and climb the quay", () => {
    const g = outbreak(() => 0.5),
      p = g.player;
    g.enemies.splice(
      0,
      g.enemies.length,
      ...Array.from({ length: 12 }, (_, i) => ({
        x: 280,
        z: i * 2 - 60,
        kind: 0,
        hp: 80,
      })),
    );
    let k = 0;
    const h = outbreak(() => (k++ * 0.618034) % 1);
    h.enemies.splice(0, h.enemies.length, ...g.enemies.map((e) => ({ ...e })));
    Object.assign(h.player, { x: 420, z: -60, y: -2.45 });
    for (let i = 0; i < 40 * 50 && h.player.hp === 100; i++)
      h.step(0.02, 0, 0, false, 0, 0);
    expect(h.enemies.some((e) => e.wet)).toBe(true);
    expect(h.player.hp).toBeLessThan(100);
    // One climbs out after a player on the quay.
    const e = { x: quay + 5, z: 30, y: -2.4, wet: true, kind: 0, hp: 1e6 };
    g.enemies.splice(0, g.enemies.length, e);
    Object.assign(p, { x: quay - 6, z: 30 });
    for (let i = 0; i < 40 * 50 && p.hp === 100; i++)
      g.step(0.02, 0, 0, false, 0, 0);
    expect(p.hp).toBeLessThan(100);
    expect(e.wet).toBeUndefined();
  });
});
it("reaches every crate and ladder on the bridge and shore", () => {
  const g = alone();
  g.lift.down = true;
  lowerAll(g);
  for (const c of crossing().caches) {
    Object.assign(g.player, {
      x: Math.max(360, c.x - 12),
      z: 0,
      y: roadway(Math.max(360, c.x - 12)),
    });
    expect([c.x, g.reachable(c.x, c.z, c.y)]).toEqual([c.x, true]);
    expect(g.world.fits(c.x, c.z, c.y, 1, 0.3)).toBe(true);
  }
  const l = g.ladders.find((l) => l.hi === pylonTop)!;
  Object.assign(g.player, { ...l.head });
  expect(g.reachable(l.foot.x, l.foot.z, l.foot.y)).toBe(true);
});
function lowerAll(g: Game) {
  g.lift.down = false;
  lower(g);
}
it("saves the boat, the span and the car on the bridge", () => {
  const g = alone();
  lower(g);
  Object.assign(g.player, { x: quay - 0.6, z: g.boats[1].z, y: 0 });
  g.use();
  g.helm(1, 0);
  run(g, 2);
  const next = outbreak(() => 0.5);
  expect(next.resume(g.snapshot(0, 0))).toBeDefined();
  expect(next.lift.down).toBe(true);
  expect(next.boat).toBe(next.boats[1]);
  expect(next.boats[1].z).toBeCloseTo(g.boats[1].z);
  expect(next.world.floor(470, 0, deck)).toBe(deck);
  // Runs from before the river gain it.
  const old = JSON.parse(alone().snapshot(0, 0));
  for (const key of ["boats", "aboard", "lift"]) delete old[key];
  old.cars = old.cars
    .filter((c: { x: number; y: number }) => c.x < 345 && !c.y)
    .map(({ y: _, ...c }: { y: number }) => c);
  old.crates = old.crates.filter((c: { x: number }) => c.x < 345);
  expect(next.resume(JSON.stringify(old))).toBeDefined();
  expect(next.cars).toHaveLength(g.cars.length);
  expect(next.crates).toHaveLength(g.crates.length);
});
it("keeps the city side as it was", () => {
  expect([bed(0), bed(quay), bed(shore), bed(700)]).toEqual([0, 0, 0, 0]);
  expect(river(400)).toBe(true);
  expect(bed(span.from)).toBe(-4);
});
