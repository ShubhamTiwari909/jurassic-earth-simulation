import { it, expect } from "vitest";
import { territory } from "./ecology";
it("herds scatter, predators rest after a catch and prey return", () => {
  const p = territory(0, 0);
  let flee = false,
    catchTime = 0;
  for (let i = 0; i < 2000; i++) {
    p.step(i / 30, 1 / 30);
    if (p.herd.some((a) => a.flee)) flee = true;
    if (!catchTime && p.resting) catchTime = i;
  }
  expect(flee).toBe(true);
  expect(catchTime).toBeGreaterThan(0);
  expect(p.herd.every((a) => Math.abs(a.x) < 23)).toBe(true);
});
