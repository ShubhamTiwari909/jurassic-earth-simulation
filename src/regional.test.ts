import { expect, it } from "vitest";
import { initial, restore, type Pose } from "./navigation";
import { railAction, lines, regionalTrain } from "./regional";
import { fleet, advanceFleet } from "./fleet";
it("boards, saves and exits at every regional station in both directions", () => {
  for (const [rail, line] of lines.entries()) {
    for (let i = 0; i < line.count; i++) {
      const a = line.first + 1000 * i;
      const p: Pose = {
        ...initial(),
        x: line.vertical ? line.axis + 12 : a,
        z: line.vertical ? a : line.axis + 12,
      };
      railAction(p)!.run();
      expect(p.rail).toBe(rail);
      p.time += 14;
      const { x, z } = regionalTrain(rail, p.time);
      Object.assign(p, { x, z });
      expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
      railAction(p)!.run();
      expect(p.rail).toBeUndefined();
      expect(Math.abs((line.vertical ? p.z : p.x) - a)).toBe(1000);
    }
  }
});
it("runs NPC buses in both directions in the outer districts", () => {
  const vehicles = fleet(3500, 3500);
  for (const vertical of [true, false])
    for (const sign of [-1, 1]) {
      const b = vehicles.find(
        (b) =>
          b.model === 4 &&
          b.vertical === vertical &&
          b.sign === sign &&
          Math.abs(b.x) > 3000 &&
          Math.abs(b.z) > 3000,
      )!;
      const key = vertical ? "z" : "x",
        before = b[key];
      advanceFleet(vehicles, { x: 0, z: 0, w: 1, d: 1 }, 0.1, [], 0);
      expect((b[key] - before) * sign).toBeGreaterThan(0);
    }
});
