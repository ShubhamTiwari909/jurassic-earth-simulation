import { expect, it } from "vitest";
import { CityPhysics } from "./physics";
import { initial, type Pose, safe } from "./navigation";
import { runtime } from "./runtime";
import type { Block } from "./types";

const dt = 1 / 60;
function visit(start: Partial<Pose>, blocks: Block[] = []) {
  const p: Pose = { ...initial(), ...start },
    sim = new CityPhysics();
  sim.reset(p, blocks);
  const advance = (vx: number, vz: number, ticks = 1) => {
    for (let i = 0; i < ticks; i++) {
      p.time += dt;
      sim.step(p, vx * dt, vz * dt, dt, blocks);
    }
  };
  return { p, sim, advance };
}

it("accelerates and brakes, then slides against thin glass without crossing it", () => {
  const { p, advance } = visit({ x: 40, z: 40 }, [
    { x: 40, z: 35, w: 30, d: 0.05 },
  ]);
  advance(0, -3.8);
  expect(40 - p.z).toBeGreaterThan(0);
  expect(40 - p.z).toBeLessThan(3.8 * dt);
  advance(0, -3.8, 20);
  const before = p.z;
  advance(0, 0, 30);
  expect(before - p.z).toBeGreaterThan(0.2);
  expect(before - p.z).toBeLessThan(0.5);
  const rest = p.z;
  advance(0, 0, 30);
  expect(p.z).toBe(rest);
  advance(0, -3.8, 90);
  expect(p.z).toBeGreaterThan(35.37);
  expect(p.z).toBeLessThan(35.4);
  advance(2, -2, 60);
  expect(p.x).toBeGreaterThan(41.65);
  expect(p.x).toBeLessThan(42);
  expect(p.z).toBeGreaterThan(35.37);
});

it.each([0, 1] as const)(
  "stops at a queue on platform %i and can step around it",
  (deck) => {
    const s = deck ? -1 : 1,
      x = deck ? 500 : 0,
      z = deck ? -600 : -100;
    const { p, advance, sim } = visit({
      x: x - 0.9,
      z: z + 2.7 * s,
      time: deck ? 86 : 0,
      deck,
    });
    advance(0, 3.8 * s, 50);
    expect((p.z - z) * s).toBeCloseTo(5.5 - 0.68, 1);
    expect(sim.snapshot().every((a) => a.deck === deck)).toBe(true);
    advance(3.8, 0, 26);
    advance(0, 3.8 * s, 60);
    expect((p.z - z) * s).toBeCloseTo(6.9, 1);
    expect(p.x).toBeGreaterThan(x + 0.1);
    sim.reset(p, []);
    expect(
      sim.snapshot().every((a) => Math.hypot(a.x - p.x, a.z - p.z) >= 0.68),
    ).toBe(true);
  },
);

it("does not let the platform queue block street-level movement", () => {
  const { sim, p, advance } = visit({ x: -0.9, z: -97.3 });
  expect(sim.snapshot().every((a) => a.deck === undefined)).toBe(true);
  advance(0, 3.8, 55);
  expect(p.z).toBeGreaterThan(-94.5);
});

it("resolves contacts through boarding and a whole train circuit without moving a stationary visitor", () => {
  const { p, advance, sim } = visit({ x: -0.7, z: -96, deck: 0 });
  let minVisitor = Infinity,
    minPair = Infinity,
    maximum = 0;
  for (let i = 0; i < 172 * 60; i++) {
    advance(0, 0);
    const agents = sim.snapshot();
    maximum = Math.max(maximum, agents.length);
    for (const [j, a] of agents.entries()) {
      minVisitor = Math.min(minVisitor, Math.hypot(a.x - p.x, a.z - p.z));
      for (const b of agents.slice(j + 1))
        minPair = Math.min(minPair, Math.hypot(a.x - b.x, a.z - b.z));
    }
  }
  expect(p.x).toBe(-0.7);
  expect(p.z).toBe(-96);
  expect(minVisitor).toBeGreaterThan(0.65);
  expect(minPair).toBeGreaterThan(0.63);
  expect(maximum).toBe(6);
}, 15000);

it("keeps moving walkers out of the visitor and the conservatory pools", () => {
  const env = runtime("city");
  try {
    env.stream(0, 0);
    const { p, advance, sim } = visit({ x: -1.53, z: -12 }, env.blocks);
    let nearest = Infinity,
      seen = 0;
    for (let i = 0; i < 2400; i++) {
      advance(0, 0);
      for (const a of sim.snapshot()) {
        if (!safe("city", a.x, a.z, env.blocks))
          throw Error("Blocked walker " + JSON.stringify(a));
        if (a.id === 0 && a.z > 0) seen++;
        nearest = Math.min(nearest, Math.hypot(p.x - a.x, p.z - a.z));
      }
    }
    expect(nearest).toBeGreaterThan(0.65);
    expect(seen).toBeGreaterThan(0);
  } finally {
    env.dispose();
  }
}, 15000);

it("streams three kilometres of city walking with the live physics world", () => {
  const env = runtime("city");
  try {
    const p: Pose = initial();
    env.land(p);
    let ticks = 0,
      peak = 0;
    for (const goal of [750, -750, 0]) {
      const side = Math.sign(goal - p.x);
      while ((goal - p.x) * side > 0) {
        if (++ticks > 52000)
          throw Error("Blocked street at " + JSON.stringify(p));
        env.stream(p.x, p.z);
        p.time += dt;
        env.physics!.step(p, side * 3.8 * dt, 0, dt, env.blocks);
        peak = Math.max(peak, env.cells);
        if (ticks % 60 === 0 && !safe("city", p.x, p.z, env.blocks))
          throw Error("Entered object at " + JSON.stringify(p));
      }
    }
    expect(peak).toBeLessThanOrEqual(49);
    expect(Math.abs(p.x)).toBeLessThan(0.07);
  } finally {
    env.dispose();
  }
}, 20000);

it("lands on a low seat, holds its height and falls after walking off", () => {
  const { p, sim, advance } = visit({ x: 50, z: 50 }, [
    { x: 52.5, z: 50, w: 3, d: 4, h: 0.58 },
  ]);
  sim.jump();
  advance(3.8, 0, 16);
  sim.jump(); // no air jump
  advance(3.8, 0, 24);
  advance(0, 0, 60);
  expect(p.x).toBeGreaterThan(51.5);
  expect(sim.feet).toBeCloseTo(0.58, 2);
  expect(p.streetY).toBeCloseTo(0.58, 2);
  sim.reset(p, [{ x: 52.5, z: 50, w: 3, d: 4, h: 0.58 }]);
  advance(3.8, 0, 85);
  expect(sim.feet).toBeCloseTo(0, 2);
  expect(p.streetY).toBeUndefined();
});
it("stops the head under an overhang with a walkable gap below it", () => {
  const blocks = [{ x: 50, z: 50, w: 4, d: 4, h: 0.1, base: 2.1 }];
  const { sim, advance } = visit({ x: 50, z: 50 }, blocks);
  expect(safe("city", 50, 50, blocks)).toBe(true);
  sim.jump();
  let high = 0;
  for (let i = 0; i < 70; i++) {
    advance(0, 0);
    high = Math.max(high, sim.feet);
  }
  expect(high).toBeCloseTo(0.3, 1);
  expect(sim.feet).toBeCloseTo(0, 2);
});
it.each([0, 1] as const)(
  "jumps on station %i and lands on the raised deck",
  (deck) => {
    const { sim, advance } = visit({
      deck,
      x: deck ? 505 : 5,
      z: deck ? -604 : -96,
    });
    sim.jump();
    advance(0, 0, 23);
    expect(sim.feet).toBeCloseTo(10.14, 1);
    advance(0, 0, 45);
    expect(sim.feet).toBeCloseTo(9.4, 2);
  },
);

it("supports a jump onto a generated bench in each of the original 400 downtown cells", async () => {
  const { create } = await import("./city");
  const { Scene } = await import("three");
  const city = create(new Scene());
  try {
    for (let x = -950; x < 1000; x += 100)
      for (let z = -950; z < 1000; z += 100) {
        const tile = city.tile(x, z, true);
        try {
          const { sim, advance, p } = visit({ x: x - 38, z }, tile.blocks);
          sim.jump();
          advance(3.8, 0, 33);
          advance(0, 0, 38);
          expect(sim.feet, "cell " + x + "," + z).toBeCloseTo(0.585, 2);
          expect(Math.abs(p.x - (x - 36))).toBeLessThan(0.4);
          sim.dispose();
        } finally {
          tile.dispose();
        }
      }
  } finally {
    city.dispose();
  }
}, 30000);
