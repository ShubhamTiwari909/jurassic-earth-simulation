import { floorCount, venues } from "./venues";
import { expect, it } from "vitest";
import { initial, restore, type Pose } from "./navigation";
import { CityPhysics } from "./physics";
import { level, flightX } from "./storey";
import { runtime } from "./runtime";

function room(x: number, z: number, y = 0) {
  const sim = new CityPhysics(),
    p: Pose = { ...initial(), x, z, elevation: y };
  const blocks: never[] = [];
  const advance = (vx: number, vz: number, n: number) => {
    for (let frame = 0; frame < n; frame++) {
      p.time += 1 / 60;
      sim.step(p, vx / 60, vz / 60, 1 / 60, blocks);
    }
  };
  sim.reset(p, blocks);
  const reload = () => {
    const saved = restore("city", JSON.stringify({ version: 1, p }));
    expect(saved).toEqual(p);
    sim.reset(saved, blocks);
    Object.assign(p, saved);
  };
  return { sim, p, advance, reload };
}

it.each(venues)(
  "walks in from the street, climbs, explores, descends and exits at $name",
  (venue) => {
    const { x: center, z, key } = venue;
    const env = runtime("city");
    try {
      const p: Pose = { ...initial(), x: center, z: z + 21 };
      env.land(p);
      const walk = (vx: number, vz: number, n: number) => {
        for (let i = 0; i < n; i++) {
          p.time += 1 / 60;
          env.physics!.step(p, vx / 60, vz / 60, 1 / 60, env.blocks);
        }
      };
      walk(0, -3, 260);
      expect(p.elevation).toBeCloseTo(0, 2);
      walk(3, 0, 188);
      expect(p.x - center).toBeCloseTo(flightX, 1);
      walk(0, -3, 175);
      const mid = p.elevation!;
      expect(mid).toBeGreaterThan(2);
      expect(mid).toBeLessThan(3);
      walk(0, 0, 120);
      expect(p.elevation).toBeCloseTo(mid, 2);
      env.land(restore("city", JSON.stringify({ version: 1, p })));
      walk(0, -3, 151);
      expect(p.elevation).toBeCloseTo(level, 2);
      walk(-3, 0, 190);
      expect(p.x).toBeCloseTo(center, 0);
      expect(p.elevation).toBeCloseTo(level, 2);
      expect(p.items![key]).toHaveLength(2 * floorCount(venue));
      const saved = restore("city", JSON.stringify({ version: 1, p }));
      expect(saved).toEqual(p);
      env.land(saved);
      walk(3, 0, 190);
      walk(0, 3, 326);
      expect(p.elevation).toBeCloseTo(0, 2);
      walk(-3, 0, 188);
      walk(0, 3, 120);
      expect(p.z).toBeGreaterThan(z + 11);
      expect(p.elevation).toBeUndefined();
    } finally {
      env.dispose();
    }
  },
  15000,
);
it("stops at the upper balustrade, keeps a reload upstairs and guards the window", () => {
  const { advance, p, reload } = room(-27, -33, level);
  advance(3.8, 0, 120);
  reload();
  expect(p.x + 33).toBeCloseTo(8.04, 1);
  advance(0, 3.8, 240);
  expect(p.z).toBeLessThan(-23.35);
  expect(p.elevation).toBeCloseTo(level, 2);
});
it("picks up, carries and drops a crate, preserving the new transform", () => {
  const { advance, p, reload, sim } = room(-35, -25.3);
  advance(0, 0, 30);
  const crate = () => p.items![-33][0];
  const grab = sim.interior!.action(p);
  expect(grab?.label).toContain("crate");
  grab!.run();
  advance(1.5, 0, 80);
  expect(crate()[0]).toBeGreaterThan(-0.6);
  expect(crate()[1]).toBeGreaterThan(1);
  sim.interior!.action(p)!.run();
  advance(0, 0, 120);
  expect(crate()[1]).toBeCloseTo(0.31, 2);
  reload();
  expect(crate()[0]).toBeGreaterThan(-0.6);
});
it("allows a ball to fall from the landing and roll down the steps", () => {
  const { advance, p, reload } = room(-67, -40, level);
  const ball = () => p.items![-67][3];
  ball().splice(0, 3, flightX, level + 1, -3.6);
  reload();
  advance(0, 0, 20);
  expect(ball()[1]).toBeLessThan(level + 0.75);
  advance(0, 0, 540);
  expect(ball()[2]).toBeGreaterThan(4);
  expect(ball()[1]).toBeLessThan(1);
});
it("rejects impossible elevations and corrupt prop transforms", () => {
  for (const fields of [
    { elevation: 8 },
    { elevation: level, x: 0 },
    { items: { "-33": [[]] } },
    { elevation: level, deck: 0 },
  ]) {
    const p = { ...initial(), x: -33, z: -33, ...fields };
    expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(
      initial(),
    );
  }
});

it("pushes a loose ball with the visitor and saves the roll", () => {
  const { p, advance, reload } = room(-36.3, -25.3);
  advance(0, -1.5, 85);
  advance(0, 0, 55);
  const ball = p.items![-33][1];
  expect(ball[2]).toBeLessThan(4.5);
  expect(Math.abs(ball[6])).toBeLessThan(0.9999);
  reload();
});

it("stays inside the gallery window even at brisk speed", () => {
  const { p, advance } = room(-67, -33, level);
  advance(0, 3.8, 240);
  expect(p.elevation).toBeCloseTo(level, 2);
  expect(p.z).toBeCloseTo(-23.41, 1);
});

it("preserves an airborne visitor through the door and resumes the descent after reload", () => {
  const env = runtime("city");
  try {
    const p: Pose = { ...initial(), x: 67, z: -22.75 };
    env.land(p);
    const move = () => {
      p.time += 1 / 60;
      env.physics!.step(p, 0, -3.8 / 60, 1 / 60, env.blocks);
    };
    env.physics!.jump();
    for (let i = 0; i < 17; i++) move();
    expect(p.elevation).toBeGreaterThan(0.6);
    expect(p.streetY).toBeUndefined();
    const saved = restore("city", JSON.stringify({ version: 1, p }));
    expect(saved).toEqual(p);
    env.land(saved);
    for (let i = 0; i < 32; i++) move();
    expect(p.elevation).toBeCloseTo(0, 2);
  } finally {
    env.dispose();
  }
});
