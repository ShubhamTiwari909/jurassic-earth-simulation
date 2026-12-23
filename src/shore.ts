// The river east of the district, the bridge across it and the far bank.
import type { Block, Ladder, Zip } from "./heights";
import type { Cache } from "./climbs";
import { forecast } from "./weather";

// Metres east of the centre of the district.
export const quay = 350,
  shore = 596,
  east = 900;
const deep = -4;
// The city side drops straight into the river. The far side is a beach.
export const bed = (x: number) =>
  x <= quay || x >= shore ? 0 : Math.max(deep, ((shore - x) / 30) * deep);
export const river = (x: number) => x > quay && x < shore;
// Storms raise the water.
export const tide = (elapsed: number) =>
  -1.1 + 0.75 * forecast("zombie", elapsed, 0, 0).storm;
export const flow = (x: number) =>
  river(x) ? 0.85 * Math.sin((Math.PI * (x - quay)) / (shore - quay)) : 0;

export const deck = 6.2,
  half = 7.5,
  // The part that lifts to let ships through.
  span = { from: 456, to: 484 },
  panels = [
    { x: 452.6, y: deck, z: 5.6 },
    { x: 487.4, y: deck, z: 5.6 },
  ],
  pylons = [400, 540],
  pylonTop = 41;
const up = { from: 290, to: 346 },
  off = { from: 594, to: 650 };
export const boatBays = [
  { x: 352.6, z: -52, yaw: 0 },
  { x: 352.6, z: 60, yaw: 0 },
  { x: 352.6, z: 168, yaw: 0 },
  { x: 578, z: 30, yaw: 0 },
  { x: 578, z: -90, yaw: 0 },
];
export const slipways = [-224, -112, 112, 224];

// Height of the road along the middle of the bridge.
export function roadway(x: number) {
  if (x < up.from || x > off.to) return 0;
  if (x < up.to) return (deck * (x - up.from)) / (up.to - up.from);
  if (x > off.from) return (deck * (off.to - x)) / (off.to - off.from);
  return deck;
}
export const onBridge = (x: number, z: number) =>
  x > up.from && x < off.to && Math.abs(z) < half;

export function crossing() {
  const blocks: Block[] = [],
    leaf: Block[] = [],
    ladders: Ladder[] = [],
    zips: Zip[] = [],
    caches: Cache[] = [];
  const steel = 0x5d4038,
    tar = 0x3b3a38,
    stone = 0x7b766c;
  const add = (b: Block, list = blocks) => list.push(b);
  const slab = (from: number, to: number, z = 0, d = half * 2, list = blocks) =>
    add(
      {
        x: (from + to) / 2,
        z,
        w: to - from,
        d,
        lo: deck - 0.8,
        h: deck,
        deck: true,
        look: tar,
      },
      list,
    );
  const rail = (
    x: number,
    w: number,
    z: number,
    y: number,
    list = blocks,
    lo = y - 0.8,
  ) => add({ x, z, w, d: 0.3, lo, h: y + 1.15, look: steel }, list);
  // One step of a sloping parapet, drawn as a single beam with the river.
  const slant = (x: number, z: number, lo?: number) => {
    const y = roadway(x);
    add({
      x,
      z,
      w: 4,
      d: 0.3,
      lo: lo ?? y - 0.8,
      h: y + 1.15,
      look: -1,
    });
  };
  add({
    x: 318,
    z: 0,
    w: 56,
    d: 15,
    lo: 0,
    h: deck,
    ramp: "+x",
    deck: true,
    look: -1,
  });
  add({
    x: 622,
    z: 0,
    w: 56,
    d: 15,
    lo: 0,
    h: deck,
    ramp: "-x",
    deck: true,
    look: -1,
  });
  for (const side of [-1, 1]) {
    const z = side * (half - 0.15);
    for (let i = 0; i < 14; i++) {
      // The low ends are walled down to the ground.
      const wall = i < 6 ? 0 : undefined;
      slant(up.from + 2 + i * 4, z, wall);
      slant(off.to - 2 - i * 4, z, wall);
    }
    rail(401, 110, z, deck);
    rail(470, 28, z, deck, leaf);
    rail(495, 22, z, deck);
    rail(560, 68, z, deck);
  }
  rail(516, 20, -half + 0.15, deck);
  slab(346, span.from);
  slab(span.from, span.to, 0, half * 2, leaf);
  slab(span.to, 506);
  // Most of one stretch has fallen in. A six metre strip is left.
  slab(506, 526, -4.5, 6);
  slab(526, off.from);
  add({
    x: 514,
    z: 3.1,
    w: 24,
    d: 8.4,
    lo: deep,
    h: deck - 0.35,
    ramp: "+x",
    look: -1,
  });
  for (const x of pylons) {
    for (const s of [-1, 1])
      add({ x, z: s * 9.2, w: 4.4, d: 3, lo: -5, h: 44, look: steel });
    for (const y of [22, 38.6])
      add({ x, z: 0, w: 3.2, d: 16, lo: y, h: y + 2, look: steel });
    add({
      x,
      z: 0,
      w: 5.4,
      d: 15.2,
      lo: pylonTop - 0.4,
      h: pylonTop,
      deck: true,
      look: steel,
    });
  }
  for (const x of [span.from - 1.6, span.to + 1.6, 372, 428, 512, 566])
    for (const s of [-1, 1])
      add({
        x,
        z: s * 4.6,
        w: 2.4,
        d: 3.4,
        lo: -5,
        h: deck - 0.8,
        look: stone,
      });
  // Climb the first pylon and ride the long cable to the far bank.
  const [x] = pylons;
  ladders.push({
    x: x - 2.75,
    z: -5.6,
    lo: deck,
    hi: pylonTop,
    nx: 1,
    nz: 0,
    foot: { x: x - 3.4, y: deck, z: -5.6 },
    head: { x: x - 1.6, y: pylonTop, z: -5.6 },
  });
  zips.push({
    from: { x: x + 1.6, y: pylonTop, z: 5.6 },
    to: { x: 640, y: 0, z: 44 },
  });
  // Wrecks, drawn like the ones in the streets.
  for (const [wx, wz] of [
    [366, 3.6],
    [381, -2.8],
    [413, 2.2],
    [421, -4.4],
    [441, 0.6],
    [496, -2],
    [538, 3],
    [552, -3.6],
    [571, 1.8],
    [585, -4.2],
  ])
    add({ x: wx, z: wz, w: 5, d: 2, lo: deck, h: deck + 1.5, look: -1 });
  for (let i = 0; i < 5; i++) {
    // The quay wall, open where slipways run down into the water.
    const a = i ? slipways[i - 1] + 4 : -340,
      b = i < 4 ? slipways[i] - 4 : 340;
    add({
      x: quay - 0.6,
      z: (a + b) / 2,
      w: 1.2,
      d: b - a,
      lo: -5,
      h: 0.02,
      look: stone,
    });
  }
  for (const z of slipways)
    add({ x: 363, z, w: 26, d: 8, lo: deep, h: 0, ramp: "-x", look: -1 });
  caches.push(
    { x: 390, y: deck, z: 4.4, gun: 5 },
    { x: 433, y: deck, z: -4.6, gun: -1 },
    { x: 500, y: deck, z: 4.8, gun: 7 },
    { x: 560, y: deck, z: 5, gun: 3 },
    { x: 656, y: 0, z: 14, gun: -2 },
    { x: 610, y: 0, z: -30, gun: -1 },
    { x: 614, y: 0, z: 40, gun: 6 },
  );
  for (const b of leaf) b.look = -1;
  // Columns under the high ends of the ramps.
  for (const x of [328, 340, 600, 612])
    for (const s of [-1, 1])
      add({
        x,
        z: s * 4.6,
        w: 1.6,
        d: 2.6,
        lo: 0,
        h: roadway(x < 400 ? x - 0.8 : x + 0.8) - 0.75,
        look: stone,
      });
  return { blocks, leaf, ladders, zips, caches };
}
