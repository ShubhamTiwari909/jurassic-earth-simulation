import { test, expect } from "vitest";
import { purchase, checkpoint, guide, restore, routes } from "./jobs";
test("deliver, reload, buy once, collect rent", () => {
  const a = restore(null),
    pickup = { x: -167, z: 84 },
    end = { x: -133, z: -116 };
  expect(purchase(a, 0)).toBe(false);
  a.job = 0;
  checkpoint(a, pickup);
  const b = restore(JSON.stringify({ ...a, version: 1 }));
  checkpoint(b, end);
  checkpoint(b, end);
  expect(b.cash).toBe(120);
  expect(purchase(b, 0)).toBe(true);
  b.job = 0;
  checkpoint(b, pickup);
  checkpoint(b, end);
  expect(purchase(b, 0)).toBe(false);
  expect(b.cash).toBe(145);
});
test("taxi requires driving, invalid step discarded", () => {
  const a = restore(null);
  a.job = 2;
  checkpoint(a, { x: -133, z: 84 });
  expect(a.step).toBe(0);
  checkpoint(a, { x: -133, z: 84, vehicle: 0 });
  expect(a.step).toBe(1);
  expect(restore(JSON.stringify({ ...a, version: 1, step: 9 }))).toEqual(
    restore(null),
  );
});

test("every step of every job says what to do and points the way", () => {
  for (const r of routes) {
    expect(r.todo).toHaveLength(r.stops.length);
    expect(r.done).toHaveLength(r.stops.length - 1);
  }
  const a = restore(null);
  expect(guide(a, { x: 0, z: 0 })).toBeUndefined();
  a.job = 0;
  // 20 m south of the shop, facing north, then facing east.
  const ahead = guide(a, { x: -167, z: 104, yaw: 0 })!;
  expect(ahead.title).toBe("Grocery delivery · Step 1 of 2");
  expect(ahead.text).toContain("collect the groceries");
  expect(ahead.distance).toBe(20);
  expect(ahead.turn).toBeCloseTo(0);
  const east = guide(a, { x: -167, z: 104, yaw: -Math.PI / 2 })!;
  expect(east.turn).toBeCloseTo(-Math.PI / 2);
});
test("a driving job leads to the closest parked vehicle first", () => {
  const a = restore(null);
  a.job = 2;
  const cars = [
    { x: 40, z: 0 },
    { x: -12, z: 5 },
  ];
  const walk = guide(a, { x: 0, z: 0 }, cars)!;
  expect([walk.x, walk.z]).toEqual([-12, 5]);
  expect(walk.text).toContain("press E");
  expect(guide(a, { x: 0, z: 0 }, cars, true)!.text).toContain("tap Drive");
  const ride = guide(a, { x: 0, z: 0, vehicle: 1 }, cars)!;
  expect([ride.x, ride.z]).toEqual([-133, 84]);
  expect(ride.text).toContain("Canal Parking");
});
