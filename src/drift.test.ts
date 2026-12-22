import { expect, it } from "vitest";
import * as T from "three";
import { motion, home, drive } from "./driving";
import { tyreSmoke } from "./tyre-smoke";
import { revs } from "./powertrain";
it.each([0, 1, 2, 3])("slides model %i under power then recovers", (i) => {
  const v = { ...motion(), speed: 18 },
    p = home(i);
  for (let j = 0; j < 40; j++) drive(p, i, v, 1, 1, true, 0, 1 / 60, []);
  expect(v.speed).toBeGreaterThan(14);
  expect(v.skid).toBeGreaterThan(0.2);
  expect(Math.abs(v.slip)).toBeLessThanOrEqual(i >= 2 ? 0.39 : 0.67);
  const slip = Math.abs(v.slip);
  for (let j = 0; j < 8; j++) drive(p, i, v, 1, -1, false, 0, 1 / 60, []);
  expect(Math.abs(v.slip)).toBeLessThan(slip * 0.5);
  expect(v.skid).toBe(0);
});
it("excludes straight stops, reversing and buses", () => {
  for (const [i, speed, turn] of [
    [1, 16, 0],
    [0, -7, 1],
    [4, 17, 1],
  ]) {
    const v = { ...motion(), speed },
      p = home(i);
    for (let j = 0; j < 20; j++) drive(p, i, v, 1, turn, true, 0, 1 / 60, []);
    expect(v.skid).toBe(0);
    expect(Math.abs(v.speed)).toBeLessThan(Math.abs(speed));
  }
});
it("emits a world-space pair then fades and releases its batch", () => {
  const scene = new T.Scene(),
    smoke = tyreSmoke(scene),
    p = home(0);
  smoke.step(1 / 60, p, 0, 1);
  expect(smoke.visible).toBe(true);
  const batch = scene.children[0] as T.Mesh;
  const origin = batch.geometry.attributes.birth;
  expect(origin.getX(0)).toBeLessThan(p.x);
  expect(origin.getX(1)).toBeGreaterThan(p.x);
  expect(origin.getZ(0)).toBeGreaterThan(p.z);
  smoke.step(1.1, p);
  expect(smoke.visible).toBe(false);
  smoke.dispose();
  expect(scene.children).toHaveLength(0);
});
it("distinguishes engines and drops revs at upshifts", () => {
  const hz = (model: number, speed: number) =>
    revs({ model, v: { ...motion(), speed, load: 1 } }).hz;
  expect(new Set([0, 1, 2, 3].map((i) => hz(i, 5))).size).toBe(4);
  expect(hz(0, 9)).toBeGreaterThan(hz(0, 10));
});
