import { flight } from "./flight";
import { height, river } from "./geo";
import { expect, it } from "vitest";
import { initial, move, restore, type Pose } from "./navigation";
import {
  herd,
  route,
  clearOfHerd,
  clearance,
  yieldToVisitor,
} from "./wildlife";

it("keeps all four bodies clear of the arch and each other over a complete cycle", () => {
  let gap = Infinity;
  for (let n = 0; n < 96 * 60; n++) {
    const seconds = n / 60;
    for (const [i, a] of herd.entries()) {
      const { center, z } = route(i, seconds);
      gap = Math.min(gap, clearance(i, seconds, 0, -32));
      for (const [j] of herd.entries())
        if (i !== j)
          gap = Math.min(gap, clearance(j, seconds, center, z) - 3.08 * a.size);
    }
  }
  expect(gap).toBeGreaterThan(1);
});
it("stops the visitor at the moving trunk, including long input steps", () => {
  const a = route(0, 0);
  const p = { ...initial(), x: a.center, z: a.z + 5 };
  move("earth", p, 0, -10, []);
  expect(p.z - a.z).toBeGreaterThan(1.65);
  expect(p.z - a.z).toBeLessThan(1.8);
});
it("yields, remembers delays after reload, then resumes once clear", () => {
  const p: Pose = { ...initial(), x: 0, z: -14 };
  const dt = 1 / 60;
  let gap = Infinity;
  for (let n = 0; n < 96 * 60; n++) {
    yieldToVisitor(p, dt);
    p.time += dt;
    gap = Math.min(gap, clearance(0, p.time - (p.delays?.[0] ?? 0), p.x, p.z));
  }
  expect(gap).toBeGreaterThan(0);
  expect(gap).toBeLessThan(0.5);
  expect(p.delays![0]).toBeGreaterThan(60);
  expect(p.delays![1]).toBe(0);
  const saved = restore("earth", JSON.stringify({ version: 1, p }));
  expect(saved).toEqual(p);
  saved.z = 0;
  yieldToVisitor(saved, dt);
  const before = route(0, saved.time - saved.delays![0]);
  saved.time += dt;
  expect(route(0, saved.time - saved.delays![0]).center).toBeGreaterThan(
    before.center,
  );
  expect(saved.delays).toEqual(p.delays);
  expect(clearOfHerd(saved, saved.x, saved.z)).toBe(true);
  expect(
    restore(
      "earth",
      JSON.stringify({ version: 1, p: { ...p, delays: [-1, 0, 0, 0] } }),
    ),
  ).toEqual(initial());
});

it("keeps the fliers over the river and lifts them near the visitor", () => {
  let min = Infinity,
    max = 0;
  for (let n = 0; n < 1200; n++)
    for (const i of [0, 1]) {
      const t = n / 60;
      const a = flight(i, t, -500, 100);
      const b = flight(i, t, a.x, a.z);
      min = Math.min(
        min,
        a.y - Math.max(0, height("earth", a.x, a.z)),
        b.y - a.y,
      );
      max = Math.max(max, Math.abs(a.x - river(a.z)));
    }
  expect(min).toBeGreaterThan(1.7);
  expect(max).toBeLessThan(6);
});

it("offers food only within reach and holds the chosen animal through reload", async () => {
  const { feedAction, muzzle } = await import("./wildlife");
  const p: Pose = { ...initial(), x: 700, z: 600 };
  expect(feedAction(p)).toBeUndefined();
  const target = muzzle(0, p);
  p.x = target.x;
  p.z = target.z + 5.5;
  feedAction(p)!.run();
  expect(p.meal?.animal).toBe(0);
  for (let i = 0; i < 120; i++) {
    yieldToVisitor(p, 1 / 60);
    p.time += 1 / 60;
  }
  const saved = restore("earth", JSON.stringify({ version: 1, p }));
  expect(saved.meal).toEqual(p.meal);
  expect(feedAction(saved)).toBeUndefined();
  expect(muzzle(0, saved)).toEqual(target);
  for (let i = 0; i < 240; i++) {
    yieldToVisitor(saved, 1 / 60);
    saved.time += 1 / 60;
  }
  expect(saved.meal).toBeUndefined();
  expect(muzzle(0, saved).x).toBeGreaterThan(target.x);
});

it("lets a rider back out when the mount is larger than the gap beside the river herd", () => {
  const a = route(0, 0);
  const p: Pose = { ...initial(), x: a.center, z: a.z + 2, mount: 15 };
  move("earth", p, 0, -1, []);
  expect(p.z).toBe(a.z + 2);
  move("earth", p, 0, 2, []);
  expect(p.z).toBeCloseTo(a.z + 4);
});
