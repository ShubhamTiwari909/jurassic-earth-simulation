import { it, expect } from "vitest";
import { signal, advanceFleet, fleet } from "./fleet";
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
  expect(new Set(local.map((b) => b.model)).size).toBe(5);
});
