// The jungle on the far bank: giant trees, mesas, tall grass and a camp.
import { hash } from "./geo";
import type { Block, Ladder, Zip } from "./heights";
import type { Cache } from "./climbs";
import { boatBays, shore } from "./shore";
import { pits } from "./depths";

export type Tree = {
  x: number;
  z: number;
  // Half width of the trunk and its height.
  r: number;
  h: number;
};
export type Vine = Ladder & { vine: true };
export type Mesa = { x: number; z: number; w: number; d: number; h: number };
export const edgeEast = 896;
// Flat-topped hills. The first two face each other over a ravine.
export const mesas: Mesa[] = [
  { x: 830, z: -170, w: 64, d: 68, h: 12 },
  { x: 830, z: -72, w: 64, d: 56, h: 12 },
  { x: 704, z: -232, w: 46, d: 58, h: 9 },
  { x: 716, z: 214, w: 58, d: 48, h: 10 },
  { x: 848, z: 236, w: 58, d: 74, h: 13 },
];
export const camp = { x: 772, z: 44 };
export const cascade = {
  x: 797.6,
  z: -170,
  h: 12,
  pool: { x: 787, z: -170, r: 11 },
};
// The dirt track from the bridge to the camp, then south.
export const track: [number, number][] = [
  [650, 0],
  [678, 6],
  [704, -4],
  [730, 14],
  [752, 34],
  [772, 44],
  [790, 84],
  [772, 130],
  [790, 170],
];
export function offTrack(x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < track.length; i++) {
    const [ax, az] = track[i - 1],
      [bx, bz] = track[i],
      dx = bx - ax,
      dz = bz - az,
      t = Math.max(
        0,
        Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)),
      );
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
// Metres to the nearest way down into the mine.
const offPit = (x: number, z: number) =>
  Math.min(
    ...pits.map((p) =>
      Math.hypot(
        Math.max(p.x0 - x, 0, x - p.x1),
        Math.max(p.z0 - z, 0, z - p.z1),
      ),
    ),
  );
const wave = (x: number, z: number) => {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j,
    s = u * u * (3 - 2 * u),
    t = v * v * (3 - 2 * v),
    at = (a: number, b: number) => hash(a * 57 + b * 131, 977);
  return (
    (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) +
    (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
  );
};
const onMesa = (x: number, z: number, grow = 0) =>
  mesas.some(
    (m) =>
      Math.abs(x - m.x) < m.w / 2 + grow && Math.abs(z - m.z) < m.d / 2 + grow,
  );
// Height of the grass, 0 where there is none. It hides a crouched player.
export function grass(x: number, z: number) {
  if (x < shore + 6 || x > edgeEast || Math.abs(z) > 334) return 0;
  if (
    offTrack(x, z) < 4.5 ||
    offPit(x, z) < 3 ||
    onMesa(x, z, 1.2) ||
    Math.hypot(x - camp.x, z - camp.z) < 24 ||
    Math.hypot(x - cascade.pool.x, z - cascade.pool.z) < cascade.pool.r + 2
  )
    return 0;
  const n = wave(x / 13, z / 13) * 0.75 + wave(x / 4.5 + 40, z / 4.5) * 0.25;
  return n > 0.5 ? Math.min(1.5, 1.05 + (n - 0.5) * 3) : 0;
}

export function wilds() {
  const blocks: Block[] = [],
    ladders: Vine[] = [],
    zips: Zip[] = [],
    caches: Cache[] = [],
    trees: Tree[] = [];
  const add = (b: Block) => {
    blocks.push(b);
    return b;
  };
  const rock = 0x6d6a5c,
    wood = 0x7a5c3a,
    metal = 0x5c6a62;
  for (const m of mesas) add({ ...m, lo: 0, h: m.h, deck: true, look: -1 });
  // A way up each hill. Steps are cut into the first ones.
  const vine = (
    x: number,
    z: number,
    nx: number,
    nz: number,
    hi: number,
    lo = 0,
  ) =>
    ladders.push({
      x,
      z,
      lo,
      hi,
      nx,
      nz,
      foot: { x: x - nx * 0.7, y: lo, z: z - nz * 0.7 },
      head: { x: x + nx * 1.2, y: hi, z: z + nz * 1.2 },
      vine: true,
    });
  const [north, south, west, low, high] = mesas;
  for (const [x, z, d, h, way] of [
    [789, -58, 5, south.h, "+x"],
    [748, 214, 5, low.h, "-x"],
  ] as const) {
    const long = h * 1.55,
      up = way === "+x";
    add({
      x: up ? south.x - south.w / 2 - long / 2 : low.x + low.w / 2 + long / 2,
      z,
      w: long,
      d,
      lo: 0,
      h,
      ramp: way,
      deck: true,
      look: rock,
    });
  }
  vine(north.x + 14, north.z - north.d / 2 - 0.25, 0, 1, north.h);
  vine(north.x - 20, north.z + north.d / 2 + 0.25, 0, -1, north.h);
  vine(south.x + 10, south.z + south.d / 2 + 0.25, 0, -1, south.h);
  vine(west.x - west.w / 2 - 0.25, west.z + 6, 1, 0, west.h);
  vine(west.x + 8, west.z + west.d / 2 + 0.25, 0, -1, west.h);
  vine(low.x - low.w / 2 - 0.25, low.z, 1, 0, low.h);
  vine(high.x - high.w / 2 - 0.25, high.z - 14, 1, 0, high.h);
  vine(high.x + 6, high.z - high.d / 2 - 0.25, 0, 1, high.h);
  // A rope bridge over the ravine, sagging in the middle.
  const from = north.z + north.d / 2,
    to = south.z - south.d / 2,
    bays = 14;
  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) / bays,
      y = north.h - 1.5 * 4 * u * (1 - u),
      d = (to - from) / bays;
    add({
      x: 818,
      z: from + (i + 0.5) * d,
      w: 1.7,
      d: d + 0.02,
      lo: y - 0.14,
      h: y,
      deck: true,
      look: -1,
    });
  }
  const taken = (x: number, z: number, r: number) =>
    offTrack(x, z) < 4 + r ||
    offPit(x, z) < 4 + r ||
    onMesa(x, z, r + 3.5) ||
    Math.hypot(x - camp.x, z - camp.z) < 27 + r ||
    Math.hypot(x - cascade.pool.x, z - cascade.pool.z) <
      cascade.pool.r + r + 1 ||
    // Room for the steps, the landing of the zip line and the ramp.
    blocks.some(
      (b) =>
        Math.abs(b.x - x) < b.w / 2 + r + 1.8 &&
        Math.abs(b.z - z) < b.d / 2 + r + 1.8,
    ) ||
    (x < 662 && Math.abs(z) < 12) ||
    // Parked cars and supplies on the bank.
    [
      [646, 22],
      [668, -16],
      [610, -30],
      [614, 40],
      [656, 14],
    ].some(([a, b]) => Math.hypot(a - x, b - z) < 5 + r) ||
    Math.hypot(x - 640, z - 44) < 9 + r ||
    boatBays.some((b) => Math.hypot(b.x - x, b.z - z) < 24);
  for (let i = 0; i < 2300; i++) {
    const x = Math.round(shore + 12 + hash(i, 811) * (edgeEast - shore - 16)),
      z = Math.round((hash(i, 812) - 0.5) * 656),
      u = hash(i, 813);
    if (u < 0.42) {
      const r = 0.7 + hash(i, 814) * 0.7;
      if (taken(x, z, r)) continue;
      const h = 22 + hash(i, 815) * 20;
      trees.push({ x, z, r, h });
      add({ x, z, w: r * 1.7, d: r * 1.7, lo: 0, h, look: -1 });
    } else if (u < 0.56) {
      // Boulders, low enough to climb.
      if (taken(x, z, 1.5)) continue;
      const h = 0.9 + hash(i, 816) * 1.3;
      add({ x, z, w: 2.6, d: 2.3, lo: 0, h, look: -2 });
    } else if (u < 0.68) {
      if (taken(x, z, 4)) continue;
      const along = u < 0.62;
      add({
        x,
        z,
        w: along ? 8 : 0.95,
        d: along ? 0.95 : 8,
        lo: 0,
        h: 0.85,
        look: -3,
      });
    }
  }
  // Platforms in the largest trees, joined by ropes.
  const nests = trees
    .filter((t) => t.r > 1.1 && t.x > 622 && t.x < 880 && Math.abs(t.z) < 300)
    .filter(
      (t, i, all) =>
        !all.slice(0, i).some((q) => Math.hypot(q.x - t.x, q.z - t.z) < 34),
    )
    .slice(0, 14)
    .map((t) => ({ ...t, y: 8.4 }));
  for (const t of nests) {
    const w = t.r * 1.7 + 3.4;
    // Four boards around the trunk.
    const a = t.r * 0.85;
    for (const s of [-1, 1]) {
      add({
        x: t.x,
        z: t.z + s * (a + 0.85),
        w,
        d: 1.7,
        lo: t.y - 0.2,
        h: t.y,
        deck: true,
        look: wood,
      });
      add({
        x: t.x + s * (a + 0.85),
        z: t.z,
        w: 1.7,
        d: a * 2,
        lo: t.y - 0.2,
        h: t.y,
        deck: true,
        look: wood,
      });
    }
    const x = t.x - w / 2 - 0.2;
    vine(x, t.z + a + 0.85, 1, 0, t.y);
  }
  // Ropes run down to open ground towards other trees.
  for (const t of nests) {
    const a = t.r * 0.85 + 0.9;
    let made = 0;
    for (let k = 0; k < 16 && !made; k++) {
      const angle = hash(k, Math.round(t.x)) * 6.283,
        long = 26 + hash(k, Math.round(t.z)) * 22,
        dx = Math.cos(angle),
        dz = Math.sin(angle),
        end = { x: t.x + dx * long, y: 0, z: t.z + dz * long };
      if (end.x > edgeEast - 6 || end.x < shore + 8 || Math.abs(end.z) > 325)
        continue;
      let open = true;
      for (let u = 5.4; open && u <= long + 1; u += 0.5) {
        const y = t.y * (1 - u / long);
        open = !blocks.some(
          (b) =>
            Math.abs(b.x - t.x - dx * u) < b.w / 2 + 0.7 &&
            Math.abs(b.z - t.z - dz * u) < b.d / 2 + 0.7 &&
            b.h > y &&
            (b.lo ?? 0) < y + 2.6,
        );
      }
      if (!open) continue;
      zips.push({
        from: { x: t.x + dx * a, y: t.y, z: t.z + dz * a },
        to: end,
      });
      made = 1;
    }
  }
  // The research camp: cabins, tents, a mast and a lookout.
  const at = (
    dx: number,
    dz: number,
    w: number,
    d: number,
    h: number,
    look: number,
    lo = 0,
    more = {},
  ) => add({ x: camp.x + dx, z: camp.z + dz, w, d, lo, h, look, ...more });
  for (const [dx, dz, w, d] of [
    [-13, -12, 8, 5],
    [12, -13, 5, 8],
  ]) {
    // Walls with a doorway towards the yard, a floor and a roof.
    const c = 0x7d8474;
    at(dx, dz, w, d, 2.8, 0x596158, 2.6, { deck: true });
    at(dx, dz - d / 2, w, 0.2, 2.6, c);
    at(dx - w / 2, dz, 0.2, d, 2.6, c);
    if (w > d) {
      at(dx + w / 2, dz, 0.2, d, 2.6, c);
      for (const s of [-1, 1])
        at(dx + (s * (w / 2 + 0.8)) / 2, dz + d / 2, w / 2 - 0.8, 0.2, 2.6, c);
    } else {
      at(dx + w / 2, dz, 0.2, d, 2.6, c);
      for (const s of [-1, 1])
        at(dx + (s * (w / 2 + 0.8)) / 2, dz + d / 2, w / 2 - 0.8, 0.2, 2.6, c);
    }
  }
  for (const [dx, dz] of [
    [-15, 9],
    [-8, 15],
    [14, 12],
  ])
    at(dx, dz, 3.6, 4.4, 2.1, -4);
  for (const [dx, dz] of [
    [3, -17],
    [5.2, -17],
    [4, 16],
  ])
    at(dx, dz, 1.6, 1.1, 1.1, metal);
  // The lookout stands on four legs.
  const deckY = 7.2;
  at(19, 0, 4.4, 4.4, deckY, wood, deckY - 0.25, { deck: true });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      at(19 + sx * 2, sz * 2, 0.24, 0.24, deckY + 2.4, wood);
  at(19, 0, 4.8, 4.8, deckY + 2.6, 0x4c5a3c, deckY + 2.4);
  ladders.push({
    x: camp.x + 16.6,
    z: camp.z,
    lo: 0,
    hi: deckY,
    nx: 1,
    nz: 0,
    foot: { x: camp.x + 15.9, y: 0, z: camp.z },
    head: { x: camp.x + 17.8, y: deckY, z: camp.z },
  } as Vine);
  caches.push(
    { x: camp.x - 14, y: 0, z: camp.z - 12.6, gun: 3 },
    { x: camp.x - 10.6, y: 0, z: camp.z - 12.6, gun: -1 },
    { x: camp.x + 12, y: 0, z: camp.z - 15, gun: 5 },
    { x: camp.x + 1, y: 0, z: camp.z + 9, gun: -2 },
    { x: camp.x + 19.6, y: deckY, z: camp.z + 1, gun: 7 },
    { x: north.x + 20, y: north.h, z: north.z, gun: 7 },
    { x: south.x + 16, y: south.h, z: south.z, gun: -1 },
    { x: west.x, y: west.h, z: west.z - 14, gun: 6 },
    { x: low.x - 12, y: low.h, z: low.z + 10, gun: 5 },
    { x: high.x + 8, y: high.h, z: high.z + 16, gun: 7 },
    { x: high.x - 14, y: high.h, z: high.z + 6, gun: -1 },
  );
  for (const [i, t] of nests.entries())
    if (i % 3 === 0)
      caches.push({
        x: t.x + t.r * 0.85 + 0.9,
        y: t.y,
        z: t.z,
        gun: [4, -1, 6, 3][(i / 3) % 4],
      });
  return { blocks, ladders, zips, caches, trees, nests };
}
