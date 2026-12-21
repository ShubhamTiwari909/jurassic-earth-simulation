import { it, expect } from "vitest";
import { route, rect, clear, Pathfinder } from "./pathfinding";
import { stairFoot } from "./gait";
import { start, end, steps, level, stairHeight } from "./storey";
import { CityPhysics } from "./physics";
import { initial } from "./navigation";

const from = { x: -4, z: 0 },
  to = { x: 4, z: 0 },
  bounds = rect(0, 0, 5);
it("finds a traversable route around staggered walls and never clips a corner", () => {
  const walls = [rect(-1.5, -2, 0.4, 3.1), rect(1.5, 2, 0.4, 3.1)];
  const path = route(from, to, bounds, walls);
  expect(path.length).toBeGreaterThan(3);
  expect(path.at(-1)).toEqual(to);
  path.forEach((p, i) =>
    expect(clear(i ? path[i - 1] : from, p, walls)).toBe(true),
  );
  expect(clear({ x: -2, z: 1.19 }, { x: -1, z: 0.87 }, walls)).toBe(false);
});
it("waits when sealed and takes the shortcut when a movable obstacle clears", () => {
  const plan = new Pathfinder();
  expect(
    plan.next(from, to, bounds, [rect(0, 0, 0.1, 6)], 0.016),
  ).toBeUndefined();
  expect(plan.next(from, to, bounds, [], 0.016)).toEqual(to);
  const blocker = rect(0, 0, 0.5, 1);
  const via = plan.next(from, to, bounds, [blocker], 0.2)!;
  expect(Math.abs(via.z)).toBeGreaterThan(1);
  expect(
    plan.next(from, to, bounds, [blocker, rect(via.x, via.z, 0.25)], 0.2)?.z,
  ).toBe(-via.z);
});
it("holds the planted shoe on each tread during both ascent and descent", () => {
  for (let n = 0; n < steps; n++)
    for (const direction of [-1, 1]) {
      for (const fraction of [0.1, 0.5, 0.9]) {
        const z = start - ((n + fraction) * (start - end)) / steps;
        const foot = stairFoot(z, n % 2 ? 1 : -1, direction);
        expect(foot.height + stairHeight(z)).toBeCloseTo(
          ((n + 1) * level) / steps,
          5,
        );
        expect(z - foot.reach * direction).toBeCloseTo(
          start - ((n + 0.5) * (start - end)) / steps,
          5,
        );
      }
    }
});
it("diverts a street walker around a barricade and rejoins the scheduled route", () => {
  const p = { ...initial(), x: 2, z: -12 };
  const blocks = [{ x: -2.65, z: -14, w: 2.8, d: 0.7 }];
  const sim = new CityPhysics();
  try {
    sim.reset(p, blocks);
    let offset = 0;
    for (let n = 0; n < 650; n++) {
      p.time += 1 / 60;
      sim.step(p, 0, 0, 1 / 60, blocks);
      const w = sim.snapshot().find((a) => a.id === 0)!;
      if (Math.abs(w.z + 14) < 0.33)
        offset = Math.max(offset, Math.abs(w.x + 2.65));
    }
    const w = sim.snapshot().find((a) => a.id === 0)!;
    expect(offset).toBeGreaterThan(1.7);
    expect(w.z).toBeGreaterThan(-8);
    expect(w.x).toBeCloseTo(-2.65, 1);
  } finally {
    sim.dispose();
  }
});
