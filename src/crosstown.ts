// The map of Crosstown Heat: the downtown streets with a military base cut
// into them. North is towards negative z. One unit is a metre.
import * as country from "./country";
import { stands } from "./columns";
import * as hoods from "./hoods";
import { pieces } from "./isle";
import { stones } from "./rock";
import { fits, plotAt } from "./plots";
import type { Block } from "./types";

export type Spot = { x: number; z: number };
// Nine city blocks make room for the base. Roads run around it.
export const base = { x0: 300, x1: 600, z0: 300, z1: 600 } as const;
export const inBase = (x: number, z: number, margin = 0) =>
  x > base.x0 + margin &&
  x < base.x1 - margin &&
  z > base.z0 + margin &&
  z < base.z1 - margin;
// Fence line, main gate and the gap that only a walker fits through.
export const fence = { x0: 314, x1: 586, z0: 314, z1: 586, tall: 4.2 } as const;
export const gate = { x: 450, z: fence.z0, wide: 11 } as const;
export const gap = { x: fence.x1, z: 536, wide: 2.4 } as const;
export const helipad = { x: 536, z: 492, r: 11 } as const;
export const armoury = { x: 450, z: 443 } as const;
export const powerBoxes: Spot[] = [
  { x: 362, z: 424 },
  { x: 497, z: 462 },
  { x: 566, z: 388 },
];
// Hangars open to the south, towards the runway.
export const hangars = [
  { x: 348, z: 500, w: 34, d: 28, h: 11 },
  { x: 392, z: 500, w: 34, d: 28, h: 11 },
] as const;
type Prop = Block & { h: number; look: string };
const at = (
  look: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  base = 0,
): Prop => ({ look, x, z, w, d, h, base });
const wire = (x: number, z: number, w: number, d: number) =>
  at("fence", x, z, w, d, fence.tall);
const middle = (a: number, b: number) => (a + b) / 2;
export const props: Prop[] = [
  // North side with the main gate.
  wire(
    middle(fence.x0, gate.x - gate.wide / 2),
    fence.z0,
    gate.x - gate.wide / 2 - fence.x0,
    0.4,
  ),
  wire(
    middle(gate.x + gate.wide / 2, fence.x1),
    fence.z0,
    fence.x1 - gate.x - gate.wide / 2,
    0.4,
  ),
  wire(450, fence.z1, 272, 0.4),
  wire(fence.x0, 450, 0.4, 272),
  // East side with the gap.
  wire(
    fence.x1,
    middle(fence.z0, gap.z - gap.wide / 2),
    0.4,
    gap.z - gap.wide / 2 - fence.z0,
  ),
  wire(
    fence.x1,
    middle(gap.z + gap.wide / 2, fence.z1),
    0.4,
    fence.z1 - gap.z - gap.wide / 2,
  ),
  at("booth", gate.x - 9, 319, 3, 3, 3),
  ...[0, 1, 2].flatMap((i) => [
    at("barrack", 340, 342 + i * 22, 34, 11, 5.4),
    at("barrack", 384, 342 + i * 22, 34, 11, 5.4),
  ]),
  at("command", 540, 350, 38, 20, 13),
  at("command", 540, 350, 16, 10, 18),
  at("armoury", armoury.x, 430, 24, 15, 6.4),
  ...hangars.flatMap(({ x, z, w, d, h }) => [
    at("hangar", x, z - d / 2, w, 0.8, h),
    at("hangar", x - w / 2, z, 0.8, d, h),
    at("hangar", x + w / 2, z, 0.8, d, h),
    at("roof", x, z, w + 1, d + 1, 1.2, h),
  ]),
  ...[0, 1, 2].map((i) => at("fuel", 562, 424 + i * 13, 9, 9, 7.5)),
  ...[
    [326, 326],
    [574, 326],
    [326, 574],
    [574, 574],
  ].map(([x, z]) => at("tower", x, z, 3.4, 3.4, 9.6)),
  ...powerBoxes.map((p) => at("power", p.x, p.z, 1.8, 1.1, 2)),
  // Cover for both sides.
  ...[
    [436, 330, 5, 1.1],
    [464, 336, 5, 1.1],
    [450, 352, 6, 1.1],
    [420, 398, 1.1, 5],
    [480, 398, 1.1, 5],
    [512, 520, 6, 1.1],
    [430, 520, 6, 1.1],
  ].map(([x, z, w, d]) => at("barrier", x, z, w, d, 1.05)),
  ...[
    [424, 466, 6, 2.6],
    [424, 472, 6, 2.6],
    [520, 404, 2.6, 6],
    [526, 404, 2.6, 6],
    [486, 372, 6, 2.6],
    [570, 556, 2.6, 6],
  ].map(([x, z, w, d], i) => at("crate" + (i % 3), x, z, w, d, 2.6)),
];
export const barrier: Block = {
  x: gate.x,
  z: gate.z,
  w: gate.wide,
  d: 0.5,
  h: 1.2,
};
// Guard posts. Two points make a patrol.
export const posts: [Spot, Spot?][] = [
  [{ x: 443, z: 322 }],
  [{ x: 457, z: 322 }],
  [
    { x: 410, z: 332 },
    { x: 410, z: 390 },
  ],
  [
    { x: 500, z: 340 },
    { x: 500, z: 395 },
  ],
  [{ x: 446, z: 440 }],
  [{ x: 455, z: 441 }],
  [
    { x: 372, z: 420 },
    { x: 372, z: 470 },
  ],
  [
    { x: 345, z: 522 },
    { x: 400, z: 522 },
  ],
  [
    { x: 526, z: 480 },
    { x: 526, z: 505 },
  ],
  [
    { x: 545, z: 482 },
    { x: 545, z: 505 },
  ],
  [
    { x: 556, z: 380 },
    { x: 556, z: 410 },
  ],
  [
    { x: 480, z: 552 },
    { x: 560, z: 552 },
  ],
  [
    { x: 488, z: 440 },
    { x: 488, z: 480 },
  ],
  [{ x: 528, z: 366 }],
];
export const workshop = { x: -133, z: 83 };
// The empty lot at the docks, where a helicopter can land.
export const lot = { x: -625, z: -250 };
export const places = {
  safe: { x: -88.5, z: 111.5, name: "Safe house", color: "#8fe9a8" },
  hospital: { x: 211.5, z: -188.5, name: "Hospital", color: "#ffffff" },
  station: { x: -211.5, z: -88.5, name: "Police station", color: "#6fa8ff" },
  arms: { x: -233, z: 84, name: "Longshot arms", color: "#ff9a5c" },
  spray: { x: -133, z: 64.4, name: "Quick coat", color: "#e58bff" },
  threads: { x: -67, z: 84, name: "Second Skin", color: "#ff9fd0" },
} as const;
// Tills that open for a drawn gun.
export const tills = [
  { x: 33, z: 84, name: "Halo Market" },
  { x: 233, z: 84, name: "Pixel Palace" },
  { x: -50, z: 84, name: "Meridian Mall" },
  { x: 167, z: 84, name: "Club Pulsar" },
];
// Ten cases hidden around the map.
export const cases: Spot[] = [
  { x: -11.5, z: -111.5 },
  { x: 288.5, z: -88.5 },
  { x: -311.5, z: 188.5 },
  { x: -188.5, z: -311.5 },
  { x: 111.5, z: 311.5 },
  { x: 411.5, z: -211.5 },
  { x: -411.5, z: -88.5 },
  { x: 348, z: 492 },
  { x: 578, z: 340 },
  { x: 11.5, z: 411.5 },
];
const step = 100;
// No road leads across the conservatory, through the base or into the sea.
export function open(ax: number, az: number, bx: number, bz: number) {
  const x = (ax + bx) / 2,
    z = (az + bz) / 2;
  if (Math.hypot(x, z) < 60) return false;
  return x >= hoods.coast && !inBase(x, z, 1) && !country.cleared(x, z);
}
// Junctions on the way between two spots, without the first one passed.
export function roadPath(from: Spot, to: Spot, reach = 12): Spot[] {
  const a = country.inland(from.x, from.z),
    b = country.inland(to.x, to.z);
  if (!a && !b) return streets(from, to, reach);
  if (a && b) return country.trail(from, to).way;
  // One of two roads leads out of the city.
  const [home, out] = a ? [to, from] : [from, to],
    legs = country.gates.map((gate) => {
      const { way, long } = country.trail(gate, out);
      return {
        gate,
        way,
        long: long + Math.abs(gate.x - home.x) + Math.abs(gate.z - home.z),
      };
    }),
    best = legs.reduce((m, n) => (n.long < m.long ? n : m)),
    way = [...streets(home, best.gate, Math.max(reach, 24)), ...best.way];
  return a ? way.reverse() : way;
}
function streets(from: Spot, to: Spot, reach: number): Spot[] {
  const cell = (n: number) => Math.round(n / step),
    snap = (p: Spot) => {
      let best = { x: cell(p.x), z: cell(p.z) },
        near = Infinity;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const x = cell(p.x) + i,
            z = cell(p.z) + j,
            d = Math.hypot(x * step - p.x, z * step - p.z);
          if (
            (x || z) &&
            x * step >= hoods.coast &&
            !country.cleared(x * step, z * step) &&
            !inBase(x * step, z * step, 1) &&
            d < near
          ) {
            near = d;
            best = { x, z };
          }
        }
      return best;
    },
    a = snap(from),
    b = snap(to),
    key = (x: number, z: number) => x + "," + z,
    parent = new Map<string, Spot | undefined>([[key(a.x, a.z), undefined]]),
    queue = [a];
  for (let i = 0; i < queue.length; i++) {
    const q = queue[i];
    if (q.x === b.x && q.z === b.z) {
      const path: Spot[] = [];
      for (let n: Spot | undefined = q; n; n = parent.get(key(n.x, n.z)))
        path.push({ x: n.x * step, z: n.z * step });
      return path.reverse();
    }
    const next: Spot[] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]
      .map(([i, j]) => ({ x: q.x + i, z: q.z + j }))
      // Try the direction of the goal first, for a natural way.
      .sort(
        (m, n) =>
          Math.hypot(m.x - b.x, m.z - b.z) - Math.hypot(n.x - b.x, n.z - b.z),
      );
    for (const n of next) {
      const k = key(n.x, n.z);
      if (
        parent.has(k) ||
        Math.abs(n.x - a.x) > reach ||
        Math.abs(n.z - a.z) > reach ||
        !open(q.x * step, q.z * step, n.x * step, n.z * step)
      )
        continue;
      parent.set(k, q);
      queue.push(n);
    }
  }
  return [];
}
// What this mode takes out of the city: the base and everything west of the
// coast road.
export const cleared = (x: number, z: number) =>
  inBase(x, z) || hoods.cleared(x) || country.cleared(x, z);
// Blocks without towers: the districts and the plots of walk-in buildings.
export const bare = (x: number, z: number) =>
  hoods.bare(x, z) || plotAt(x, z) >= 0;
// Everything solid that this mode adds to the city.
export const extra: Block[] = [
  ...props,
  ...hoods.props,
  ...pieces,
  ...stones,
  ...fits,
  ...country.solid,
  ...stands,
];
// The two ways through the fence, from the road to the yard.
const doors = {
  gate: [
    { x: gate.x, z: base.z0 },
    { x: gate.x, z: gate.z + 12 },
  ],
  gap: [
    { x: base.x1 - 3, z: gap.z },
    { x: gap.x - 7, z: gap.z },
  ],
} as const;
// The same way from door to door, without turning back at either end. It
// passes the fence through the gate or, on foot, through the gap.
export function wayTo(
  from: Spot,
  to: Spot,
  by: keyof typeof doors = "gap",
): Spot[] {
  const [road, yard] = doors[by],
    inside = inBase(from.x, from.z, 14);
  // Already in the opening: straight on.
  if (
    !inside &&
    inBase(to.x, to.z, 14) &&
    Math.hypot(from.x - yard.x, from.z - yard.z) <
      Math.hypot(road.x - yard.x, road.z - yard.z)
  )
    return [{ x: from.x, z: from.z }, yard, to];
  if (inside !== inBase(to.x, to.z, 14))
    return inside
      ? [{ x: from.x, z: from.z }, yard, ...wayTo(road, to)]
      : [...wayTo(from, road), yard, to];
  if (inside) return [{ x: from.x, z: from.z }, to];
  const way = [{ x: from.x, z: from.z }, ...roadPath(from, to), to];
  for (const end of [0, 1])
    while (way.length > 2) {
      const i = end ? way.length - 3 : 0,
        [a, b, c] = way.slice(i, i + 3);
      // A corner is no way back, not even one that is a little askew.
      const back = (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z);
      if (
        back >=
        -0.6 *
          Math.hypot(b.x - a.x, b.z - a.z) *
          Math.hypot(c.x - b.x, c.z - b.z)
      )
        break;
      way.splice(i + 1, 1);
    }
  return way;
}
