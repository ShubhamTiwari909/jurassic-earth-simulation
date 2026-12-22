import { it, expect } from "vitest";
import { nearestRigs, reactions } from "./crowd-detail";
const target = (x: number) => ({ x, z: 0, hp: 80, kind: 0 });
it("reserves near rigs for threats even at the end of a dense wave", () => {
  const list = Array.from({ length: 1200 }, (_, i) => target(1200 - i));
  const slots = nearestRigs(list, target(0), 1198, 6, list[1196]);
  expect([...slots.keys()]).toEqual([1197, 1195, 1194, 1193, 1199, 1198]);
  expect(new Set(slots.values()).size).toBe(6);
  expect(list[0].x).toBe(1200);
});
it("reacts immediately and releases the pose without affecting a replacement", () => {
  const sample = reactions(),
    a = target(1);
  expect(sample(a, 1)).toBe(0);
  a.hp -= 20;
  expect(sample(a, 2)).toBe(1);
  expect(sample(target(1), 2)).toBe(0);
  expect(sample(a, 2.12)).toBeCloseTo(0.25);
  expect(sample(a, 2.25)).toBe(0);
});
