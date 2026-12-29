import { service } from "./rail-clock";
import * as T from "three";
import type { Pose } from "./navigation";
import type { World, Block } from "./types";
import { parts } from "./parts";
export const lines = [
  {
    name: "Crosstown",
    vertical: false,
    axis: -700,
    first: -4300,
    count: 10,
    y: 14,
  },
  {
    name: "Meridian",
    vertical: true,
    axis: 700,
    first: -3700,
    count: 8,
    y: 21,
  },
];
export const regionalPlaces = {
  "West rail": [-4300, -688],
  "East rail": [4700, -688],
  "North rail": [712, -3700],
  "South rail": [712, 3300],
  "Central interchange": [700, -688],
} as const;
function point(line: number, along: number, offset = 0) {
  const l = lines[line],
    side = l.axis + offset;
  return l.vertical ? { x: side, z: along } : { x: along, z: side };
}
const period = 40;
export function regionalTrain(line: number, time: number) {
  const l = lines[line],
    end = l.count - 1,
    segment = Math.floor(time / period) % (2 * end),
    local = time % period;
  const from = end - Math.abs(end - segment),
    dir = segment < end ? 1 : -1;
  const u = Math.max(0, (local - 8) / 32),
    along = l.first + (from + dir * u * u * (3 - 2 * u)) * 1000;
  return { ...point(line, along), from, dir, local };
}
export function validRail(p: Pose) {
  if (p.rail === undefined) return true;
  if (
    (p.rail !== 0 && p.rail !== 1) ||
    p.deck !== undefined ||
    p.express ||
    p.vehicle !== undefined ||
    p.elevation !== undefined ||
    p.streetY !== undefined
  )
    return false;
  const q = regionalTrain(p.rail, service(p, p.rail, p.time));
  return Math.hypot(q.x - p.x, q.z - p.z) < 0.01;
}
export function railAction(p: Pose) {
  if (
    p.deck !== undefined ||
    p.vehicle !== undefined ||
    p.elevation !== undefined ||
    p.streetY !== undefined
  )
    return;
  if (p.rail !== undefined) {
    const line = p.rail,
      l = lines[line],
      t = regionalTrain(line, service(p, line, p.time));
    const exit = t.local < 8,
      index = exit ? t.from : t.from + t.dir;
    return {
      label: (exit ? "Exit" : "Skip") + " · " + l.name + " " + (index + 1),
      run() {
        if (!exit) p.time += period - t.local + 1;
        Object.assign(p, point(line, l.first + index * 1000, 12), { pitch: 0 });
        delete p.rail;
      },
    };
  }
  for (const [line, l] of lines.entries()) {
    const index = Math.round(((l.vertical ? p.z : p.x) - l.first) / 1000);
    if (index < 0 || index >= l.count) continue;
    const stop = point(line, l.first + index * 1000, 12);
    if (Math.hypot(p.x - stop.x, p.z - stop.z) > 4) continue;
    return {
      label: "Board " + l.name + " · fast-forward",
      run() {
        let time = p.time;
        for (let k = 0; k < 2 * l.count; k++) {
          const t = regionalTrain(line, service(p, line, time));
          if (t.from === index && t.local < 8) break;
          time += period - t.local + 1;
        }
        const { x, z } = regionalTrain(line, service(p, line, time));
        Object.assign(p, {
          rail: line,
          time,
          x,
          z,
          pitch: -0.14,
          yaw: l.vertical ? -Math.PI / 2 : 0,
        });
      },
    };
  }
}
export function regional(
  scene: T.Scene,
  // Land that a mode puts in its way: no line and no trains there.
  away: (x: number, z: number) => boolean = () => false,
): World {
  const cars = lines.map((l, i) => {
    const b = parts(scene),
      color = i ? 0xf5b044 : 0x078a9d;
    for (const x of [-12, 0, 12]) {
      b.box(x, -0.18, 0, 11.7, 0.36, 3.3, 0x384650);
      b.box(x, 3, 0, 11.7, 0.28, 3.3, color);
      for (const side of [-1, 1]) {
        b.box(x, 0.42, side * 1.61, 11.7, 0.84, 0.09, color);
        b.box(x + side * 5.78, 1.5, 0, 0.13, 3, 3.25, 0xdce3db);
        for (let k = -2; k <= 2; k++)
          b.box(x + k * 2.4, 1.85, side * 1.61, 0.14, 2.2, 0.09, 0x304459);
      }
    }
    const m = b.finish();
    m.rotation.y = l.vertical ? -Math.PI / 2 : 0;
    return m;
  });
  return {
    update(t) {
      cars.forEach((car, i) => {
        const q = regionalTrain(i, t + (scene.userData.offsets?.[i] ?? 0));
        car.position.set(q.x, lines[i].y, q.z);
        car.visible = !away(q.x, q.z);
      });
    },
    tile(cx, cz) {
      const group = new T.Group(),
        blocks: Block[] = [];
      if (!away(cx, cz))
        lines.forEach((l, i) => {
          const along = l.vertical ? cz : cx;
          if (
            (l.vertical ? cx : cz) !== l.axis + 50 ||
            along < l.first - 50 ||
            along > l.first + (l.count - 1) * 1000 + 50
          )
            return;
          const b = parts(group);
          const box = (
            x: number,
            y: number,
            z: number,
            w: number,
            h: number,
            d: number,
            c: number,
          ) => {
            const q = point(i, along + x, z);
            b.box(q.x, y, q.z, l.vertical ? d : w, h, l.vertical ? w : d, c);
          };
          box(0, l.y - 1, 0, 100, 0.92, 4.1, 0x606c73);
          for (const side of [-1, 1]) {
            box(0, l.y - 0.44, side * 1.15, 100, 0.2, 0.15, 0x33383d);
            box(
              0,
              (l.y - 1) / 2,
              side * 9,
              l.vertical ? 0.9 : 1,
              l.y - 1,
              1,
              0xd6cfc1,
            );
            blocks.push({ ...point(i, along, side * 9), w: 1, d: 1, h: l.y });
          }
          box(0, l.y - 1.6, 0, 1.2, 0.65, 19, 0x879192);
          if ((along - 50 - l.first) % 1000 === 0) {
            box(-50, l.y - 0.35, 5.4, 42, 0.7, 7, 0xe4e0cd);
            box(-50, l.y + 4, 5.4, 42, 0.36, 7, i ? 0xf5b044 : 0x078a9d);
            box(-50, l.y / 2, 10, 3, l.y, 2, 0x416476);
            blocks.push({ ...point(i, along - 50, 10), w: 2, d: 2, h: l.y });
            for (let k = -18; k <= 18; k += 6)
              box(k - 50, l.y + 2, 8, 0.23, 4, 0.23, 0x324750);
          }
          b.finish();
        });
      return {
        group,
        blocks,
        dispose() {
          group.children.forEach((o) => dispose(o as T.InstancedMesh));
        },
      };
    },
    dispose() {
      cars.forEach(dispose);
    },
  };
  function dispose(m: T.InstancedMesh) {
    m.dispose();
    m.geometry.dispose();
    (m.material as T.Material).dispose();
  }
}
