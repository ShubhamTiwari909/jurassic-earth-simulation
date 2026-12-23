import { describe, expect, it } from "vitest";
import { outbreak } from "./outbreak";
import { climbs, towers } from "./climbs";
import { sight } from "./heights";

const alone = () => {
  const g = outbreak(() => 0.5);
  // One harmless straggler far away keeps the wave from ending.
  g.enemies.splice(0, g.enemies.length, { x: 80, z: 0, kind: 1, hp: 1e6 });
  return g;
};
type Game = ReturnType<typeof outbreak>;
// Walk in straight lines, like a player holding W towards each point.
function go(g: Game, x: number, z: number, seconds = 20, near = 0.35) {
  for (let i = 0; i < seconds * 50; i++) {
    const dx = x - g.player.x,
      dz = z - g.player.z,
      d = Math.hypot(dx, dz);
    if (d < near) return true;
    const v = Math.min(3.65, d / 0.02) / d;
    g.step(0.02, dx * v, dz * v, false, 0, 0);
  }
  return false;
}
function climb(g: Game, up = 1) {
  expect(g.motorAction()).toBe(up > 0 ? "Climb up" : "Climb down");
  g.use();
  expect(g.body.ladder).toBeDefined();
  for (let i = 0; i < 600 && g.body.ladder; i++)
    g.step(0.02, 0, -3.65 * up, false, 0, 0);
  expect(g.body.ladder).toBeUndefined();
}
const settle = (g: Game, n = 100) => {
  for (let i = 0; i < n; i++) g.step(0.02, 0, 0, false, 0, 0);
};

describe("climbing", () => {
  it("lets go of any ladder at any height without entering a wall", () => {
    const g = outbreak(() => 0.5);
    g.enemies.splice(1);
    g.enemies[0].x = g.enemies[0].z = -300;
    let tried = 0;
    for (const l of g.ladders.filter((_, i) => i % 5 === 0))
      for (const left of [0.05, 0.6, 1.3, 2.2]) {
        const y = l.hi - left;
        if (y < l.lo + 0.3) continue;
        Object.assign(g.player, { x: l.x, y, z: l.z, hp: 100 });
        g.body.ladder = l;
        g.step(1 / 60, 0, 0, false, 0, 0);
        g.hop(0, 0, 0);
        tried++;
        // Push at the wall for a moment while falling. Shoulders may brush an
        // edge on the way down, but the body stays out of everything solid.
        for (let i = 0; i < 30; i++) {
          g.step(1 / 60, l.nx * 3.6, l.nz * 3.6, false, 0, 0);
          expect(
            g.world.fits(g.player.x, g.player.z, g.player.y, 1.7, 0.02),
            JSON.stringify([l.x, y, l.z, i]),
          ).toBe(true);
        }
      }
    expect(tried).toBeGreaterThan(100);
  });
  it("stays crouched under a low ceiling when a run is continued", () => {
    const g = outbreak(() => 0.5),
      low = { x: 5, z: 9, w: 3, d: 3, lo: 1.2, h: 1.6, look: 0 };
    const again = outbreak(() => 0.5);
    for (const q of [g, again]) q.world.add?.(low as never);
    Object.assign(g.player, { x: 5, z: 9, y: 0 });
    expect(again.resume(g.snapshot(0, 0))).toBeDefined();
    if (!again.world.fits(5, 9, 0, 1.7, 0.28)) {
      expect(again.body.crouch).toBe(true);
      expect(again.player.x).toBe(5);
    }
  });
  it("goes street, ladders, roof, gangway, roof, zip line and street", () => {
    const g = alone(),
      p = g.player;
    const home = g.towers.find((b) => b.i === -1 && b.j === -1)!;
    const steps = g.ladders.filter(
      (l) =>
        Math.abs(l.x - home.x) < 21 && l.z > home.z - 12 && l.z < home.z + 12,
    );
    expect(steps).toHaveLength(5);
    Object.assign(p, { x: steps[0].foot.x, z: steps[0].foot.z });
    for (const l of steps) {
      if (Math.hypot(l.foot.x - p.x, l.foot.z - p.z) > 0.4)
        expect(go(g, l.foot.x, l.foot.z)).toBe(true);
      climb(g);
      expect(p.y).toBeCloseTo(l.hi, 1);
    }
    expect(p.y).toBeCloseTo(20.29, 1);
    // Across the gangway, 18 m above the street.
    expect(go(g, home.x - 16, home.z - 5)).toBe(true);
    expect(go(g, home.x - 28, home.z - 5)).toBe(true);
    expect(p.y).toBeGreaterThan(20);
    expect(go(g, home.x - 42, home.z - 5)).toBe(true);
    expect(p.y).toBeCloseTo(20.29, 1);
    const zip = g.zips.find(
      (z) => Math.hypot(z.from.x - p.x, z.from.z - p.z) < 40 && z.to.y < 17,
    )!;
    expect(
      go(g, zip.from.x - Math.sign(zip.from.x - p.x) * 0.8, zip.from.z),
    ).toBe(true);
    expect(g.motorAction()).toBe("Ride zip line");
    g.use();
    settle(g, 400);
    expect(g.body.zip).toBeUndefined();
    expect(p.y).toBeCloseTo(zip.to.y, 1);
    expect(p.hp).toBe(100);
    // Down the fire escape of the second building.
    const down = g.ladders
      .filter(
        (l) =>
          Math.hypot(l.x - p.x, l.z - p.z) < 48 &&
          Math.abs(l.head.y - p.y) < 0.1,
      )
      .sort(
        (a, b) =>
          Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z),
      )[0];
    expect(go(g, down.head.x, down.head.z)).toBe(true);
    climb(g, -1);
    expect(p.y).toBeLessThan(down.hi - 3);
  });
  it("walks up the stairs inside a building to its roof", () => {
    const g = alone(),
      p = g.player,
      b = g.towers.find((t) => t.i === -1 && t.j === -1)!;
    Object.assign(p, { x: b.x, z: b.z + 21 });
    expect(go(g, b.x, b.z + 12)).toBe(true);
    for (let k = 0; k < 5; k++) {
      const lane = b.x + (k % 2 ? 9.2 : 13.4),
        way = k % 2 ? -1 : 1;
      if (!k) {
        expect(go(g, b.x + 3, b.z - 7, 30)).toBe(true);
        expect(go(g, lane, b.z - 7, 30)).toBe(true);
      } else expect(go(g, lane, b.z - way * 6, 30)).toBe(true);
      expect(go(g, lane, b.z + way * 6, 30)).toBe(true);
      expect(p.y).toBeGreaterThan((k + 1) * 4 - 0.2);
    }
    expect(p.y).toBeCloseTo(20.29, 1);
  });
  it("jumps, crouches, vaults and is hurt only by long falls", () => {
    const g = alone(),
      p = g.player;
    g.hop(0, 0, 0);
    let top = 0;
    for (let i = 0; i < 60; i++) {
      g.step(0.02, 0, 0, false, 0, 0);
      top = Math.max(top, p.y);
    }
    expect(top).toBeGreaterThan(0.8);
    expect(top).toBeLessThan(1.2);
    expect(p.y).toBe(0);
    const eye = g.eye;
    g.crouch();
    expect(g.eye).toBeLessThan(eye - 0.5);
    g.crouch();
    // A low concrete barrier is in the way until the player vaults it.
    const wall = g.walls.find((b) => b.w === 6)!;
    Object.assign(p, { x: wall.x, z: wall.z + 2 });
    go(g, wall.x, wall.z - 2, 1);
    expect(p.z).toBeGreaterThan(wall.z + 0.7);
    g.hop(0, -3, 0);
    settle(g, 30);
    expect(p.y).toBeCloseTo(1.2, 1);
    expect(go(g, wall.x, wall.z - 2, 3)).toBe(true);
    settle(g, 30);
    expect(p.y).toBeLessThan(0.2);
    expect(p.hp).toBe(100);
    Object.assign(p, { x: 0, z: 0, y: 4 });
    Object.assign(g.body, { grounded: false, from: 4 });
    settle(g);
    expect(p.hp).toBe(100);
    Object.assign(p, { y: 12 });
    Object.assign(g.body, { grounded: false, from: 12 });
    settle(g);
    expect(p.hp).toBeLessThan(50);
    expect(p.hp).toBeGreaterThan(0);
  });
  it("lets the player stand on a parked car within reach of zombies", () => {
    const g = alone(),
      p = g.player,
      car = g.cars[0];
    Object.assign(p, { x: car.x + 1.7, z: car.z });
    g.hop(-3, 0, 0);
    settle(g, 40);
    expect(p.y).toBeGreaterThan(0.8);
    Object.assign(g.enemies[0], { x: p.x + 1.1, z: p.z, kind: 0 });
    settle(g, 5);
    expect(p.hp).toBe(88);
  });
});
describe("zombies above the street", () => {
  const chase = (kind: number, seconds: number, place: (g: Game) => void) => {
    const g = alone();
    Object.assign(g.player, { hp: 100 });
    place(g);
    Object.assign(g.enemies[0], { kind, hp: 1e6 });
    let top = 0;
    for (let i = 0; i < seconds * 50 && g.player.hp === 100; i++) {
      g.step(0.02, 0, 0, false, 0, 0);
      top = Math.max(top, g.enemies[0].y ?? 0);
    }
    return { g, top };
  };
  const roof = (g: Game) => {
    const b = g.towers.find((t) => t.i === -1 && t.j === -1)!;
    Object.assign(g.player, { x: b.x + 12, z: b.z + 12, y: b.h + 0.29 });
    return b;
  };
  it("follow by ladder or stairs to a roof", () => {
    const { g, top } = chase(2, 240, (g) => {
      roof(g);
      Object.assign(g.enemies[0], { x: 0, z: -20 });
    });
    expect(top).toBeGreaterThan(20);
    expect(g.player.hp).toBeLessThan(100);
  });
  it("let Pouncers and bosses scale the wall", () => {
    const { g } = chase(4, 40, (g) => {
      roof(g);
      Object.assign(g.enemies[0], { x: 0, z: -40 });
    });
    expect(g.player.hp).toBeLessThan(100);
  });
  it("fall when the ladder is kicked away and find another way", () => {
    const g = alone(),
      p = g.player,
      l = g.ladders.find((q) => q.loose)!;
    Object.assign(p, l.head);
    const e = g.enemies[0];
    Object.assign(e, {
      x: l.x,
      z: l.z,
      y: 3,
      rung: g.ladders.indexOf(l),
      up: 1,
      kind: 0,
      hp: 80,
    });
    g.step(0.02, 0, 0, false, 0, 0);
    expect(g.motorAction()).toBe("Kick ladder away");
    g.use();
    settle(g, 100);
    expect(e.y).toBeLessThan(0.3);
    expect(e.hp).toBe(80);
    expect(g.motorAction()).toBe("Set ladder up");
  });
  it("drop short heights after the player and are broken by long ones", () => {
    const g = alone(),
      e = g.enemies[0];
    Object.assign(e, { x: 0, z: -30, y: 4.4, kind: 0, hp: 80, vy: 0 });
    settle(g, 60);
    expect(e).toMatchObject({ hp: 80 });
    expect(e.crawl).toBeUndefined();
    Object.assign(e, { y: 10, vy: 0, x: 0, z: -30 });
    settle(g, 100);
    expect(e.crawl).toBe(true);
    Object.assign(e, { y: 20, vy: 0 });
    settle(g, 120);
    expect(e.hp).toBeLessThanOrEqual(0);
  });
  it("cannot be shot through floors", () => {
    const g = alone(),
      b = roof(g),
      e = g.enemies[0];
    Object.assign(e, {
      x: g.player.x,
      z: g.player.z - 6,
      y: b.h - 4,
      hp: 80,
      kind: 0,
    });
    g.player.gun = 0;
    g.step(0.02, 0, 0, true, 0, -0.6);
    expect(e.hp).toBe(80);
    Object.assign(e, { x: g.player.x, z: g.player.z - 6, y: b.h + 0.29 });
    for (let i = 0; i < 30; i++) g.step(0.02, 0, 0, i > 25, 0, -0.05);
    expect(e.hp).toBeLessThan(80);
  });
});
describe("the climbable district", () => {
  it("connects every roof, floor and supply crate with the street", () => {
    const g = outbreak(() => 0.5),
      { ladders, caches } = climbs(towers());
    expect(g.towers.filter((b) => b.open).length).toBeGreaterThanOrEqual(8);
    expect(g.towers.filter((b) => b.h <= 24).length).toBeGreaterThan(30);
    expect(ladders.filter((l) => l.loose).length).toBeGreaterThan(30);
    // Routes reach about 100 m, so look from the street beside each building.
    const beside = (x: number, z: number) =>
      Object.assign(g.player, {
        x: Math.max(-280, Math.min(280, Math.round(x / 56) * 56)),
        z: Math.max(-280, Math.min(280, Math.round(z / 56) * 56)) + 8,
        y: 0,
      });
    const lost: string[] = [];
    const check = (name: string, s: { x: number; y: number; z: number }) => {
      beside(s.x, s.z);
      if (!g.reachable(s.x, s.z, s.y))
        lost.push(name + " " + [s.x, s.y, s.z].map((n) => n.toFixed(1)));
    };
    for (const c of caches) {
      check("crate", c);
      if (!g.world.fits(c.x, c.z, c.y, 1, 0.3)) lost.push("buried " + c.x);
    }
    for (const l of ladders) {
      check("foot", l.foot);
      check("head", l.head);
    }
    // The bridge has its own test.
    for (const z of g.zips.filter((z) => z.to.x < 345)) {
      check("zip start", { ...z.from, x: z.from.x + 1 });
      check("zip end", { ...z.to, x: z.to.x + 1 });
      // Nothing blocks the cable.
      const dx = z.to.x - z.from.x,
        dz = z.to.z - z.from.z,
        d = Math.hypot(dx, dz);
      const slope = (z.to.y - z.from.y) / d,
        s = 1.2;
      const clear = sight(
        [...g.walls, ...g.blocks],
        z.from.x + (dx / d) * s,
        z.from.y + 1.2 + slope * s,
        z.from.z + (dz / d) * s,
        dx / d || 1e-10,
        dz / d || 1e-10,
        slope,
        d - 3,
      );
      if (clear < d - 3.1) lost.push("cable " + z.from.x + " " + clear);
    }
    expect(lost).toEqual([]);
  });
  it("opens version 2 saves with the player on foot and out of walls", () => {
    const g = outbreak(() => 0.5),
      old = JSON.parse(g.snapshot(0.3, 0));
    old.version = 2;
    old.crates = old.crates
      .filter((c: { y: number }) => !c.y)
      .map(({ y: _, ...c }: { y: number }) => c);
    delete old.player.y;
    const wall = g.blocks.find((b) => b.w === 16.8)!;
    Object.assign(old.player, { x: wall.x, z: wall.z, kills: 7 });
    const next = outbreak(() => 0.5);
    expect(next.resume(JSON.stringify(old))).toBeDefined();
    expect(next.player).toMatchObject({ y: 0, kills: 7 });
    expect(next.world.fits(next.player.x, next.player.z, 0)).toBe(true);
    expect(next.crates).toHaveLength(g.crates.length);
  });
});
