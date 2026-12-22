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
import { resolve } from "./quality";
it("prefers an explicit preset and safely recovers missing settings", () => {
  expect(resolve("low", "ultra", false).tier).toBe("low");
  expect(resolve(null, "ultra", true).effects).toBe(true);
  expect(resolve("bad", "bad", true).tier).toBe("low");
  expect(resolve(null, "auto", false).tier).toBe("medium");
});
it("reduces load after two windows and slowly recovers unless locked", () => {
  const b = new FrameBudget(30),
    locked = new FrameBudget(30, true);
  for (let i = 0; i < 40; i++) {
    b.sample(0.05);
    locked.sample(0.05);
  }
  expect(b.scale).toBe(0.9);
  expect(locked.scale).toBe(1);
  for (let i = 0; i < 550; i++) b.sample(0.02);
  expect(b.scale).toBeCloseTo(0.95);
});
