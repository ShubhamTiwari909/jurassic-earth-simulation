import { expect, it } from "vitest";
import { drive, home, models, motion, obstructed } from "./driving";
import { restore } from "./navigation";
it.each(models)(
  "accelerates, steers, brakes, reverses and saves $name",
  (model) => {
    const i = models.indexOf(model),
      p = { ...home(i), time: 0, pitch: 0, vehicle: i },
      v = motion();
    for (let j = 0; j < 120; j++) drive(p, i, v, 1, 0, false, 0, 1 / 60, []);
    expect(v.speed).toBeGreaterThan(7);
    expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
    drive(p, i, v, 1, -1, false, 0, 1 / 60, []);
    expect(p.yaw).toBeGreaterThan(0);
    for (let j = 0; j < 180; j++) drive(p, i, v, 0, 0, true, 0, 1 / 60, []);
    expect(v.speed).toBeCloseTo(0);
    drive(p, i, v, -1, 0, false, 0, 1 / 60, []);
    expect(v.speed).toBeLessThan(0);
  },
);
it("sweeps against thin obstacles at speed and protects the plaza", () => {
  const p = home(0),
    v = { ...motion(), speed: 56 };
  for (let j = 0; j < 10; j++)
    drive(p, 0, v, 1, 0, false, 0, 1 / 60, [{ x: p.x, z: 60, w: 6, d: 0.05 }]);
  expect(p.z).toBeGreaterThan(62.27);
  expect(v.speed).toBe(0);
  expect(obstructed({ x: 0, z: 0, yaw: 0 }, 1, [])).toBe(true);
});
it("extends stopping distance on wet roads", () => {
  function stop(rain: number) {
    const p = home(2),
      v = { ...motion(), speed: 22 };
    for (let j = 0; j < 250; j++) drive(p, 2, v, 0, 0, true, rain, 1 / 60, []);
    return p.z;
  }
  expect(stop(1)).toBeLessThan(stop(0));
});
