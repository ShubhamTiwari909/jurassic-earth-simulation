// The buildings of Crosstown Heat that somebody can buy or shop in: a court
// with three shops, a club, a works yard and a villa. Fronts look north.
import { builder, line, type Fit } from "./walls";

export const sites = [
  { name: "Longshot arms", x: 27, z: 172, w: 20, d: 16, h: 4.6 },
  { name: "Second Skin", x: 50, z: 172, w: 20, d: 16, h: 4.6 },
  { name: "Slow Noodles", x: 73, z: 172, w: 20, d: 16, h: 4.6 },
  { name: "Blue Hour", x: -150, z: 252, w: 40, d: 36, h: 7 },
  { name: "Lantern Lock-up", x: 229, z: 177, w: 26, d: 14, h: 4.4 },
  { name: "Magpie Cabs", x: 276, z: 122, w: 16, d: 12, h: 4.2 },
  { name: "Second Spring", x: 268, z: 174, w: 30, d: 18, h: 5 },
  { name: "Villa Ondine", x: -466, z: 49, w: 24, d: 18, h: 3.8 },
  { name: "Villa garage", x: -444, z: 50, w: 12, d: 12, h: 3.8 },
];
export const fitted: Fit[] = [];
const site = (name: string) => sites.find((q) => q.name === name)!;
type Front = (
  b: ReturnType<typeof builder>,
  x0: number,
  x1: number,
  z: number,
  h: number,
) => void;
// Four walls and a roof. The caller says what the front looks like.
function shell(name: string, paint: number, front: Front, look = "wall") {
  const q = site(name),
    b = builder(fitted, name),
    x0 = q.x - q.w / 2,
    x1 = q.x + q.w / 2,
    z0 = q.z - q.d / 2,
    z1 = q.z + q.d / 2;
  b.wall(look, { x: x0, z: z0 }, { x: x0, z: z1 }, q.h, paint);
  b.wall(look, { x: x1, z: z0 }, { x: x1, z: z1 }, q.h, paint);
  front(b, x0, x1, z0, q.h);
  b.put("roof", q.x, q.z, q.w + 0.8, q.d + 0.8, 0.5, { base: q.h, paint });
  return {
    ...b,
    x0,
    x1,
    z0,
    z1,
    h: q.h,
    back: () => b.wall(look, { x: x0, z: z1 }, { x: x1, z: z1 }, q.h, paint),
  };
}
const glazed =
  (paint: number, door: number, wide = 3): Front =>
  (b, x0, x1, z, h) =>
    b.front({ x: x0, z }, { x: x1, z }, h, paint, [
      door - wide / 2,
      door + wide / 2,
    ]);

// --- the court with the shops ---
export const counters = {
  arms: { x: 27, z: 173.4 },
  threads: { x: 50, z: 175 },
  noodles: { x: 73, z: 172.6 },
};
{
  const b = shell("Longshot arms", 0x59463a, glazed(0x59463a, 27));
  b.back();
  b.put("counter", 27, 175.4, 13, 1, 1.1);
  b.put("guns", 27, 179.4, 18, 0.5, 3.2);
  for (const z of [168, 171.6]) b.put("case", 19, z, 1.1, 2.8, 1.05);
  for (const z of [168, 171.6]) b.put("case", 35, z, 1.1, 2.8, 1.05);
}
{
  const b = shell("Second Skin", 0xcfb7c9, glazed(0xcfb7c9, 50));
  b.back();
  for (const x of [43.5, 56.5])
    for (const z of [167.5, 171.5]) b.put("rail", x, z, 3.6, 0.8, 1.5);
  b.put("mirror", 50, 179.3, 4, 0.5, 2.6);
  b.put("shelves", 43.5, 179.2, 6, 0.7, 2.4);
  b.put("shelves", 56.5, 179.2, 6, 0.7, 2.4);
  b.put("till", 58, 175.6, 2.6, 0.9, 1.05);
}
{
  const b = shell("Slow Noodles", 0x7a2f28, glazed(0x7a2f28, 73));
  b.back();
  b.put("noodle bar", 73, 174.6, 14, 0.9, 1.05);
  b.put("stoves", 73, 179.2, 14, 0.9, 1);
  for (const x of [66.4, 79.6]) b.put("table", x, 168.4, 1.6, 1.6, 0.76);
  for (const x of [66.4, 79.6]) b.put("table", x, 171.4, 1.6, 1.6, 0.76);
}
{
  const { put } = builder(fitted, "court");
  put("basin", 50, 138, 7, 7, 0.55);
  for (const x of [40, 60]) put("seat", x, 138, 0.8, 3.4, 0.46);
  for (const x of [22, 36, 64, 78])
    for (const z of [126, 148]) put("tree", x, z, 1.6, 1.6, 0.6);
}

// --- the club ---
export const club = {
  door: { x: -150, z: 231 },
  desk: { x: -139, z: 262.4 },
  floor: { x: -155, z: 251, w: 16, d: 14 },
  dj: { x: -155, z: 264.4 },
  bar: { x: -136.6, z: 248 },
};
{
  const tone = 0x23284a,
    b = shell("Blue Hour", tone, (b, x0, x1, z) =>
      b.wall(
        "wall",
        { x: x0, z },
        { x: x1, z },
        7,
        tone,
        [[-153, -147]],
        0.5,
        3.6,
      ),
    );
  b.back();
  b.wall("wall", { x: -144.6, z: 258 }, { x: -130.3, z: 258 }, 7, tone, [
    [-143.6, -141],
  ]);
  b.wall("wall", { x: -144.6, z: 258.2 }, { x: -144.6, z: 269.7 }, 7, tone);
  b.put("booth", -155, 262.6, 6, 1.4, 1.25);
  for (const x of [-160.4, -149.6]) b.put("speaker", x, 263, 1.8, 1.4, 3.2);
  b.put("bar", -134.8, 248, 1.2, 13, 1.15);
  b.put("bottles", -130.9, 248, 0.7, 13, 2.9);
  for (const z of [240, 246.5, 253]) {
    b.put("sofa", -168.6, z, 1.6, 4, 0.8);
    b.put("table", -166, z, 1, 1.6, 0.6);
  }
  b.put("desk", -136, 264.4, 2.4, 1.2, 0.8);
  b.put("safe", -131.4, 268.4, 1.6, 1.6, 1.7);
  b.put("shelves", -140.5, 269.2, 5, 0.6, 2.4);
  for (const x of [-157.5, -142.5]) b.put("pillar", x, 233, 1, 1, 4.4);
  b.put("canopy", -150, 231.6, 16, 4.6, 0.5, { base: 4.4 });
}

// --- the works yard: a lock-up, a taxi firm and a car dealer ---
export const works = {
  lockup: { x: 244.6, z: 168 },
  bays: line(4, 219.7, 6.2).map((x) => ({ x, z: 177.4 })),
  cabs: { x: 273.2, z: 122 },
  rank: [117, 122, 127].map((z) => ({ x: 259.4, z })),
  yard: { x: 275.4, z: 177 },
  sale: { x: 262, z: 148 },
  stand: { x: 256, z: 148 },
  show: [
    { x: 259, z: 174, model: 0 },
    { x: 268.6, z: 177.4, model: 5 },
  ],
};
{
  const tone = 0x8b5b43,
    gaps = works.bays.map(({ x }): [number, number] => [x - 2.5, x + 2.5]),
    b = shell("Lantern Lock-up", tone, (b, x0, x1, z) =>
      b.wall("wall", { x: x0, z }, { x: x1, z }, 4.4, tone, gaps, 0.5, 3.4),
    );
  b.back();
  b.put("bench", 217.2, 182.9, 1.4, 1, 0.95);
  for (const x of [222.8, 235.2]) b.put("tyres", x, 183, 1, 1, 1.2);
}
{
  const tone = 0xe0b23a,
    q = site("Magpie Cabs"),
    b = builder(fitted, q.name);
  b.front({ x: 268, z: 116 }, { x: 268, z: 128 }, 4.2, tone, [120.5, 123.5]);
  b.wall("wall", { x: 284, z: 116 }, { x: 284, z: 128 }, 4.2, tone);
  b.wall("wall", { x: 268, z: 116 }, { x: 284, z: 116 }, 4.2, tone);
  b.wall("wall", { x: 268, z: 128 }, { x: 284, z: 128 }, 4.2, tone);
  b.put("roof", q.x, q.z, 16.8, 12.8, 0.5, { base: 4.2, paint: tone });
  b.put("counter", 276, 122, 1, 5, 1.1);
  b.put("map", 283.5, 122, 0.4, 7, 3);
  b.put("sofa", 272, 126.8, 4, 1.4, 0.8);
  b.put("shelves", 279, 116.8, 6, 0.7, 2.4);
}
{
  const tone = 0xd9dde0,
    b = shell("Second Spring", tone, glazed(tone, 263.8, 5));
  b.back();
  b.put("desk", 278, 177, 2.4, 1.2, 0.8);
  b.put("sofa", 279, 168, 4, 1.4, 0.8);
  b.put("plant", 281.4, 181, 1, 1, 1.5);
  b.put("plant", 254.6, 181.4, 1, 1, 1.5);
}
{
  const { put } = builder(fitted, "works");
  put("stand", 254.6, 148, 0.8, 1.4, 1.2);
  put("totem", 246.4, 112.6, 0.9, 0.5, 7);
  for (const z of [140, 146, 152]) put("tyres", 283.6, z, 1.1, 1.1, 1.2);
}

// --- the villa ---
export const villa = {
  door: { x: -466, z: 44 },
  bays: [-447, -441].map((x) => ({ x, z: 50.4 })),
};
{
  const tone = 0xefe9dc,
    b = shell("Villa Ondine", tone, glazed(tone, -466));
  b.front({ x: -478, z: 58 }, { x: -454, z: 58 }, 3.8, tone, [-468.5, -465.5]);
  b.wall(
    "wall",
    { x: -461, z: 40.3 },
    { x: -461, z: 57.7 },
    3.8,
    tone,
    [[48, 50.6]],
    0.3,
  );
  b.put("sofa", -472, 51, 4.4, 1.5, 0.8);
  b.put("table", -472, 48.4, 1.8, 1, 0.45);
  b.put("screen", -472, 41, 3.6, 0.6, 1.5);
  b.put("kitchen", -476.9, 54.6, 1.2, 5, 1);
  b.put("bed", -457, 55.2, 2.4, 3.4, 0.62);
  b.put("shelves", -454.9, 45, 0.8, 5, 2.3);
}
{
  const tone = 0xefe9dc,
    b = shell("Villa garage", tone, (b, x0, x1, z) =>
      b.wall(
        "wall",
        { x: x0, z },
        { x: x1, z },
        3.8,
        tone,
        villa.bays.map(({ x }): [number, number] => [x - 2.5, x + 2.5]),
        0.5,
        3.3,
      ),
    );
  b.back();
}
{
  const { put } = builder(fitted, "garden");
  put("pool", -466, 71, 15, 8, 0.5);
  for (const [x, z, w, d] of [
    [-468, 16, 34, 1],
    [-426, 16, 22, 1],
    [-486, 51, 1, 69],
    [-414, 51, 1, 69],
    [-450, 86, 73, 1],
  ])
    put("hedge", x, z, w, d, 1.5);
  for (const [x, z] of [
    [-481, 24],
    [-481, 80],
    [-420, 24],
    [-420, 80],
    [-434, 66],
    [-452, 80],
  ])
    put("palm", x, z, 0.8, 0.8, 7);
  for (const x of [-471, -466, -461]) put("lounger", x, 79, 0.9, 2.1, 0.5);
}
