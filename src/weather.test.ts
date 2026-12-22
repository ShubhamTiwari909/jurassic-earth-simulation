import { it, expect } from "vitest";
import { forecast, sheltered } from "./weather";
it.each(["city", "earth", "zombie"] as const)(
  "restores storms and delays thunder in %s",
  (id) => {
    const sample = (t: number) => forecast(id, t, 0, 0);
    const t = Array.from({ length: 6000 }, (_, i) => i / 10).find(
      (t) => sample(t).flash > 0.3,
    )!;
    const a = sample(t);
    expect(Number.isFinite(t)).toBe(true);
    expect(a).toEqual(sample(t));
    expect(a.thunder).toBe(0);
    expect(sample(t + a.delay).thunder).toBeGreaterThan(0.25);
    expect(sample(450).wet).toBeGreaterThan(sample(450).rain);
  },
);
it("dampens sound in the new shops", () => {
  expect(sheltered(-167, 67)).toBe(true);
  expect(sheltered(-167, 84)).toBe(false);
});
