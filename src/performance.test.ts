import { expect, it } from "vitest";
import { FrameBudget } from "./performance";
it("backs off quickly, ignores pauses and recovers slowly", () => {
  const b = new FrameBudget();
  b.sample(5);
  expect(b.scale).toBe(1);
  for (let i = 0; i < 100; i++) b.sample(0.1);
  expect(b.scale).toBe(0.65);
  for (let i = 0; i < 100; i++) b.sample(0.016);
  expect(b.scale).toBe(0.65);
  for (let i = 0; i < 150; i++) b.sample(0.016);
  expect(b.scale).toBeCloseTo(0.7);
});
it("measures slow software frames even below one fps", () => {
  const b = new FrameBudget();
  expect(b.sample(2)).toBe(true);
  expect(b.fps).toBe(0.5);
});
