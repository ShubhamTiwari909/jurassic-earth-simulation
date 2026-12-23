import { expect, test } from "vitest";
import { safe } from "./navigation";
import { runtime } from "./runtime";
import { cab, kerbs, near, Shift, way } from "./shifts";

const drive = (s: Shift, seconds: number, p: object) => {
  const news: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 30) {
    const n = s.step(1 / 30, { ...s.goal, ...(p as { x: number; z: number }) });
    if (n) news.push(n);
  }
  return news;
};
test("a fare is picked up, paid and followed by another", () => {
  const s = new Shift("taxi", { x: 0, z: 0 }, () => 0.4);
  const at = s.goal;
  // Driving past does not count, neither does another car.
  expect(drive(s, 3, { ...at, vehicle: cab, speed: 9 })).toEqual([]);
  expect(drive(s, 3, { ...at, vehicle: 0, speed: 0 })).toEqual([]);
  expect(drive(s, 1.2, { ...at, vehicle: cab, speed: 0 })).toEqual(["in"]);
  expect(way(at, s.goal)).toBeGreaterThanOrEqual(150);
  // A steady 11 m/s along the grid is enough, even much later in the shift.
  expect(s.left).toBeGreaterThan(way(at, s.goal) / 11);
  const to = s.goal;
  expect(drive(s, 1.2, { ...to, vehicle: cab, speed: 0 })).toEqual(["paid"]);
  expect(s.earned).toBe(s.pay);
  expect(s.pay).toBeGreaterThan(20);
  expect(s.left).toBeUndefined();
});
test("bumps cost the tip and a late rider ends the shift", () => {
  const run = (impact: number) => {
    const s = new Shift("taxi", { x: 0, z: 0 }, () => 0.4);
    drive(s, 1.2, { ...s.goal, vehicle: cab });
    for (let i = 0; i < 3; i++)
      s.step(1 / 30, { x: 0, z: 0, vehicle: cab, impact });
    drive(s, 1.2, { ...s.goal, vehicle: cab });
    return s.pay;
  };
  expect(run(6)).toBeLessThan(run(0) - 10);
  const s = new Shift("taxi", { x: 0, z: 0 }, () => 0.4);
  drive(s, 1.2, { ...s.goal, vehicle: cab });
  expect(drive(s, 90, { x: 900, z: 900, vehicle: cab })).toEqual(["late"]);
  expect(s.over).toBe(true);
});
test("parcels fly from a moving motorcycle until the clock runs out", () => {
  const s = new Shift("courier", { x: 0, z: 0 }, () => 0.7);
  expect(s.left).toBeUndefined();
  for (let i = 0; i < 6; i++) {
    const p = { x: s.goal.x + near - 1, z: s.goal.z, vehicle: 2, speed: 20 };
    expect(s.step(1 / 30, p)).toBe("dropped");
    expect(s.left).toBeGreaterThan(8);
  }
  expect(s.done).toBe(6);
  expect(drive(s, 200, { x: 900, z: 900, vehicle: 2 })).toEqual(["out"]);
});
test("every kerb is free pavement", () => {
  const env = runtime("city");
  try {
    const bad = kerbs.filter(({ x, z }) => {
      env.stream(x, z);
      return !safe("city", x, z, env.blocks);
    });
    expect(bad).toEqual([]);
  } finally {
    env.dispose();
  }
});
