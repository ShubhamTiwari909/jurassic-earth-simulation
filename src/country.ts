// The country east of Crosstown: hills, a small town, a lake, a forest, dirt
// tracks and a railway. Only inside Crosstown Heat. The height of the ground is
// a grid that the game and the picture share, so nothing floats or sinks.
import type { Block } from "./types";

type Spot = { x: number; z: number };
const { hypot, sin, cos, min, max, abs, sqrt } = Math;
const smooth = (a: number, b: number, v: number) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// The last street of the city, the land behind it, and how far one gets.
export const edge = 800;
export const land = { x0: 820, x1: 2400, z0: -1000, z1: 1000 } as const;
export const reach = { x1: 2150, z: 730 } as const;
export const inland = (x: number, z: number) =>
  x > land.x0 && x < land.x1 && z > land.z0 && z < land.z1;
// No city here.
export const cleared = (x: number, z: number) =>
  x > edge && x < land.x1 && abs(z) < land.z1;
export const pit = `at.x>${land.x0}.&&at.x<${land.x1}.&&abs(at.y)<${land.z1}.`;
// Turns the traffic round at the last street.
export const eastline: Block = { x: edge + 50, z: 0, w: 64, d: 2000 };

export const lake = { x: 1480, z: -260, a: 150, b: 105 } as const;
export const town = { x: 1545, z: 20, r: 140, y: 5 } as const;
export const rail = { x: 1250, y: 2.4, z0: -745, z1: 745 } as const;
export const peak = { x: 1960, z: 330, y: 74 } as const;
const farm = { x: 1420, z: 335, r: 95 };

// --- roads ---
export type Road = { name: string; w: number; dirt: boolean; at: Spot[] };
const p = (...n: [number, number][]) => n.map(([x, z]) => ({ x, z }));
const plans: {
  name: string;
  w: number;
  dirt: boolean;
  ring?: boolean;
  via: Spot[];
}[] = [
  {
    name: "Lake Road",
    w: 10,
    dirt: false,
    via: p(
      [800, 100],
      [920, 100],
      [1060, 75],
      [1180, 30],
      [1250, 18],
      [1330, 8],
      [1430, 0],
      [1545, 0],
      [1660, 0],
      [1760, -30],
      [1850, -110],
      [1890, -230],
      [1850, -370],
      [1740, -460],
      [1600, -480],
      [1450, -455],
      [1340, -425],
      [1250, -400],
      [1150, -350],
      [1050, -260],
      [930, -205],
      [800, -200],
    ),
  },
  {
    name: "Dust Loop",
    w: 7,
    dirt: true,
    ring: true,
    via: p(
      [1545, 60],
      [1550, 140],
      [1610, 230],
      [1640, 340],
      [1590, 450],
      [1480, 530],
      [1350, 545],
      [1250, 500],
      [1140, 440],
      [1090, 330],
      [1150, 230],
      [1250, 205],
      [1360, 190],
      [1460, 130],
    ),
  },
  {
    name: "Summit Track",
    w: 6.5,
    dirt: true,
    via: p(
      [1640, 60],
      [1720, 110],
      [1810, 170],
      [1840, 270],
      [1830, 390],
      [1900, 470],
      [2010, 470],
      [2070, 390],
      [2060, 280],
      [1990, 240],
      [1915, 265],
      [1900, 335],
      [1935, 372],
      [1960, 345],
    ),
  },
  {
    name: "Forest Track",
    w: 6,
    dirt: true,
    via: p(
      [1450, -455],
      [1430, -540],
      [1350, -610],
      [1230, -630],
      [1110, -600],
      [1000, -520],
      [960, -400],
      [1000, -290],
      [1050, -260],
    ),
  },
  {
    name: "Jetty Lane",
    w: 5.5,
    dirt: true,
    via: p([1480, 0], [1475, -60], [1470, -120]),
  },
];
// A smooth line through the points, one place every eight metres or so.
function curve(via: Spot[], ring = false): Spot[] {
  const n = via.length,
    get = (i: number) => (ring ? via[(i + n) % n] : via[max(0, min(n - 1, i))]),
    list: Spot[] = [];
  for (let i = 0; i < (ring ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)],
      k = max(1, Math.round(hypot(c.x - b.x, c.z - b.z) / 8));
    for (let j = 0; j < k; j++) {
      const t = j / k,
        mix = (a: number, b: number, c: number, d: number) =>
          0.5 *
          (2 * b +
            (c - a) * t +
            (2 * a - 5 * b + 4 * c - d) * t * t +
            (3 * b - a - 3 * c + d) * t * t * t);
      list.push({ x: mix(a.x, b.x, c.x, d.x), z: mix(a.z, b.z, c.z, d.z) });
    }
  }
  list.push(ring ? { ...list[0] } : { ...via[n - 1] });
  return list;
}
export const roads: Road[] = plans.map(({ via, ring, ...r }) => ({
  ...r,
  at: curve(via, ring),
}));

// --- the ground ---
const basin = (x: number, z: number) =>
  sqrt(((x - lake.x) / lake.a) ** 2 + ((z - lake.z) / lake.b) ** 2) +
  0.05 * sin(x * 0.05 + z * 0.03) +
  0.04 * sin(z * 0.07 - x * 0.02);
// Hills as they would be without anybody living there.
function wild(x: number, z: number) {
  let h =
    13 +
    12 * sin(x * 0.0062 + 0.8) * cos(z * 0.0068 + 0.4) +
    7 * sin(x * 0.0135 + z * 0.0085) +
    3 * sin(x * 0.027 - z * 0.024 + 1);
  h = h > 3 ? h : 3 * Math.exp((h - 3) / 3);
  // One tall hill, and mountains all around.
  const k = hypot(x - peak.x, z - peak.z);
  h += (peak.y - h) * smooth(230, 12, k);
  const wall = max(
    smooth(reach.z - 25, reach.z + 175, abs(z)),
    smooth(reach.x1 - 25, reach.x1 + 170, x),
  );
  h +=
    wall *
    (105 + 24 * sin(x * 0.017 + z * 0.006) + 13 * sin(z * 0.031 + x * 0.041));
  // Flat places: the town, the farm, and the lake with its shore.
  h +=
    (town.y - h) * smooth(town.r + 90, town.r, hypot(x - town.x, z - town.z));
  h += (6 - h) * smooth(farm.r + 80, farm.r, hypot(x - farm.x, z - farm.z));
  const e = basin(x, z);
  if (e < 2.1) h += (0.6 - h) * smooth(2.1, 1.12, e);
  if (e < 1.12) h += (-7 - h) * smooth(1.12, 0.72, e);
  // It meets the city and the far side at the height of the streets.
  return (
    h *
    smooth(land.x0 + 12, land.x0 + 150, x) *
    smooth(land.x1, land.x1 - 60, x) *
    smooth(land.z1, land.z1 - 60, abs(z))
  );
}
const cell = 10,
  nx = (land.x1 - land.x0) / cell,
  nz = (land.z1 - land.z0) / cell;
export const mesh = { cell, nx, nz } as const;
let grid: Float32Array | undefined;
// The height of every road along its way, without the small bumps.
const levels: number[][] = [];
function shape() {
  const g = new Float32Array((nx + 1) * (nz + 1));
  for (const r of roads) {
    const n = r.at.length,
      ring = r.name === "Dust Loop";
    let h = r.at.map(({ x, z }) => {
      const near = smooth(70, 14, abs(x - rail.x));
      const w = max(0, wild(x, z));
      return w + (rail.y - w) * near;
    });
    for (let k = 0; k < (r.dirt ? 9 : 26); k++)
      h = h.map((v, i) => {
        // Both ends stay where they are, and so do crossings of the railway.
        if ((!ring && (!i || i === n - 1)) || abs(r.at[i].x - rail.x) < 14)
          return v;
        const a = h[(i - 1 + n) % n],
          b = h[(i + 1) % n];
        return (a + 2 * v + b) / 4;
      });
    // No road climbs more than cars like. It rather cuts into the hill.
    const most = r.dirt ? 0.19 : 0.11;
    for (let k = 1; k < n * 2; k++)
      for (const [i, j] of [
        [k % n, (k - 1) % n],
        [(n * 2 - 1 - k) % n, (n * 2 - k) % n],
      ])
        if (ring || abs(i - j) === 1)
          h[i] = min(
            h[i],
            h[j] + most * hypot(r.at[i].x - r.at[j].x, r.at[i].z - r.at[j].z),
          );
    // Low humps on the dirt loop, made for jumping.
    if (ring)
      h = h.map((v, i) =>
        abs(r.at[i].x - rail.x) > 60 && i % 17 === 8 && i > 12 ? v + 1.7 : v,
      );
    levels.push(h);
  }
  // Tracks begin at the height of the road that they leave.
  const at = (q: Spot, not: number) => {
    let best = Infinity,
      y = 0;
    roads.forEach((r, k) => {
      if (k !== not)
        r.at.forEach((s, i) => {
          const d = hypot(s.x - q.x, s.z - q.z);
          if (d < best) [best, y] = [d, levels[k][i]];
        });
    });
    return best < 12 ? y : undefined;
  };
  roads.forEach((r, k) => {
    if (!k || r.name === "Dust Loop") return;
    for (const end of [0, r.at.length - 1]) {
      const y = at(r.at[end], k);
      if (y === undefined) continue;
      const by = y - levels[k][end];
      r.at.forEach((_, i) => {
        levels[k][i] += by * smooth(14, 0, abs(i - end));
      });
    }
  });
  // Every road presses its height into the cells around it.
  const near = new Float32Array(g.length).fill(1e9),
    pressed = new Float32Array(g.length);
  roads.forEach((r, k) =>
    r.at.forEach((q, i) => {
      const next = r.at[min(i + 1, r.at.length - 1)],
        y2 = levels[k][min(i + 1, r.at.length - 1)],
        dx = next.x - q.x,
        dz = next.z - q.z,
        l = dx * dx + dz * dz || 1,
        a = Math.floor((q.x - land.x0) / cell),
        b = Math.floor((q.z - land.z0) / cell);
      for (let u = max(0, a - 6); u <= min(nx, a + 7); u++)
        for (let v = max(0, b - 6); v <= min(nz, b + 7); v++) {
          const x = land.x0 + u * cell - q.x,
            z = land.z0 + v * cell - q.z,
            t = max(0, min(1, (x * dx + z * dz) / l)),
            d = max(0, hypot(x - t * dx, z - t * dz) - r.w / 2),
            n = v * (nx + 1) + u;
          if (d < near[n]) {
            near[n] = d;
            pressed[n] = levels[k][i] + (y2 - levels[k][i]) * t;
          }
        }
    }),
  );
  for (let v = 0; v <= nz; v++)
    for (let u = 0; u <= nx; u++) {
      const x = land.x0 + u * cell,
        z = land.z0 + v * cell,
        n = v * (nx + 1) + u;
      let h = wild(x, z);
      // A level bed for the rails, up to the mountains.
      if (abs(z) < rail.z1 + 20)
        h += (rail.y - h) * smooth(38, 11, abs(x - rail.x));
      if (near[n] < 60) h += (pressed[n] - h) * smooth(46, 8, near[n]);
      // The rim lies exactly at street level.
      g[n] = u && v && u < nx && v < nz ? h : 0;
    }
  return g;
}
export const heights = () => (grid ??= shape());
// The same triangles that are drawn.
export function hill(x: number, z: number) {
  if (!inland(x, z)) return 0;
  const g = heights(),
    a = (x - land.x0) / cell,
    b = (z - land.z0) / cell,
    u = min(nx - 1, Math.floor(a)),
    v = min(nz - 1, Math.floor(b)),
    s = a - u,
    t = b - v,
    n = v * (nx + 1) + u,
    p00 = g[n],
    p10 = g[n + 1],
    p01 = g[n + nx + 1],
    p11 = g[n + nx + 2];
  return s + t < 1
    ? p00 + (p10 - p00) * s + (p01 - p00) * t
    : p11 + (p01 - p11) * (1 - s) + (p10 - p11) * (1 - t);
}
// How steep it is towards x and towards z.
export function lean(x: number, z: number, r = 1.6) {
  return {
    x: (hill(x + r, z) - hill(x - r, z)) / (2 * r),
    z: (hill(x, z + r) - hill(x, z - r)) / (2 * r),
  };
}
// Metres to the middle of the nearest road, minus half its width.
export function roadside(x: number, z: number, most = 60) {
  let best = most;
  for (const r of roads)
    for (const q of r.at) {
      if (abs(q.x - x) > best + 12 || abs(q.z - z) > best + 12) continue;
      best = min(best, hypot(q.x - x, q.z - z) - r.w / 2);
    }
  return best;
}

// --- what people built ---
export type Piece = Block & {
  h: number;
  look: string;
  paint?: number;
  face?: "n" | "s";
  text?: string;
};
export const pieces: Piece[] = [];
const put = (
  look: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  o: Partial<Piece> = {},
) => {
  const q: Piece = {
    look,
    x,
    z,
    w,
    d,
    h: h + 0.6,
    // Everything reaches a little into the slope.
    base: hill(x, z) - 0.6,
    ...o,
  };
  pieces.push(q);
  return q;
};
export const spots = {
  store: { x: 1500, z: 14.5, name: "Ember General" },
  diner: { x: 1575, z: 14.5, name: "The Slow Spoon", color: "#ffb86b" },
  garage: { x: 1630, z: 13, name: "Second Gear", color: "#e58bff" },
  jetty: { x: 1470, z: -174, name: "Lake Ember", color: "#7fd8ff" },
  summit: { x: 1960, z: 330, name: "The Summit", color: "#ffffff" },
};
const walls = [0xd9c7a2, 0xb9694c, 0x7f9a94, 0xe4ddcb, 0xa88a63, 0x8c5a4a];
// Main street: the south side has the shops, the north side homes.
put("shop", 1500, 25, 17, 14, 5.2, {
  paint: 0xb9694c,
  face: "n",
  text: "EMBER GENERAL",
});
put("shop", 1537, 25, 15, 14, 4.6, {
  paint: 0x7f9a94,
  face: "n",
  text: "POST",
});
put("shop", 1575, 25, 20, 13, 4.2, {
  paint: 0xe4ddcb,
  face: "n",
  text: "THE SLOW SPOON",
});
put("canopy", 1630, 14, 14, 9, 0.5, {
  base: hill(1630, 14) + 4.3,
  h: 0.5,
  text: "SECOND GEAR",
});
for (const s of [-1, 1]) {
  put("post", 1630 + s * 5.8, 10.6, 0.4, 0.4, 4.4);
  put("post", 1630 + s * 5.8, 17.4, 0.4, 0.4, 4.4);
}
put("pump", 1630, 18.4, 1.1, 0.7, 1.7);
put("shop", 1630, 28, 18, 11, 4.4, {
  paint: 0xa88a63,
  face: "n",
  text: "GARAGE",
});
put("church", 1455, 34, 11, 19, 7, { paint: 0xf0ebdc, face: "n" });
put("steeple", 1455, 22, 5, 5, 15, { paint: 0xf0ebdc });
[1440, 1512, 1542, 1574, 1606, 1642].forEach((x, i) =>
  put("house", x, -21 - (i % 3) * 2, 11 + (i % 2) * 2, 10, 4.2, {
    paint: walls[(i * 5 + 1) % 6],
    face: "s",
  }),
);
put("tank", 1672, 38, 7, 7, 15);
// The farm with its barn, silos and a wind wheel.
put("barn", 1425, 330, 20, 30, 8.5, { paint: 0x9b3b2c, face: "s" });
put("silo", 1444, 320, 6, 6, 13);
put("silo", 1451.5, 323, 6, 6, 11);
put("house", 1392, 352, 13, 10, 4.4, { paint: 0xe4ddcb, face: "s" });
put("windmill", 1452, 372, 1.6, 1.6, 13);
for (const [x, z] of [
  [1404, 312],
  [1408, 311],
  [1406, 315],
])
  put("bale", x, z, 2, 1.7, 1.6);
// The lake: a jetty, a boat house and a hut for the angler.
const pier = (z0: number, z1: number) =>
  put("jetty", spots.jetty.x, (z0 + z1) / 2, 4, z1 - z0, 0.5, {
    base: -0.75,
    h: 0.5,
  });
pier(-178, -138);
put("hut", 1490, -128, 7, 6, 3.2, { paint: 0x6fb7b0, face: "n" });
// The halt of the freight train, its platform and signs.
put("platform", rail.x + 5.4, 120, 4.4, 60, 1.05);
put("hut", rail.x + 11, 120, 6, 9, 3.4, { paint: 0xb9694c, face: "n" });
// A radio mast on the summit, and logs in the forest.
put("mast", peak.x + 5, peak.z + 6, 1.4, 1.4, 32);
for (const [x, z] of [
  [1128, -572],
  [1131, -578],
  [1386, -566],
])
  put("logs", x, z, 7, 3, 2);

// --- trees and rocks ---
export type Tree = Spot & { y: number; h: number; kind: 0 | 1 | 2 };
export const trees: Tree[] = [];
export const rocks: (Spot & { y: number; r: number })[] = [];
const clash = (x: number, z: number, m: number) =>
  pieces.some((q) => abs(q.x - x) < q.w / 2 + m && abs(q.z - z) < q.d / 2 + m);
{
  let seed = 11;
  const dice = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 9000 && trees.length < 900; i++) {
    const x = land.x0 + 50 + dice() * (reach.x1 - land.x0 - 40),
      z = (dice() * 2 - 1) * (reach.z + 10),
      woods = max(
        smooth(330, 150, hypot((x - 1190) * 0.8, z + 540)),
        smooth(230, 90, hypot(x - 1030, z - 520)) * 0.8,
        smooth(260, 120, hypot(x - 1960, z + 560)) * 0.9,
        smooth(reach.z - 120, reach.z, abs(z)) * 0.7,
      ),
      open = smooth(1.05, 1.3, basin(x, z));
    if (dice() > (0.05 + 0.95 * woods) * open) continue;
    if (
      abs(x - rail.x) < 12 ||
      hypot(x - town.x, z - town.z) < town.r - 45 ||
      hypot(x - farm.x, z - farm.z) < 92 ||
      hypot(x - peak.x, z - peak.z) < 30 ||
      roadside(x, z, 9) < 5 ||
      clash(x, z, 4)
    )
      continue;
    trees.push({
      x,
      z,
      y: hill(x, z),
      h: 6.5 + dice() * 6.5,
      kind: woods > 0.35 ? (dice() < 0.86 ? 0 : 1) : dice() < 0.3 ? 0 : 1,
    });
  }
  for (let i = 0; i < 900 && rocks.length < 90; i++) {
    const x = land.x0 + 60 + dice() * (reach.x1 - land.x0 - 60),
      z = (dice() * 2 - 1) * reach.z,
      l = lean(x, z);
    if (
      hypot(l.x, l.z) < 0.16 ||
      basin(x, z) < 1.2 ||
      abs(x - rail.x) < 12 ||
      roadside(x, z, 9) < 6 ||
      clash(x, z, 3)
    )
      continue;
    rocks.push({ x, z, y: hill(x, z), r: 0.7 + dice() * 1.5 });
  }
}
// Everything solid. The mountains cannot be climbed.
const far = 170;
export const solid: Block[] = [
  ...pieces,
  ...trees.map((t) => ({
    x: t.x,
    z: t.z,
    w: 0.6,
    d: 0.6,
    h: t.h,
    base: t.y - 0.4,
  })),
  ...rocks.map((r) => ({
    x: r.x,
    z: r.z,
    w: r.r * 1.5,
    d: r.r * 1.5,
    h: r.r * 1.15,
    base: r.y - 0.4,
  })),
  ...[-1, 1].map((s) => ({
    x: (land.x0 + land.x1) / 2,
    z: s * (reach.z + (land.z1 - reach.z) / 2),
    w: land.x1 - land.x0,
    d: land.z1 - reach.z - 2,
    h: far + 20,
    base: -20,
  })),
  {
    x: (reach.x1 + land.x1) / 2,
    z: 0,
    w: land.x1 - reach.x1 - 2,
    d: land.z1 * 2,
    h: far + 20,
    base: -20,
  },
];
export const lamps = [1452, 1490, 1528, 1566, 1604, 1642].map((x, i) => ({
  x,
  z: i % 2 ? 8 : -8,
  base: hill(x, i % 2 ? 8 : -8),
  y: hill(x, i % 2 ? 8 : -8) + 4.6,
}));

// --- the freight train ---
// Straight through from tunnel to tunnel, with a stop at the halt.
export const cars = [15, 12, 12, 12, 12, 12, 12, 12].map((l, i) => ({
  l,
  // Boxes, flat wagons with crates, and tank wagons.
  look: i ? ["box", "flat", "tank", "flat"][(i - 1) % 4] : "engine",
}));
const gap = 1.2,
  total = cars.reduce((n, c) => n + c.l + gap, 0),
  cruise = 15,
  halt = 40,
  brake = 1.1,
  stay = 24;
// Seconds of one round, with a pause inside the mountain.
const slow = cruise / brake,
  roll = (cruise * slow) / 2,
  first = rail.z1 + 30 - (halt + roll),
  last = halt - roll - (rail.z0 - 30 - total),
  times = [first / cruise, slow, stay, slow, last / cruise];
export const round = times.reduce((a, b) => a + b, 0) + 30;
// Where the front is, and how fast it goes north.
export function engine(t: number): { z: number; v: number } | undefined {
  t %= round;
  const [a, b, c, d, e] = times;
  if (t < a) return { z: rail.z1 + 30 - t * cruise, v: cruise };
  t -= a;
  if (t < b)
    return {
      z: halt + roll - cruise * t + (brake * t * t) / 2,
      v: cruise - brake * t,
    };
  t -= b;
  if (t < c) return { z: halt, v: 0 };
  t -= c;
  if (t < d) return { z: halt - (brake * t * t) / 2, v: brake * t };
  t -= d;
  if (t < e) return { z: halt - roll - cruise * t, v: cruise };
}
export type Wagon = Block & { h: number; look: string };
export const wagons = (): Wagon[] =>
  cars.map((c) => ({
    x: rail.x,
    z: -1e5,
    w: 2.9,
    d: c.l,
    h: c.look === "flat" ? 0.9 : c.look === "engine" ? 3.6 : 2.9,
    base: rail.y + 0.5,
    look: c.look,
  }));
export function couple(list: Wagon[], t: number) {
  const f = engine(t);
  let z = f?.z ?? -1e5;
  for (const w of list) {
    w.z = z + w.d / 2;
    z += w.d + gap;
  }
  return f?.v ?? 0;
}
// Crates on the flat wagons: which wagon, and where on it.
export const crates = cars.flatMap((c, i) =>
  c.look === "flat" ? [-3.4, 0.6].map((u) => ({ i, u })) : [],
);
export const deckOf = rail.y + 0.5 + 0.9;
// Roads that cross the rails, for lights and barriers.
export const crossings: (Spot & { road: number; yaw: number })[] =
  roads.flatMap((r, road) =>
    r.at.flatMap((q, i) => {
      const n = r.at[i + 1];
      if (!n || (q.x - rail.x) * (n.x - rail.x) > 0 || q.x === rail.x)
        return [];
      const t = (rail.x - q.x) / (n.x - q.x);
      return [
        {
          road,
          x: rail.x,
          z: q.z + (n.z - q.z) * t,
          yaw: Math.atan2(-(n.x - q.x), -(n.z - q.z)),
        },
      ];
    }),
  );
// Whether the train is close to a crossing or on it.
export const closing = (z: number, t: number) => {
  const f = engine(t);
  return !!f && f.v > 0.5 && f.z < z + 85 && f.z + total > z - 6;
};

// --- places to go ---
// Where a cab or a friend with a car stops.
export const stops = (
  [
    [1520, -6.5, Math.PI / 2],
    [1463, -118, 0],
    [1552, 96, 0],
    [1655, 70, 0],
    [1262, 60, 0],
  ] as const
).map(([x, z, yaw]) => ({ x, z, yaw }));
// Vehicles that wait here: a van, two bikes for the dirt and a boat.
export const parked: {
  x: number;
  z: number;
  yaw: number;
  model?: number;
  boat?: boolean;
}[] = [
  { x: 1520, z: 6, yaw: -Math.PI / 2, model: 1 },
  { x: 1556, z: 72, yaw: Math.PI, model: 2 },
  { x: 1652, z: 78, yaw: -2.2, model: 2 },
  { x: 1612, z: -6, yaw: Math.PI / 2, model: 5 },
  { x: 1476.5, z: -166, yaw: 0, boat: true },
];
// Timed runs: gates along a road, and the seconds for a gold prize.
export type Trial = {
  name: string;
  line: string;
  at: Spot;
  gates: Spot[];
  gold: number;
  pay: number;
};
const along = (road: number, every: number, from = 0, to = 1e9) => {
  const { at } = roads[road],
    list: Spot[] = [];
  for (let i = from + every; i < min(to, at.length - 1); i += every)
    list.push(at[i]);
  const end = at[min(to, at.length - 1)];
  if (hypot(end.x - list.at(-1)!.x, end.z - list.at(-1)!.z) < 40) list.pop();
  return [...list, end];
};
const length = (from: Spot, gates: Spot[]) =>
  gates.reduce(
    ([n, a], b) => [n + hypot(b.x - a.x, b.z - a.z), b] as [number, Spot],
    [0, from] as [number, Spot],
  )[0];
const trial = (
  name: string,
  line: string,
  at: Spot,
  gates: Spot[],
  pace: number,
  pay: number,
): Trial => ({
  name,
  line,
  at,
  gates,
  gold: Math.round(length(at, gates) / pace) + 3,
  pay,
});
export const trials: Trial[] = [
  trial(
    "Dust Loop",
    "Once around the farm. The humps are there on purpose.",
    roads[1].at[2],
    along(1, 14, 2),
    15,
    400,
  ),
  trial(
    "To the Summit",
    "Up the hill, all the way to the mast.",
    roads[2].at[2],
    along(2, 12, 2),
    12,
    500,
  ),
  trial(
    "Once Around the Lake",
    "The whole Lake Road, from the town to the town.",
    { x: 1690, z: 0 },
    along(
      0,
      18,
      roads[0].at.findIndex((q) => q.x > 1690),
      roads[0].at.length - 4,
    ),
    22,
    700,
  ),
];

// --- fishing ---
export type Fish = {
  name: string;
  rare: number;
  lo: number;
  hi: number;
  pay: number;
};
export const fishes: Fish[] = [
  { name: "Silver roach", rare: 30, lo: 12, hi: 30, pay: 0.7 },
  { name: "Striped perch", rare: 24, lo: 15, hi: 42, pay: 0.9 },
  { name: "Bronze bream", rare: 16, lo: 25, hi: 60, pay: 1 },
  { name: "Night eel", rare: 10, lo: 40, hi: 95, pay: 1.2 },
  { name: "Lake trout", rare: 9, lo: 30, hi: 80, pay: 1.8 },
  { name: "Old pike", rare: 6, lo: 50, hi: 125, pay: 2 },
  { name: "Ember carp", rare: 3, lo: 45, hi: 100, pay: 4 },
  { name: "A rubber boot", rare: 5, lo: 27, hi: 31, pay: 0.1 },
];
// The mood of the lake: some only bite in the dark or in the rain.
export function bite(random: () => number, dark: boolean, rain: boolean) {
  const weight = fishes.map((f, i) =>
      i === 3
        ? f.rare * (dark ? 3 : 0.3)
        : i === 4 && rain
          ? f.rare * 3
          : f.rare,
    ),
    sum = weight.reduce((a, b) => a + b, 0);
  let n = random() * sum,
    i = 0;
  while (i < fishes.length - 1 && (n -= weight[i]) > 0) i++;
  const f = fishes[i],
    k = (random() + random()) / 2;
  return { i, cm: Math.round(f.lo + (f.hi - f.lo) * k) };
}

// --- ways ---
// Every place along the roads, linked to its neighbours and to other roads
// close by.
type Node = Spot & { road: number; to: { n: number; l: number }[] };
let net: Node[] | undefined;
function web() {
  const list: Node[] = [],
    link = (a: number, b: number) => {
      const l = hypot(list[a].x - list[b].x, list[a].z - list[b].z);
      list[a].to.push({ n: b, l });
      list[b].to.push({ n: a, l });
    };
  roads.forEach((r, road) => {
    const first = list.length;
    r.at.forEach((q, i) => {
      list.push({ ...q, road, to: [] });
      if (i) link(first + i - 1, first + i);
    });
  });
  for (let a = 0; a < list.length; a++)
    for (let b = a + 1; b < list.length; b++)
      if (
        list[a].road !== list[b].road &&
        hypot(list[a].x - list[b].x, list[a].z - list[b].z) < 11
      )
        link(a, b);
  // The town ends of the tracks lie on the main street or beside it.
  roads.forEach((r, road) => {
    if (!road) return;
    for (const end of [r.at[0], r.at[r.at.length - 1]]) {
      const a = list.findIndex(
        (q) => q.road === road && q.x === end.x && q.z === end.z,
      );
      if (list[a].to.some(({ n }) => list[n].road !== road)) continue;
      let b = -1,
        best = 90;
      list.forEach((q, i) => {
        const d = hypot(q.x - end.x, q.z - end.z);
        if (q.road !== road && d < best) [best, b] = [d, i];
      });
      if (b >= 0) link(a, b);
    }
  });
  return list;
}
const nearest = (q: Spot, road?: number) => {
  let best = Infinity,
    at = 0;
  (net ??= web()).forEach((n, i) => {
    const d = hypot(n.x - q.x, n.z - q.z);
    if (d < best && (road === undefined || n.road === road))
      [best, at] = [d, i];
  });
  return at;
};
// The way along the country roads, and how long it is.
export function trail(from: Spot, to: Spot): { way: Spot[]; long: number } {
  const a = nearest(from),
    b = nearest(to),
    list = net!,
    cost = new Map([[a, 0]]),
    back = new Map<number, number>(),
    open = [a];
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++)
      if (cost.get(open[i])! < cost.get(open[k])!) k = i;
    const [n] = open.splice(k, 1);
    if (n === b) break;
    for (const { n: m, l } of list[n].to) {
      const c = cost.get(n)! + l;
      if (c >= (cost.get(m) ?? Infinity)) continue;
      if (!cost.has(m)) open.push(m);
      cost.set(m, c);
      back.set(m, n);
    }
  }
  const way: Spot[] = [];
  for (let n: number | undefined = b; n !== undefined; n = back.get(n))
    way.push({ x: list[n].x, z: list[n].z });
  return { way: way.reverse(), long: cost.get(b) ?? Infinity };
}
// Where the country road leaves the city.
export const gates = [roads[0].at[0], roads[0].at.at(-1)!];
// A free place on a road between two distances from somebody, on the right side.
export function verge(
  q: Spot,
  low: number,
  high: number,
  random: () => number,
  side = 2.6,
): (Spot & { yaw: number }) | undefined {
  const list = roads.flatMap((r) =>
    r.at.flatMap((n, i) => {
      const m = r.at[i + 1],
        d = hypot(n.x - q.x, n.z - q.z);
      return m && n.x > land.x0 + 8 && d > low && d < high ? [[n, m]] : [];
    }),
  );
  if (!list.length) return;
  let [a, b] = list[Math.floor(random() * list.length)];
  // Towards whoever it is for.
  if (hypot(b.x - q.x, b.z - q.z) > hypot(a.x - q.x, a.z - q.z))
    [a, b] = [b, a];
  const l = hypot(b.x - a.x, b.z - a.z) || 1,
    dx = (b.x - a.x) / l,
    dz = (b.z - a.z) / l;
  return { x: a.x - dz * side, z: a.z + dx * side, yaw: Math.atan2(-dx, -dz) };
}
// The rest of the Lake Road for somebody who drives past, in the right lane.
export function cruisers(q: Spot, random: () => number): Spot[] | undefined {
  const { at } = roads[0],
    list = at.flatMap((n, i) => {
      const d = hypot(n.x - q.x, n.z - q.z);
      return d > 110 && d < 230 && n.x > land.x0 + 10 ? [i] : [];
    });
  if (!list.length) return;
  const i = list[Math.floor(random() * list.length)],
    ahead = at.slice(i).filter((n) => n.x > land.x0 + 10),
    behind = at
      .slice(0, i + 1)
      .reverse()
      .filter((n) => n.x > land.x0 + 10),
    near = (w: Spot[]) => min(...w.map((n) => hypot(n.x - q.x, n.z - q.z))),
    way = near(ahead) < near(behind) ? ahead : behind;
  if (way.length < 6) return;
  return way.map((n, k) => {
    const a = way[max(0, k - 1)],
      b = way[min(way.length - 1, k + 1)],
      l = hypot(b.x - a.x, b.z - a.z) || 1;
    return {
      x: n.x - ((b.z - a.z) / l) * 2.5,
      z: n.z + ((b.x - a.x) / l) * 2.5,
    };
  });
}

// Two fields beside the farm.
export const fields = [
  { x0: 1466, x1: 1506, z0: 282, z1: 388 },
  { x0: 1336, x1: 1378, z0: 290, z1: 380 },
] as const;
// Distances to the nearest road for the shader that paints them, one place per
// `size` metres: asphalt, dirt, the side of the middle line, and the dashes.
export function atlas(size: number) {
  const w = Math.round((land.x1 - land.x0) / size),
    h = Math.round((land.z1 - land.z0) / size),
    data = new Uint8Array(w * h * 4).fill(255),
    best = new Float32Array(w * h).fill(99);
  for (const r of roads) {
    let way = 0;
    r.at.forEach((q, i) => {
      const n = r.at[i + 1];
      if (!n) return;
      const dx = n.x - q.x,
        dz = n.z - q.z,
        l = hypot(dx, dz) || 1,
        m = 13;
      const u0 = max(0, Math.floor((min(q.x, n.x) - m - land.x0) / size)),
        u1 = min(w - 1, Math.ceil((max(q.x, n.x) + m - land.x0) / size)),
        v0 = max(0, Math.floor((min(q.z, n.z) - m - land.z0) / size)),
        v1 = min(h - 1, Math.ceil((max(q.z, n.z) + m - land.z0) / size));
      for (let v = v0; v <= v1; v++)
        for (let u = u0; u <= u1; u++) {
          const x = land.x0 + (u + 0.5) * size - q.x,
            z = land.z0 + (v + 0.5) * size - q.z,
            t = max(0, min(1, (x * dx + z * dz) / l / l)),
            d = hypot(x - t * dx, z - t * dz),
            e = max(0, min(255, (d - r.w / 2 + 6) * 20)),
            k = (v * w + u) * 4,
            c = k + (r.dirt ? 1 : 0);
          if (e < data[c]) data[c] = e;
          if (r.dirt || d >= best[k / 4]) continue;
          best[k / 4] = d;
          data[k + 2] = max(0, min(255, 127.5 + ((x * dz - z * dx) / l) * 20));
          data[k + 3] = (abs(((way + t * l) % 12) - 6) / 6) * 255;
        }
      way += l;
    });
  }
  return { data, w, h };
}
