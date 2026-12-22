import { it, expect } from "vitest";
import { activity, escapeRoute, exposure, molten } from "./eruption";
import { initial, restore, type Pose } from "./navigation";
import { caldera, ventDistance } from "./geo";
import { follow } from "./bond";
const start = 10 - activity(10).age;
it("varies start times, warns before blast, then lava recedes", () => {
  const sample = (t: number) => activity(start + t);
  expect(activity(10, 1).age).not.toEqual(activity(10, 2).age);
  expect(sample(48).age).not.toEqual(sample(0).age);
  expect(sample(-1).warning).toBeGreaterThan(0);
  expect(sample(-1).power).toBe(0);
  expect(sample(0.2).blast).toBeGreaterThan(0.5);
  expect(sample(6).surge).toBeGreaterThan(0.5);
  expect(sample(23).surge).toBe(0);
});
it("widens molten channels while keeping Ember Peak safe", () => {
  let spread = 0;
  for (let x = -30; x < 30; x += 0.1) {
    if (
      molten(caldera.x + x * 10, caldera.z + 1190, 1) &&
      !molten(caldera.x + x * 10, caldera.z + 1190, 0)
    )
      spread++;
  }
  expect(spread).toBeGreaterThan(0);
  expect(molten(caldera.x, caldera.z + 1700, 1)).toBe(false);
});
it("applies contact damage, saves injuries and recovers away from lava", () => {
  const p: Pose = { ...initial(), x: caldera.x, z: caldera.z, time: start + 6 };
  expect(exposure(p, 108, 104, 0.2)).toBe(false);
  p.mount = "sky";
  expect(exposure(p, 104, 104, 0.2)).toBe(false);
  delete p.mount;
  expect(p.health).toBeUndefined();
  expect(exposure(p, 104, 104, 0.2)).toBe(true);
  expect(p.health).toBeLessThan(95);
  expect(restore("earth", JSON.stringify({ version: 1, p }))).toEqual(p);
  p.z += 1700;
  const health = p.health;
  exposure(p, 0, 0, 1);
  expect(p.health).toBe(health);
  p.time += 5;
  exposure(p, 0, 0, 2);
  expect(p.health).toBeUndefined();
});
it("sends the ridge herd and following animals away from the vent", () => {
  for (let i = 0; i < 6; i++) {
    const range = (t: number) => {
      const a = escapeRoute(i, start + t);
      return ventDistance(a.x, a.z);
    };
    expect(escapeRoute(i, start).running).toBe(true);
    expect(range(6)).toBeGreaterThan(range(-4) + 15);
    expect(range(28)).toBeLessThan(range(6) - 15);
  }
  const b = { x: caldera.x, z: caldera.z + 110, trust: 3, fed: 0, stay: false };
  const p: Pose = {
    ...initial(),
    time: start + 1,
    bond: b,
    x: b.x,
    z: b.z - 5,
  };
  follow(p, 0.1);
  expect(b.z).toBeGreaterThan(p.z + 5);
});
