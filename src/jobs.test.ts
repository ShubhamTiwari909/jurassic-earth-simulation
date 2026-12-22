import { test, expect } from "vitest";
import { purchase, checkpoint, restore } from "./jobs";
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
