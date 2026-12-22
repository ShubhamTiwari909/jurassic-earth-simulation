import { Scene } from "three";
import { it, expect } from "vitest";
import { motorPool } from "./vehicles";
import { models, bounds, obstructed } from "./driving";
import { initial, restore, type Pose } from "./navigation";

it.each(models)(
  "takes over, saves and re-parks $name without taking a garage slot",
  (model) => {
    const pool = motorPool(new Scene()),
      i = models.indexOf(model);
    const p: Pose = { ...initial(), x: 602.25, z: 30 };
    pool.sync(p);
    const target = {
      ...bounds({ x: p.x, z: p.z + model.d / 2 + 2, yaw: 0 }, i),
      axis: 600,
      vertical: true,
      sign: -1,
      model: i,
      speed: 5,
    };
    pool.buses.splice(0, pool.buses.length, target);
    const action = pool.action(p, []);
    expect(action?.label).toBe("Drive " + model.name);
    action!.run();
    expect(pool.buses).not.toContain(target);
    expect(pool.v.speed).toBe(5);
    expect(p.trafficVehicle).toBe(true);
    expect(p.vehicleBay).toBeUndefined();
    expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
    expect(pool.action(p, [])).toBeUndefined();
    pool.v.speed = 0;
    pool.action(p, [])!.run();
    expect(p.vehicle).toBeUndefined();
    expect(p.trafficVehicle).toBeUndefined();
    const parked = pool.parking.length;
    pool.action(p, pool.parking)!.run();
    expect(p.vehicle).toBe(i);
    expect(pool.parking.length).toBe(parked - 1);
    pool.dispose();
  },
);
it("bus cannot fit through car-height openings", () => {
  const p = { x: 111, z: 35, yaw: 0 },
    roof = [{ ...p, w: 6, d: 2, base: 2.5, h: 1 }];
  expect(obstructed(p, 0, roof)).toBe(false);
  expect(obstructed(p, 4, roof)).toBe(true);
});
