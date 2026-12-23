import type { Block, Ladder, Zip } from "./heights";

// Everything above the streets of the quarantine district: fire escapes,
// buildings that can be entered, gangways and zip lines between roofs.
const pitch = 56,
  half = 19,
  storey = 4;
export const roofRise = 0.29;
// Blocks near the start get heights that join into one rooftop route.
const heights: Record<string, number> = {
  "-1,-1": 20,
  "-2,-1": 20,
  "-2,-2": 16,
  "1,0": 20,
  "2,0": 20,
  "0,1": 16,
  "1,1": 24,
};
const entered = new Set([
  "-1,-1",
  "1,0",
  "-2,-2",
  "3,-1",
  "-5,0",
  "0,-4",
  "3,2",
  "-5,-4",
]);
export const towerHeight = (i: number, j: number) =>
  heights[i + "," + j] ?? 12 + 4 * ((i * 7 + j * 3 + 120) % 12);
export const isOpen = (i: number, j: number) => entered.has(i + "," + j);
export type Building = {
  i: number;
  j: number;
  x: number;
  z: number;
  h: number;
  open: boolean;
};
export type Cache = { x: number; y: number; z: number; gun: number };
const brick = [0x72564a, 0x656565, 0x95836c, 0x6b716a];

// Repeatable numbers, so a saved run finds the same rooms again.
function chance(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function climbs(towers: Building[]) {
  const blocks: Block[] = [],
    ladders: Ladder[] = [],
    zips: Zip[] = [],
    caches: Cache[] = [];
  const box = (
    x: number,
    z: number,
    w: number,
    d: number,
    lo: number,
    h: number,
    look: number,
    deck = false,
  ) => blocks.push({ x, z, w, d, lo, h, look, deck });

  // A steel stair of platforms and ladders up the east or west face.
  function escape(b: Building, side: 1 | -1, at: number) {
    const face = b.x + side * half,
      out = face + side * 1.05,
      steel = 0x3a3431;
    const floors = Math.round(b.h / storey);
    let end = 1;
    const level = (k: number) => k * storey + 0.42;
    for (let k = 1; k < floors; k++) {
      box(out, at, 1.9, 5.6, level(k) - 0.12, level(k), steel, true);
      // Rails on the open side, with gaps at both ladder ends.
      for (const y of [0.55, 1.05])
        blocks.push({
          x: out + side * 0.97,
          z: at,
          w: 0.06,
          d: 5.6,
          lo: level(k) + y - 0.05,
          h: level(k) + y,
          look: 0x4a4038,
        });
    }
    // The lowest ladder can be kicked away.
    for (let k = 0; k < floors; k++) {
      const lo = k ? level(k) : 0,
        hi = k === floors - 1 ? b.h + roofRise : level(k + 1),
        last = k === floors - 1,
        z = at + end * 3.05;
      ladders.push({
        x: face + side * 0.5,
        z,
        lo,
        hi,
        nx: -side,
        nz: 0,
        loose: k === 0,
        foot: k
          ? { x: out, y: lo, z: at + end * 2.1 }
          : { x: face + side * 2.2, y: 0, z },
        head: last
          ? { x: face - side * 1.4, y: hi, z }
          : { x: out, y: hi, z: at + end * 2.1 },
      });
      end = -end;
    }
  }

  function roof(
    b: Building,
    hole?: { x: number; z: number; w: number; d: number },
  ) {
    const top = b.h + roofRise,
      dark = 0x433d35;
    if (hole) slab(b, top - 0.3, top, dark, hole, 19.4);
    else box(b.x, b.z, 38.8, 38.8, b.h - 0.02, top, dark, true);
    const random = chance(b.i * 91 + b.j * 17 + 5);
    // The stair hut, tanks, vents and cover.
    if (!hole) box(b.x + 6, b.z, 8, 4, top, top + 1.9, 0x645548, true);
    for (let n = 0; n < 6; n++) {
      const x = b.x - 14 + random() * 26,
        z = b.z + (random() < 0.5 ? -1 : 1) * (6 + random() * 8),
        kind = n % 3;
      // Keep zip lines and the ends of gangways clear.
      if (
        Math.abs(z - b.z + 5) < 2.4 ||
        zips.some((q) =>
          [q.from, q.to].some(
            (p) =>
              Math.abs(p.x - b.x) < 20 &&
              Math.abs(p.z - b.z) < 20 &&
              (Math.abs(p.x - x) < 3 || Math.abs(p.z - z) < 3),
          ),
        )
      )
        continue;
      if (kind === 0) box(x, z, 2.4, 1.6, top, top + 1.2, 0x7b8084);
      else if (kind === 1) {
        for (const [a, c] of [
          [-0.9, -0.9],
          [0.9, -0.9],
          [-0.9, 0.9],
          [0.9, 0.9],
        ])
          box(x + a, z + c, 0.16, 0.16, top, top + 1.8, 0x3b3733);
        box(x, z, 2.3, 2.3, top + 1.8, top + 4, 0x6c4d35);
      } else box(x, z, 3.4, 0.5, top, top + 1, 0x756d61);
    }
    caches.push({
      x: b.x - 3 + Math.round(random() * 4),
      y: top,
      z: b.z - 3,
      gun: random() < 0.4 ? -1 : 1 + Math.floor(random() * 7),
    });
    // A low lip helps players notice the edge.
    for (const s of [-1, 1]) {
      box(b.x, b.z + s * 19.2, 38.8, 0.4, top, top + 0.22, 0x574f44);
      box(b.x + s * 19.2, b.z, 0.4, 38.8, top, top + 0.22, 0x574f44);
    }
  }
  // A floor with one rectangular opening, given relative to the building.
  function slab(
    b: Building,
    lo: number,
    h: number,
    look: number,
    hole: { x: number; z: number; w: number; d: number },
    r = 18.9,
  ) {
    const x0 = hole.x - hole.w / 2,
      x1 = hole.x + hole.w / 2,
      z0 = hole.z - hole.d / 2,
      z1 = hole.z + hole.d / 2;
    for (const [ax, bx, az, bz] of [
      [-r, x0, -r, r],
      [x1, r, -r, r],
      [x0, x1, -r, z0],
      [x0, x1, z1, r],
    ])
      box(
        b.x + (ax + bx) / 2,
        b.z + (az + bz) / 2,
        bx - ax,
        bz - az,
        lo,
        h,
        look,
        true,
      );
  }
  // A building with doors, stairs, rooms and windows.
  function interior(b: Building) {
    const floors = Math.round(b.h / storey),
      wall = brick[(b.h / 4) % 4],
      random = chance(b.i * 53 + b.j * 131 + 9);
    // Stairs run back and forth in two lanes on the east side.
    const lane = (k: number) => (k % 2 ? 9.2 : 13.4);
    for (let k = 0; k < floors; k++) {
      const y = k * storey,
        top = k === floors - 1 ? b.h + roofRise : y + storey;
      if (!k) box(b.x, b.z, 37.6, 37.6, 0, 0.1, 0x57524b);
      else
        slab(b, y - 0.3, y, k % 2 ? 0x5a5147 : 0x4f4c49, {
          x: lane(k - 1),
          z: 0,
          w: 3,
          d: 9,
        });
      blocks.push({
        x: b.x + lane(k),
        z: b.z,
        w: 2.9,
        d: 9,
        lo: k ? y : 0.1,
        h: top,
        ramp: k % 2 ? "-z" : "+z",
        deck: true,
        look: 0x6b6459,
      });
      // Outer walls.
      for (const s of [-1, 1]) {
        for (const across of [true, false]) {
          const side = (
            u: number,
            long: number,
            lo: number,
            h: number,
            look = wall,
            thick = 0.9,
          ) =>
            across
              ? box(b.x + u, b.z + s * 18.5, long, thick, lo, h, look)
              : box(b.x + s * 18.5, b.z + u, thick, long, lo, h, look);
          if (!k) {
            // Doors face north and south.
            if (across) {
              for (const e of [-1, 1]) side(e * 10.6, 16.8, 0, storey);
              side(0, 4.4, 2.9, storey);
            } else side(0, 37, 0, storey);
            continue;
          }
          side(0, across ? 37.9 : 36.1, y - 0.05, y + 0.95);
          side(0, across ? 37.9 : 36.1, y + 3, y + storey - 0.02);
          for (let u = -18; u <= 18; u += 4) {
            const edge = Math.abs(u) === 18;
            side(
              u - (edge ? Math.sign(u) * 0.2 : 0),
              edge ? 1.1 : 1.4,
              y + 0.95,
              y + 3,
            );
          }
          // A few windows are still boarded.
          for (let u = -16; u <= 16; u += 4)
            if (random() < 0.28) side(u, 2.7, y + 1.3, y + 2.6, 0x856143, 0.2);
        }
      }
      // Rooms: one wall across and one along, each with two gaps.
      const cross = -4 + Math.round(random() * 3),
        plaster = [0x8d8674, 0x7a7f78, 0x94826c][k % 3];
      for (const [from, to] of [
        [-18, -12.5],
        [-9.5, -2],
        [1, 6],
      ])
        box(
          b.x + (from + to) / 2,
          b.z + cross - 6,
          to - from,
          0.25,
          y,
          y + storey - 0.3,
          plaster,
        );
      for (const [from, to] of [
        [-18, -13],
        [-10, cross - 6],
        [3, 9],
        [12, 18],
      ])
        if (to > from)
          box(
            b.x - 5,
            b.z + (from + to) / 2,
            0.25,
            to - from,
            y,
            y + storey - 0.3,
            plaster,
          );
      // Desks, shelves and overturned cupboards.
      for (let n = 0; n < 7; n++) {
        const x = b.x - 16 + random() * 21,
          z = b.z - 16 + random() * 32,
          kind = Math.floor(random() * 3);
        if (Math.abs(z - b.z - cross + 6) < 1.8 || Math.abs(x - b.x + 5) < 1.8)
          continue;
        if (!k && Math.abs(x - b.x) < 3.4) continue;
        const floor = k ? y : 0.1;
        if (kind === 0) box(x, z, 2, 0.95, floor, floor + 0.78, 0x6f5236);
        else if (kind === 1) box(x, z, 0.6, 2.2, floor, floor + 2, 0x4b545a);
        else box(x, z, 2, 0.7, floor, floor + 0.7, 0x574838);
      }
      if (k)
        caches.push({
          x: b.x - 11 + Math.round(random() * 3),
          y,
          z: b.z + 14,
          gun: [-1, -2, 1 + Math.floor(random() * 7)][k % 3],
        });
    }
    roof(b, { x: lane(floors - 1), z: 0, w: 3, d: 9 });
  }

  const find = (i: number, j: number) =>
    towers.find((b) => b.i === i && b.j === j);
  // Zip lines run down to a lower roof across the street.
  for (const [i, j, k, l] of [
    [-2, -1, -2, -2],
    [-2, -1, -3, -1],
    [1, 1, 1, 0],
    [1, 1, 0, 1],
    [2, 0, 3, -1],
  ]) {
    const a = find(i, j),
      b = find(k, l);
    if (!a || !b || a.h <= b.h) continue;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      d = Math.max(Math.abs(dx), Math.abs(dz)),
      // Leave from the edge, clear of the ladders in the middle.
      shift = 13;
    const from = {
        x: a.x + (dx / d) * 17.6 + (dz ? shift * (dx ? 0 : 1) : 0),
        y: a.h + roofRise,
        z: a.z + (dz / d) * 17.6 + (dx && !dz ? shift : 0),
      },
      to = {
        x: b.x - (dx / d) * 15 + (dz ? shift * (dx ? 0 : 1) : 0),
        y: b.h + roofRise,
        z: b.z - (dz / d) * 15 + (dx && !dz ? shift : 0),
      };
    zips.push({ from, to });
    for (const p of [from, to])
      box(p.x, p.z, 0.16, 0.16, p.y, p.y + 2.5, 0x33383b);
  }
  for (const b of towers) {
    if (b.open) interior(b);
    else if (b.h <= 24) roof(b);
    else continue;
    const seed = Math.abs(b.i * 5 + b.j * 3);
    escape(b, b.x < 0 ? 1 : -1, b.z + ((seed % 3) - 1) * 7);
  }
  // Scaffold gangways join roofs of equal height.
  for (const [i, j] of [
    [-2, -1],
    [1, 0],
  ]) {
    const a = find(i, j),
      b = find(i + 1, j);
    if (!a || !b || a.h !== b.h) continue;
    const top = a.h + roofRise,
      x = (a.x + b.x) / 2,
      z = a.z - 5;
    box(
      x,
      z,
      pitch - 2 * half + 1.2,
      1.5,
      top - 0.02,
      top + 0.06,
      0x8a6b43,
      true,
    );
    for (const s of [-1, 1]) {
      box(
        x,
        z + s * 0.72,
        pitch - 2 * half + 1.2,
        0.1,
        top - 0.55,
        top - 0.02,
        0x4b4f52,
      );
      box(
        x,
        z + s * 0.72,
        pitch - 2 * half - 1,
        0.05,
        top + 0.95,
        top + 1,
        0x4b4f52,
      );
      for (let u = -8; u <= 8; u += 4)
        box(x + u, z + s * 0.72, 0.06, 0.06, top, top + 0.95, 0x4b4f52);
    }
  }
  return { blocks, ladders, zips, caches };
}

export const kerb = 0.13;
export function towers(half = 6) {
  const list: Building[] = [];
  for (let i = -half; i < half; i++)
    for (let j = -half; j < half; j++) {
      // Plazas and depots have no tower.
      if ((i + j + 12) % 5 === 1 || (i % 3 === 0 && j % 3 === 0)) continue;
      list.push({
        i,
        j,
        x: i * pitch + pitch / 2,
        z: j * pitch + pitch / 2,
        h: towerHeight(i, j),
        open: isOpen(i, j),
      });
    }
  return list;
}
