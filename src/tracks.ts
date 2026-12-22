import type { Pose } from "./navigation";
import { half, schedule, track } from "./transit";
import { lines, regionalTrain } from "./regional";
import { localLine, onboard, service } from "./rail-clock";

// Walkable railway surfaces. The renderer draws the same beams in transit.ts
// and regional.ts; this module only describes where feet and trains can be.
export type Slab = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  top: number;
  yaw: number;
};
export type Launch = {
  y: number;
  vx: number;
  vy: number;
  vz: number;
  tumble: number;
};
export const loopTop = 8.8;
export const deckTop = (line: number) => lines[line].y - 0.54;
const pieces = Array.from({ length: 320 }, (_, i) => {
  const a = track((i * 2 * half) / 320),
    b = track(((i + 1) * 2 * half) / 320);
  return {
    x: (a.x + b.x) / 2,
    z: (a.y + b.y) / 2,
    yaw: Math.atan2(a.y - b.y, b.x - a.x),
    length: a.distanceTo(b),
  };
});
const stations = [
  { x: 0, z: -100, side: 1 },
  { x: 500, z: -600, side: -1 },
] as const;
// Along and across coordinates of a point on a straight regional line.
function local(line: number, x: number, z: number) {
  const l = lines[line];
  return l.vertical
    ? { along: z, across: x - l.axis }
    : { along: x, across: z - l.axis };
}
function world(line: number, along: number, across: number) {
  const l = lines[line];
  return l.vertical
    ? { x: l.axis + across, z: along }
    : { x: along, z: l.axis + across };
}
function platformAt(line: number, along: number) {
  const l = lines[line],
    i = Math.round((along - l.first) / 1000);
  return i < 0 || i >= l.count ? undefined : l.first + i * 1000;
}
export function slabs(x: number, z: number, range = 44) {
  const result: Slab[] = [];
  for (const p of pieces)
    if (Math.hypot(p.x - x, p.z - z) < range)
      result.push({ ...p, w: p.length + 0.3, d: 3.25, h: 0.6, top: loopTop });
  for (const [line, l] of lines.entries()) {
    const { along, across } = local(line, x, z);
    if (Math.abs(across) > range) continue;
    const from = Math.max(l.first - 100, along - range),
      to = Math.min(l.first + (l.count - 1) * 1000 + 100, along + range);
    if (to <= from) continue;
    const add = (a: number, b: number, c: number, wide: number, top: number) =>
      result.push({
        ...world(line, (a + b) / 2, c),
        w: l.vertical ? wide : b - a,
        d: l.vertical ? b - a : wide,
        h: 0.7,
        top,
        yaw: 0,
      });
    add(from, to, 0, 4.1, deckTop(line));
    const stop = platformAt(line, along);
    if (stop !== undefined && Math.abs(stop - along) < range + 21)
      add(stop - 21, stop + 21, 5.4, 7, l.y);
  }
  return result;
}
// Highest railway surface at a point that is not above the given height.
export function trackFloor(x: number, z: number, y: number) {
  let top = 0;
  for (const s of slabs(x, z, 8)) {
    if (s.top > y || s.top < top) continue;
    const dx = x - s.x,
      dz = z - s.z,
      c = Math.cos(s.yaw),
      n = Math.sin(s.yaw);
    if (
      Math.abs(dx * c - dz * n) <= s.w / 2 &&
      Math.abs(dx * n + dz * c) <= s.d / 2
    )
      top = s.top;
  }
  return top;
}
export function onTracks(p: Pose) {
  const y = p.streetY;
  if (y === undefined || y < loopTop - 0.3 || y > 24) return false;
  const top = trackFloor(p.x, p.z, y + 0.4);
  return top > 0 && y - top < 1.2;
}

const loopTrain = (p: Pose) => schedule(service(p, localLine, p.time));
function heading(d: number) {
  const a = track(d - 0.1),
    b = track(d + 0.1),
    n = a.distanceTo(b) || 1;
  return { x: (b.x - a.x) / n, z: (b.y - a.y) / n };
}
// A passing train throws the runner clear of the beam. It never kills.
export function struck(p: Pose, feet: number): Launch | undefined {
  if (feet < 8) return;
  const throwClear = (x: number, z: number, side: number, speed: number) => ({
    y: feet + 0.1,
    vx: x * Math.min(9, 3 + speed * 0.4) - z * side * 6,
    vy: 4.4,
    vz: z * Math.min(9, 3 + speed * 0.4) + x * side * 6,
    tumble: 1.7,
  });
  if (feet < 12.4) {
    const { d } = loopTrain(p);
    for (let o = -18; o <= 18; o += 1.5) {
      const q = track(d + o),
        dx = p.x - q.x,
        dz = p.z - q.y;
      if (Math.hypot(dx, dz) > 1.75) continue;
      const h = heading(d + o);
      return throwClear(h.x, h.z, dz * h.x - dx * h.z >= 0 ? 1 : -1, 14);
    }
  }
  for (const [line, l] of lines.entries()) {
    if (feet < l.y - 1 || feet > l.y + 3.05) continue;
    const { along, across } = local(line, p.x, p.z);
    if (Math.abs(across) > 1.95) continue;
    const t = service(p, line, p.time),
      q = regionalTrain(line, t),
      now = local(line, q.x, q.z).along;
    if (Math.abs(along - now) > 18.2) continue;
    const next = regionalTrain(line, t + 0.1),
      v = (local(line, next.x, next.z).along - now) * 10;
    if (Math.abs(v) < 0.5) continue;
    const s = Math.sign(v),
      x = l.vertical ? 0 : s,
      z = l.vertical ? s : 0;
    // Positive across is +x on a vertical line and +z on a horizontal one.
    const side = (across >= 0 ? 1 : -1) * (l.vertical ? -s : s);
    return throwClear(x, z, side, Math.abs(v));
  }
}

type Action = { label: string; run: () => Launch | undefined };
const still = (y: number): Launch => ({ y, vx: 0, vy: 0, vz: 0, tumble: 0 });
export function trackAction(p: Pose): Action | undefined {
  if (onboard(p)) {
    const speed =
      p.cab?.speed ??
      (p.rail === undefined
        ? Math.max(
            0,
            (schedule(service(p, localLine, p.time) + 0.1).d -
              schedule(service(p, localLine, p.time)).d) *
              10,
          )
        : (() => {
            const t = service(p, p.rail!, p.time),
              a = regionalTrain(p.rail!, t),
              b = regionalTrain(p.rail!, t + 0.1);
            return Math.hypot(a.x - b.x, a.z - b.z) * 10;
          })());
    const moving = speed > 1;
    return {
      label: moving ? "Jump off the train" : "Step onto the tracks",
      run() {
        // Leave through the rear door, onto the beam behind the last car.
        let x: number, z: number, y: number, dir: { x: number; z: number };
        if (p.rail === undefined) {
          const { d } = schedule(service(p, localLine, p.time)),
            q = track(d - 20.5);
          dir = heading(d - 20.5);
          x = q.x;
          z = q.y;
          y = loopTop;
        } else {
          const l = lines[p.rail],
            q = regionalTrain(p.rail, service(p, p.rail, p.time));
          dir = l.vertical ? { x: 0, z: q.dir } : { x: q.dir, z: 0 };
          x = q.x - dir.x * 20;
          z = q.z - dir.z * 20;
          y = deckTop(p.rail);
        }
        delete p.rail;
        delete p.deck;
        delete p.cab;
        Object.assign(p, {
          x,
          z,
          yaw: Math.atan2(-dir.x, -dir.z),
          pitch: -0.1,
        });
        const v = Math.min(7, speed * 0.35);
        return {
          y: y + 0.05,
          vx: dir.x * v,
          vy: moving ? 1.8 : 0,
          vz: dir.z * v,
          tumble: moving ? 1.3 : 0,
        };
      },
    };
  }
  if (p.deck === 0 || p.deck === 1) {
    const { d } = loopTrain(p),
      s = stations[p.deck],
      gap = Math.abs(d - (p.deck ? half : 0));
    if (Math.min(gap, 2 * half - gap) < 60) return;
    return {
      label: "Step onto the tracks",
      run() {
        delete p.deck;
        p.z = s.z;
        return still(loopTop + 0.05);
      },
    };
  }
  const y = p.streetY ?? 0;
  if (y > loopTop - 0.3 && y < 9.8)
    for (const [index, s] of stations.entries())
      if (Math.abs(p.x - s.x) < 18.5 && Math.abs(p.z - s.z) < 1.8)
        return {
          label: "Climb to the platform",
          run() {
            delete p.streetY;
            p.deck = index as 0 | 1;
            p.z = s.z + 3 * s.side;
            return undefined;
          },
        };
  for (const [line, l] of lines.entries()) {
    const { along, across } = local(line, p.x, p.z),
      stop = platformAt(line, along);
    if (stop === undefined || Math.abs(stop - along) > 21) continue;
    if (y < 0.5 && Math.hypot(along - stop, across - 12) < 4)
      return {
        label: "Stairs up to the tracks",
        run() {
          Object.assign(p, world(line, stop, 5.4));
          return still(l.y + 0.05);
        },
      };
    if (Math.abs(y - l.y) < 0.4 && across > 2.1 && across < 9)
      return {
        label: "Stairs down to the street",
        run() {
          Object.assign(p, world(line, stop, 12));
          delete p.streetY;
          return still(0);
        },
      };
  }
}
