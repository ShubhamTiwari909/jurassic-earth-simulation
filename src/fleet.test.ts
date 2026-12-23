import { it, expect } from "vitest";
import { type RoadUser, signal, advanceFleet, fleet } from "./fleet";
const far = { x: 300, z: 300, w: 1, d: 1 };
const car = () => ({
  axis: 100,
  vertical: true,
  sign: 1,
  model: 0,
  x: 97.75,
  z: 60,
  speed: 12,
  w: 2,
  d: 4,
});
it("alternates directions with an all-red clearance and brakes at red", () => {
  expect(signal(11, true)).toBe("amber");
  expect([true, false].map((v) => signal(14, v))).toEqual(["red", "red"]);
  const b = car();
  for (let i = 0; i < 600; i++) advanceFleet([b], far, 1 / 60, [], 15 + i / 60);
  expect(b.z).toBeCloseTo(88);
  expect(b.speed).toBeCloseTo(0);
  advanceFleet([b], far, 0.1, [], 30);
  expect(b.z).toBeGreaterThan(88);
});
it("queues behind a pedestrian without overlapping", () => {
  const b = car(),
    c = { ...car(), z: 46 };
  for (let i = 0; i < 450; i++)
    advanceFleet([b, c], far, 1 / 60, [{ ...far, x: b.x, z: 83 }], i / 60);
  expect(b.z).toBeCloseTo(79);
  expect(c.z).toBeLessThanOrEqual(73.51);
});
it("streams all vehicle types in outer districts", () => {
  const local = fleet(-3800, 2900, fleet(0, 0));
  const kinds = new Set(local.map((b) => b.model));
  expect(kinds.size).toBeGreaterThan(6);
  for (const basic of [2, 3, 4]) expect(kinds).toContain(basic);
});

const run = (
  cars: RoadUser[],
  seconds: number,
  obstacles: (typeof far)[] = [],
  start = 0,
) => {
  for (let i = 0; i < seconds * 30; i++)
    advanceFleet(cars, far, 1 / 30, obstacles, start + i / 30);
};
it.each([
  [300, -1],
  [400, 1],
])("follows a curved exit at z=%i", (cross, out) => {
  const b: RoadUser = { ...car(), z: cross - 35 };
  run([b], 3);
  expect(b.turn?.out).toBe(out);
  expect(Math.abs(Math.sin(b.yaw!))).toBeGreaterThan(0.01);
  run([b], 4, [], 3);
  expect(b.vertical).toBe(false);
  expect(b.sign).toBe(out);
  expect(b.z).toBeCloseTo(cross + out * 2.25);
  expect(b.w).toBeCloseTo(4);
});
it("waits for an oncoming vehicle before crossing its lane", () => {
  const b: RoadUser = { ...car(), z: 370 };
  const q = { ...car(), x: 102.25, z: 442, sign: -1 };
  run([b, q], 2.5);
  expect(b.z).toBeLessThanOrEqual(388.001);
  run([b, q], 7, [], 2.5);
  expect(b.vertical).toBe(false);
});
it("passes a stationary obstacle only when the adjacent lane is free", () => {
  const b: RoadUser = { ...car(), axis: 2400, x: 2397.75, z: 16 };
  const barrier = { ...far, x: b.x, z: 50, w: 2, d: 4 };
  const fast = { ...b, x: 2393.3, outer: true, z: 7, speed: 15 };
  run([b, fast], 0.3, [barrier]);
  expect(b.merge).toBeUndefined();
  run([b], 1, [barrier]);
  expect(b.merge).toBeDefined();
  expect(b.x).toBeGreaterThan(2393.3);
  run([b], 2, [barrier]);
  expect(b.outer).toBe(true);
  expect(b.z).toBeGreaterThan(50);
});
it("diverts around a closed block and returns to the original street", () => {
  const b: RoadUser = { ...car(), x: 197.75, axis: 200, z: 160 };
  const barrier = { ...far, x: b.x, z: 245, w: 3, d: 5 };
  const roads: number[] = [];
  for (let i = 0; i < 3000; i++) {
    advanceFleet([b], far, 1 / 30, [barrier], i / 30);
    if ((b.vertical ? b.axis : -b.axis) !== roads.at(-1))
      roads.push(b.vertical ? b.axis : -b.axis);
    if (roads.length === 5) break;
  }
  expect(roads).toEqual([200, -200, 100, -300, 200]);
  expect(b.sign).toBe(1);
  expect(b.z).toBeGreaterThan(300);
});
it("holds outside a blocked intersection and replans when a road opens", () => {
  const b: RoadUser = { ...car(), axis: 200, x: 197.75, z: 160 };
  const closed = [
    { ...far, x: b.x, z: 245 },
    { ...far, x: 155, z: 197.75 },
    { ...far, x: 245, z: 202.25 },
  ];
  run([b], 5, closed);
  expect(b.z).toBeCloseTo(188);
  run([b], 4, [], 5);
  expect(b.z).toBeGreaterThan(200);
  expect(b.vertical).toBe(true);
});

it("plans around street fixtures but allows overhead crossings", async () => {
  const { Scene } = await import("three");
  const { motorPool } = await import("./vehicles");
  const { initial } = await import("./navigation");
  const pool = motorPool(new Scene());
  const p = { ...initial(), x: 220, z: 180, time: 0 };
  pool.sync(p);
  const b = { ...car(), axis: 200, x: 197.75, z: 166 };
  pool.buses.splice(0, pool.buses.length, b);
  const obstacle = { x: b.x, z: 245, w: 2, d: 6, h: 1 };
  pool.step(p, 0.02, 0, 0, false, 0, [{ ...obstacle, base: 8 }]);
  expect(pool.buses[0].plan?.out).toBe(0);
  p.time = 1;
  pool.step(p, 0.02, 0, 0, false, 0, [obstacle]);
  expect(pool.buses[0].plan?.out).toBe(-1);
  pool.dispose();
});
