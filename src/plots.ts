// Buildings of Crosstown Heat that can be walked into. Each stands on a block
// of its own, which the city leaves empty. Walls have gaps for doors, so the
// rooms need no loading and no second map.
import type { Spot } from "./crosstown";
import type { Block } from "./types";

export type Fit = Block & {
  h: number;
  look: string;
  paint?: number;
  // Which way the front of a thing looks.
  turn?: number;
};
export const plots = [
  { name: "Harbour Mutual", x: 50, z: -150, w: 44, d: 34, h: 8 },
  { name: "Golden Comet", x: -550, z: 348, w: 56, d: 52, h: 6.4 },
] as const;
export const plotAt = (x: number, z: number) =>
  plots.findIndex((q) => Math.abs(x - q.x) < 50 && Math.abs(z - q.z) < 50);
export const within = (x: number, z: number) =>
  plots.findIndex(
    (q) => Math.abs(x - q.x) < q.w / 2 && Math.abs(z - q.z) < q.d / 2,
  );
export const fits: Fit[] = [];
// Doors that only open during a heist.
export type Door = "vault" | "staff" | "count";
export const doors: Record<Door, Fit> = {
  vault: {
    look: "vault",
    x: 48,
    z: -158.5,
    w: 0.7,
    d: 3,
    h: 3.2,
    base: 0,
  },
  staff: { look: "staff", x: -528.8, z: 350, w: 2.4, d: 0.3, h: 3.2, base: 0 },
  count: { look: "count", x: -556, z: 361.5, w: 0.4, d: 3, h: 3.2, base: 0 },
};
const put = (
  look: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  extra: Partial<Fit> = {},
) => fits.push({ look, x, z, w, d, h, base: 0, ...extra });
// A straight wall from one end to the other. Above every gap the wall goes on.
function wall(
  look: string,
  a: Spot,
  b: Spot,
  h: number,
  paint: number,
  gaps: [number, number][] = [],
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
const line = (n: number, from: number, step: number) =>
  Array.from({ length: n }, (_, i) => from + i * step);

// The table with the plans, on the corner across from the safe house.
put("plans", -111.6, 113.6, 2.2, 1.1, 0.85);

// --- the bank ---
export const bank = {
  front: { x: 50, z: -129 },
  back: { x: 34.2, z: -169.5 },
  alarm: { x: 29.6, z: -161 },
  drill: { x: 46.2, z: -158.5 },
  bags: [
    { x: 54, z: -164.4 },
    { x: 60, z: -164.4 },
    { x: 66, z: -164.4 },
    { x: 69.6, z: -158.5 },
    { x: 62, z: -152.6 },
  ],
  // Where the guards stand.
  posts: [
    [{ x: 40, z: -141 }],
    [
      { x: 60, z: -140 },
      { x: 38, z: -140 },
    ],
    [
      { x: 44, z: -153 },
      { x: 33, z: -153 },
    ],
  ] as Spot[][],
};
{
  const stone = 0xd9cfbb,
    cream = 0xe9e2d2,
    h = 8;
  wall(
    "stone",
    { x: 28, z: -133 },
    { x: 72, z: -133 },
    h,
    stone,
    [[47.5, 52.5]],
    0.6,
    4,
  );
  wall("stone", { x: 28, z: -167 }, { x: 72, z: -167 }, h, stone, [[33, 35.4]]);
  wall("stone", { x: 28, z: -167 }, { x: 28, z: -133 }, h, stone);
  wall("stone", { x: 72, z: -167 }, { x: 72, z: -133 }, h, stone);
  wall("plaster", { x: 28.3, z: -150 }, { x: 71.7, z: -150 }, h, cream, [
    [30, 32.4],
  ]);
  wall("plaster", { x: 48, z: -166.7 }, { x: 48, z: -150.3 }, h, cream, [
    [-160, -157],
  ]);
  put("lid", 50, -150, 45.4, 35.4, 0.8, { base: h, paint: stone });
  put("lid", 50, -130.9, 40, 4.2, 1.1, { base: h, paint: stone });
  for (const x of line(6, 32, 7.2)) put("column", x, -129.8, 1.1, 1.1, h);
  put("counter", 50, -146, 28, 1, 1.15);
  for (const x of [38, 62]) put("bench", x, -137, 4, 1, 0.5);
  for (const x of [30, 70]) put("plant", x, -135, 1, 1, 1.5);
  put("stand", 50, -139.5, 1.6, 1.6, 1.1);
  for (const [x, z] of [
    [38, -157],
    [38, -163],
    [43.5, -164],
  ])
    put("desk", x, z, 2.2, 1.1, 0.8);
  put("cabinet", 28.9, -154.4, 0.8, 4, 2);
  for (const x of [57, 63, 69]) put("boxes", x, -166.2, 5, 0.9, 2.6);
  put("boxes", 71.2, -154, 0.9, 5, 2.6);
  for (const x of [54.5, 58.5, 65]) put("gold", x, -158.5, 1.5, 1.1, 0.75);
}

// --- the casino ---
export const casino = {
  front: { x: -550, z: 318.5 },
  back: { x: -534.8, z: 377 },
  card: { x: -526, z: 346 },
  lock: { x: -554, z: 361.5 },
  bags: [
    { x: -574, z: 371 },
    { x: -567, z: 371 },
    { x: -560, z: 371 },
    { x: -574, z: 355 },
    { x: -565, z: 355 },
  ],
  posts: [
    [{ x: -546, z: 325 }],
    [
      { x: -572, z: 346.5 },
      { x: -536, z: 346.5 },
    ],
    [
      { x: -526, z: 353 },
      { x: -526, z: 371 },
    ],
    [{ x: -553, z: 370 }],
  ] as Spot[][],
};
{
  const wine = 0x5a1f33,
    plum = 0x3b2440,
    h = 6.4;
  wall(
    "wine",
    { x: -578, z: 322 },
    { x: -522, z: 322 },
    h,
    wine,
    [[-553.5, -546.5]],
    0.6,
    4,
  );
  wall("wine", { x: -578, z: 374 }, { x: -522, z: 374 }, h, wine, [
    [-536, -533.6],
  ]);
  wall("wine", { x: -578, z: 322 }, { x: -578, z: 374 }, h, wine);
  wall("wine", { x: -522, z: 322 }, { x: -522, z: 374 }, h, wine);
  wall("velvet", { x: -577.7, z: 350 }, { x: -522.3, z: 350 }, h, plum, [
    [-530, -527.6],
  ]);
  wall("velvet", { x: -556, z: 350.3 }, { x: -556, z: 373.7 }, h, plum, [
    [360, 363],
  ]);
  put("lid", -550, 348, 57.4, 53.4, 0.8, { base: h, paint: wine });
  put("canopy", -550, 318.4, 14, 7, 0.5, { base: 4.6 });
  for (const x of [-556, -544]) put("pole", x, 315.6, 0.4, 0.4, 4.6);
  // Rows of machines, back to back, with aisles between them.
  for (const x of [-574.5, -567, -559.5])
    for (const z of line(4, 328, 2.1))
      for (const s of [-1, 1])
        put("slot", x + s * 0.5, z, 0.9, 0.9, 1.9, {
          turn: s > 0 ? -Math.PI / 2 : Math.PI / 2,
        });
  for (const [x, z] of [
    [-540, 329],
    [-532, 329],
    [-540, 337],
    [-532, 337],
  ])
    put("wheel", x, z, 2.6, 4.4, 0.95);
  for (const [x, z] of [
    [-570, 341.5],
    [-562, 341.5],
    [-554.5, 341.5],
    [-539, 344.5],
  ])
    put("cards", x, z, 3.4, 2, 0.95);
  put("bar", -526.5, 338.5, 1.2, 9, 1.2);
  put("bottles", -523, 338.5, 0.6, 9, 2.6);
  for (const [x, z] of [
    [-540, 356],
    [-546, 366],
  ])
    put("desk", x, z, 2.2, 1.1, 0.8);
  // Shelves with files, to stay out of sight.
  put("shelf", -541, 366, 0.9, 12, 2.3);
  put("shelf", -531, 361, 0.9, 7, 2.3);
  for (const x of [-574, -567, -560]) put("safe", x, 373, 3, 1, 2);
  for (const x of [-571, -564]) put("count table", x, 363, 4, 1.4, 0.95);
}
