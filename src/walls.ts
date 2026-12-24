// Walls, gaps for doors and furniture of the buildings that can be walked into.
import type { Block } from "./types";

type Spot = { x: number; z: number };
export type Fit = Block & {
  h: number;
  look: string;
  paint?: number;
  // Which way the front of a thing looks.
  turn?: number;
  // The building it belongs to.
  site?: string;
};
export type Gap = [number, number];
export function builder(fits: Fit[], site?: string) {
  const put = (
    look: string,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    extra: Partial<Fit> = {},
  ) => fits.push({ look, x, z, w, d, h, base: 0, site, ...extra });
  // A straight wall from one end to the other. Above every gap the wall goes
  // on.
  function wall(
    look: string,
    a: Spot,
    b: Spot,
    h: number,
    paint: number,
    gaps: Gap[] = [],
    thick = 0.5,
    door = 3.2,
  ) {
    const along = a.z === b.z,
      lo = along ? Math.min(a.x, b.x) : Math.min(a.z, b.z),
      hi = along ? Math.max(a.x, b.x) : Math.max(a.z, b.z),
      part = (from: number, to: number, base: number, tall: number) => {
        const m = (from + to) / 2,
          l = to - from;
        if (l < 0.05) return;
        if (along) put(look, m, a.z, l, thick, tall, { base, paint });
        else put(look, a.x, m, thick, l, tall, { base, paint });
      };
    let at = lo;
    for (const [from, to] of [...gaps].sort((m, n) => m[0] - n[0])) {
      part(at, from, 0, h);
      part(from, to, door, h - door);
      at = to;
    }
    part(at, hi, 0, h);
  }
  // A wall of glass with a door in it.
  function front(
    a: Spot,
    b: Spot,
    h: number,
    paint: number,
    door: Gap,
    look = "wall",
  ) {
    const along = a.z === b.z,
      lo = (along ? Math.min(a.x, b.x) : Math.min(a.z, b.z)) + 0.6,
      hi = (along ? Math.max(a.x, b.x) : Math.max(a.z, b.z)) - 0.6;
    wall(look, a, b, h, paint, [[lo, hi]], 0.4);
    for (const [from, to] of [
      [lo, door[0]],
      [door[1], hi],
    ]) {
      const m = (from + to) / 2,
        l = to - from;
      if (l < 0.1) continue;
      if (along) put("pane", m, a.z, l, 0.16, 3.2);
      else put("pane", a.x, m, 0.16, l, 3.2);
    }
  }
  return { put, wall, front };
}
export const line = (n: number, from: number, step: number) =>
  Array.from({ length: n }, (_, i) => from + i * step);
