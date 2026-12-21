import { expect, it } from "vitest";
import * as C from "cannon-es";
import { initial, type Pose } from "./navigation";
import { level } from "./storey";
import { venues, floorCount } from "./venues";
import { highrise } from "./highrise";
import { publicTower } from "./west";
import { visitsAt, Visitors } from "./visits";

it.each(venues)(
  "guest routes clear the fixed furnishings and doors at $name",
  (v) => {
    const p: Pose = { ...initial(), x: v.x, z: v.z + 21 };
    const state = visitsAt(v, p);
    const traffic = new Visitors(v, state, new C.World());
    const high = "floors" in v;
    const floors = high ? floorCount(v) : 1;
    // Collect solid footprints from the render layout on each walkable level.
    const blockers = Array.from({ length: floors }, () => [] as number[][]);
    function obstacle(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) {
      for (let i = 0; i < floors; i++) {
        const base = i * level;
        if (
          y + h / 2 > base + 0.01 &&
          y - h / 2 < base + 1.8 &&
          Math.abs(x) < w / 2 + 2.5
        )
          blockers[i].push([x, z, w / 2, d / 2]);
      }
    }
    const noop = () => {};
    if (high) highrise(v, true, noop, obstacle);
    else
      publicTower(v, true, noop, (x, z, w, d, h = 5, base = 0) =>
        obstacle(x - v.x, base + h / 2, z - v.z, w, h, d),
      );
    const reached = new Set<number>();
    let returns = 0;
    try {
      for (let t = 0; t < 110 * 60 * floors; t++) {
        const first = state.guests[0];
        const previous = first.stage;
        traffic.step(p, 1 / 60, false);
        if (first.stage === "outside" && previous !== "outside") returns++;
        for (const g of state.guests) {
          if (g.z > 0 && g.z < 5) reached.add(g.floor);
          for (const [x, z, w, d] of blockers[g.floor]) {
            const dx = Math.max(0, Math.abs(g.x - x) - w),
              dz = Math.max(0, Math.abs(g.z - z) - d);
            if (dx * dx + dz * dz < 0.355 ** 2)
              throw Error(JSON.stringify({ g, x, z, w, d }));
          }
        }
        if (returns >= Math.max(1, floors - 1)) break;
      }
      expect(reached.size).toBe(floors);
      expect(returns).toBeGreaterThanOrEqual(Math.max(1, floors - 1));
    } finally {
      traffic.dispose();
    }
  },
);
