import { afterEach, expect, it } from "vitest";
import { CityPhysics } from "./physics";
import { initial, restore, type Pose } from "./navigation";
import { level, flightX } from "./storey";
import { towers, type Tower } from "./venues";
import { travel } from "./lift-state";
// Lets the runner report between long tests.
afterEach(() => new Promise<void>((done) => setTimeout(done, 5)));
function setup(v: Tower, x = 0, z = 3, floor = 0) {
  const p: Pose = {
    ...initial(),
    x: v.x + x,
    z: v.z + z,
    elevation: level * floor,
  };
  const sim = new CityPhysics();
  sim.reset(p, []);
  const step = (vx: number, vz: number, n: number) => {
    for (let i = 0; i < n; i++) {
      p.time += 1 / 60;
      sim.step(p, vx / 60, vz / 60, 1 / 60, []);
    }
  };
  const reload = () => {
    const saved = restore("city", JSON.stringify({ version: 1, p }));
    expect(saved).toEqual(p);
    Object.assign(p, saved);
    sim.reset(p, []);
  };
  const lift = () => sim.interior!.lift!;
  const finish = () => {
    for (let i = 0; lift().busy && i < 640; i++) step(0, 0, 1);
    expect(lift().busy).toBe(false);
  };
  return { p, step, sim, lift, reload, finish };
}
it.each(towers)(
  "rides to every floor at $name, walks out and back and descends",
  (v) => {
    const { p, step, sim, lift, reload, finish } = setup(v);
    try {
      step(0, -3, 220);
      expect(lift().canChoose).toBe(true);
      for (let i = 1; i < v.floors.length; i++) {
        lift().choose(i);
        step(0, 3, 105);
        expect(p.elevation).toBeGreaterThan((i - 1) * level + 0.4);
        expect(p.elevation).toBeLessThan(i * level - 0.4);
        expect(p.z).toBeCloseTo(v.z - 8, 2);
        reload();
        finish();
        expect(p.elevation).toBeCloseTo(i * level, 2);
        step(0, 3, 206);
        expect(p.z).toBeGreaterThan(v.z + 2);
        expect(lift().inside).toBe(false);
        expect(p.elevation).toBeCloseTo(i * level, 2);
        reload();
        step(0, -3, 206);
        expect(lift().canChoose).toBe(true);
      }
      lift().choose(0);
      finish();
      step(0, 3, 390);
      expect(p.elevation).toBeUndefined();
      expect(p.lift).toBeUndefined();
      expect(p.z).toBeGreaterThan(v.z + 10);
    } finally {
      sim.dispose();
    }
  },
  30000,
);
it("holds an unoccupied landing shut until the called car arrives", () => {
  const { p, step, sim, lift, reload, finish } = setup(towers[2], 0, -4, 4);
  try {
    step(0, -3, 90);
    expect(p.z - towers[2].z).toBeGreaterThan(-5.6);
    const call = lift().call();
    expect(call?.label).toMatch(/Call/);
    call!.run();
    step(0, -3, 100);
    expect(p.z - towers[2].z).toBeGreaterThan(-5.6);
    expect(p.elevation).toBeCloseTo(4 * level, 2);
    reload();
    finish();
    step(0, -3, 50);
    expect(lift().canChoose).toBe(true);
  } finally {
    sim.dispose();
  }
});
it("climbs every flight at Aurora Hall, reloads on flights and returns by lift", () => {
  const v = towers[2];
  const { p, step, sim, lift, reload, finish } = setup(v, flightX, 7);
  try {
    for (let i = 1; i < v.floors.length; i++) {
      step(0, -3, 148);
      expect(p.elevation).toBeGreaterThan((i - 1) * level + 1.9);
      reload();
      step(0, -3, 164);
      expect(p.elevation).toBeCloseTo(i * level, 2);
      step(-3, 0, 37);
      if (i < v.floors.length - 1) {
        step(0, 3, 256);
        step(3, 0, 37);
      }
    }
    step(0, 3, Math.round((v.z - 4.9 - p.z) * 20));
    step(-3, 0, Math.round((p.x - v.x) * 20));
    expect(p.x).toBeCloseTo(v.x, 1);
    step(0, -3, 32);
    lift().call()!.run();
    finish();
    step(0, -3, 50);
    lift().choose(0);
    finish();
    expect(p.elevation).toBeCloseTo(0, 2);
  } finally {
    sim.dispose();
  }
}, 30000);
it("rejects missing, mismatched and out-of-range elevator data", () => {
  const v = towers[0],
    s = { from: 1, to: 3, elapsed: 1.7 };
  const p = { ...initial(), x: v.x, z: v.z - 8, elevation: travel(s).height };
  for (const lift of [
    undefined,
    null,
    { ...s, to: 9 },
    { ...s, elapsed: -1 },
    { ...s, elapsed: 0 },
  ]) {
    expect(
      restore("city", JSON.stringify({ version: 1, p: { ...p, lift } })),
    ).toEqual(initial());
  }
});
