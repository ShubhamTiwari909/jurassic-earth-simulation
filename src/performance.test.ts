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
it("caps touch render targets in both orientations and preserves locked profiles", () => {
  const auto = new FrameBudget(60),
    fixed = new FrameBudget(60, true),
    ultra = resolve("ultra", null, true);
  for (const [w, h] of [
    [1366, 1024],
    [1024, 1366],
  ]) {
    const ratio = auto.ratio(ultra, true, w, h, 3);
    expect(w * h * ratio ** 2).toBeCloseTo(2100000);
    expect(fixed.ratio(ultra, true, w, h, 3)).toBe(2);
    expect(auto.ratio(ultra, false, w, h, 3)).toBe(2);
  }
});
it("responds to sustained severe overload within the first window", () => {
  const b = new FrameBudget(60);
  for (let i = 0; i < 11; i++) b.sample(0.1);
  expect(b.scale).toBeCloseTo(0.8);
  expect(b.ratio(resolve("low", null, true), true, 390, 844, 3)).toBeCloseTo(
    0.52,
  );
});
