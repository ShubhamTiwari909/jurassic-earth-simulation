import { it, expect } from "vitest";
import { toggleCab, cabStatus, cabView, driveTrain } from "./cab";
import { initial, restore, type Pose } from "./navigation";
import { railAction } from "./regional";
import { transitAction } from "./journey";
import { service } from "./rail-clock";
const tick = (p: Pose, input = 1, brake = false) => {
  p.time += 1 / 60;
  driveTrain(p, 1 / 60, input, brake);
};
it.each([
  [0, -4300, -688],
  [1, 712, -3700],
  [2, 0, -89],
])(
  "drives line %i, brakes, reloads and stops exactly at each station",
  (line, x, z) => {
    const p: Pose = { ...initial(), x, z, time: 3 };
    if (line === 2) {
      transitAction(p)!.run();
      transitAction(p)!.run();
    } else railAction(p)!.run();
    toggleCab(p);
    expect(p.cab).toBeDefined();
    for (let i = 0; i < 200; i++) tick(p);
    expect(p.cab!.speed).toBeGreaterThan(5);
    expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
    for (let i = 0; i < 120; i++) tick(p, 0, true);
    expect(p.cab!.speed).toBe(0);
    const stopped = { x: p.x, z: p.z };
    for (let i = 0; i < 90; i++) tick(p, 0);
    expect(p.x).toBeCloseTo(stopped.x, 5);
    expect(p.z).toBeCloseTo(stopped.z, 5);
    for (let k = 0; k < (line === 2 ? 2 : 10); k++) {
      for (let i = 0; i < 6000; i++) {
        tick(p);
        if (p.cab!.hold === 3) break;
      }
      expect(p.cab!.hold).toBe(3);
      expect(p.cab!.speed).toBe(0);
      expect(cabStatus(p).docked).toBe(true);
      expect(Number.isFinite(cabView(p).yaw)).toBe(true);
      expect(service(p, (line + 1) % 3, p.time)).toBe(p.time);
      expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
    }
    toggleCab(p);
    expect(p.cab).toBeUndefined();
    expect((line === 2 ? transitAction(p) : railAction(p))!.label).toMatch(
      /Exit/,
    );
  },
);
