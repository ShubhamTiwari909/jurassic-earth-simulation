import { expect, it } from "vitest";
import {
  bays,
  cameraDistance,
  drive,
  home,
  models,
  motion,
  obstructed,
} from "./driving";
import { restore } from "./navigation";
it.each(models)(
  "accelerates, steers, brakes, reverses and saves $name",
  (model) => {
    const i = models.indexOf(model),
      p = { ...home(i), time: 0, pitch: 0, vehicle: i },
      v = motion();
    for (let j = 0; j < 120; j++) drive(p, i, v, 1, 0, false, 0, 1 / 60, []);
    expect(v.speed).toBeGreaterThan(i === 4 ? 5 : 7);
    expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
    drive(p, i, v, 1, -1, false, 0, 1 / 60, []);
    expect(p.yaw).toBeGreaterThan(0);
    for (let j = 0; j < 180; j++) drive(p, i, v, 0, 0, true, 0, 1 / 60, []);
    expect(v.speed).toBeCloseTo(0);
    drive(p, i, v, -1, 0, false, 0, 1 / 60, []);
    expect(v.speed).toBeLessThan(0);
  },
);
it("sweeps against thin obstacles at speed and protects the portal", () => {
  const p = home(0),
    v = { ...motion(), speed: 56 };
  for (let j = 0; j < 10; j++)
    drive(p, 0, v, 1, 0, false, 0, 1 / 60, [{ x: p.x, z: 60, w: 6, d: 0.05 }]);
  expect(p.z).toBeGreaterThan(62.27);
  expect(v.speed).toBe(0);
  expect(obstructed({ x: 0, z: -32, yaw: 0 }, 1, [])).toBe(true);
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
it.each(models)(
  "drives $name off the avenue and across open ground",
  (model) => {
    const i = models.indexOf(model);
    const p = { x: 100, z: 150, yaw: -Math.PI / 2 },
      v = motion();
    for (let j = 0; j < 180; j++) drive(p, i, v, 1, 0, false, 0, 1 / 60, []);
    expect(p.x).toBeGreaterThan(i === 4 ? 111 : 115);
    expect(obstructed({ ...p, x: 4999 }, i, [])).toBe(true);
  },
);
it("keeps extra vehicles clear of generated city fixtures", async () => {
  const { create } = await import("./city");
  const { Scene } = await import("three");
  const city = create(new Scene());
  const transit = (await import("./transit")).create(new Scene());
  const overlaps = [];
  for (let x = -950; x < 1000; x += 100)
    for (let z = -950; z < 1000; z += 100) {
      const tile = city.tile(x, z, true);
      const track = transit.tile(x, z, true);
      tile.blocks.push(...track.blocks);
      track.dispose();
      for (const bay of bays) {
        if (Math.abs(bay.x - x) > 55 || Math.abs(bay.z - z) > 55) continue;
        if (obstructed(bay, bay.model, tile.blocks)) overlaps.push(bay);
      }
      tile.dispose();
    }
  city.dispose();
  transit.dispose();
  expect(overlaps).toEqual([]);
});
it("preserves extra parking identities and pulls the camera forward at walls", () => {
  const bay = 25,
    { x, z, yaw, model } = bays[bay];
  const p = { x, z, yaw, vehicle: model, vehicleBay: bay, time: 4, pitch: 0 };
  expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
  expect(
    cameraDistance({ x: 0, z: 0, yaw: 0 }, 7, [{ x: 0, z: 4, w: 6, d: 1 }]),
  ).toBeCloseTo(3.15);
});
it("transfers load, slips under the handbrake and settles the suspension", () => {
  const v = { ...motion(), speed: 20 },
    p = home(0);
  for (let i = 0; i < 20; i++) drive(p, 0, v, 0, 1, true, 0.4, 1 / 60, []);
  expect(v.frontLoad).toBeGreaterThan(0.52);
  expect(v.pitch).toBeLessThan(0);
  expect(Math.abs(v.slip)).toBeGreaterThan(0.02);
  for (let i = 0; i < 360; i++) drive(p, 0, v, 0, 0, true, 0, 1 / 60, []);
  expect(v.pitch).toBeCloseTo(0);
  expect(v.lean).toBeCloseTo(0);
  expect(v.slip).toBe(0);
});
it("retains motion in a grazing collision", () => {
  const p = { x: 0, z: 0, yaw: -0.2 },
    v = { ...motion(), speed: 15 };
  const walls = [{ x: 1.65, z: 0, w: 0.1, d: 30 }];
  for (let i = 0; i < 20 && !v.impact; i++)
    drive(p, 0, v, 0, 0, false, 0, 1 / 60, walls);
  expect(v.impact).toBeGreaterThan(0);
  expect(v.speed).toBeGreaterThan(9);
  expect(obstructed(p, 0, walls)).toBe(false);
});
import { instruments } from "./cockpit";
it("displays direction, road speed and bounded revs", () => {
  expect(instruments(-5, false)).toMatchObject({ gear: "R", kmh: 18 });
  expect(instruments(0, true).gear).toBe("N");
  expect(instruments(58, false).gear).toBe("6");
  expect(instruments(90, true).rpm).toBeLessThanOrEqual(100);
});

it.each([0, 1, 2, 3])(
  "keeps model %i responsive through braking and tight turns",
  (i) => {
    const p = home(i),
      v = { ...motion(), speed: 20 };
    for (let j = 0; j < 30; j++) drive(p, i, v, 0, -1, false, 0, 1 / 60, []);
    expect(p.yaw).toBeGreaterThan(0.58);
    const turn = p.yaw;
    for (let j = 0; j < 15; j++) drive(p, i, v, 0, -1, true, 0, 1 / 60, []);
    expect(p.yaw - turn).toBeGreaterThan(0.25);
    for (let j = 0; j < 75; j++) drive(p, i, v, 0, 0, true, 0, 1 / 60, []);
    expect(v.speed).toBe(0);
    expect(v.steer).toBe(0);
  },
);
it.each([0, 1, 2, 3])(
  "boosts model %i above its normal limit, drains and recharges",
  (i) => {
    const p = { x: 200, z: 800, yaw: 0 },
      v = { ...motion(), speed: models[i].top };
    for (let j = 0; j < 181; j++)
      drive(p, i, v, 1, 0, false, 0, 1 / 60, [], false, false, true);
    expect(v.speed).toBeGreaterThan(models[i].top);
    expect(v.speed).toBeLessThanOrEqual(models[i].top * 1.28);
    expect(v.nitro).toBeCloseTo(0);
    const before = v.speed;
    drive(p, i, v, 0, 0, false, 0, 1 / 60, []);
    expect(v.speed).toBeGreaterThan(before - 1);
    for (let j = 0; j < 660; j++) drive(p, i, v, 0, 0, true, 0, 1 / 60, []);
    expect(v.nitro).toBe(1);
  },
);
it("locks out jets on buses, in reverse and under braking", () => {
  for (const [model, speed, brake] of [
    [4, 10, false],
    [0, -3, false],
    [1, 10, true],
  ] as const) {
    const v = { ...motion(), speed };
    drive(
      home(model),
      model,
      v,
      1,
      0,
      brake,
      0,
      1 / 60,
      [],
      false,
      false,
      true,
    );
    expect(v.boosting).toBe(false);
    expect(v.nitro).toBe(1);
  }
});
