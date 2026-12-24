// Gull Island, out in the sea west of the city: an airfield, a tiny harbour
// and beaches all around. Everything lies on y = 0 like the city.
import type { Spot } from "./crosstown";
import type { Block } from "./types";

export const isle = { x: -1400, z: -120, w: 300, d: 540, r: 90 } as const;
export const strip = { x: -1450, z: -120, w: 20, d: 440 } as const;
// Metres to the edge of the flat land, negative on it.
export function shoreOf(x: number, z: number) {
  const a = Math.abs(x - isle.x) - isle.w / 2 + isle.r,
    b = Math.abs(z - isle.z) - isle.d / 2 + isle.r;
  return (
    Math.hypot(Math.max(a, 0), Math.max(b, 0)) +
    Math.min(Math.max(a, b), 0) -
    isle.r +
    7 * Math.sin(z * 0.04 + x * 0.013) +
    4 * Math.sin(x * 0.07 - z * 0.021)
  );
}
// The same for a shader, on `at`.
export const shoreGlsl = `float isle(vec2 at){vec2 q=abs(at-vec2(${isle.x}.,${isle.z}.))-vec2(${isle.w / 2 - isle.r}.,${isle.d / 2 - isle.r}.);
return length(max(q,0.))+min(max(q.x,q.y),0.)-${isle.r}.+7.*sin(at.y*.04+at.x*.013)+4.*sin(at.x*.07-at.y*.021);}`;
export const slope = 0.075;
export const near = (x: number, z: number) =>
  Math.abs(x - isle.x) < 300 && Math.abs(z - isle.z) < 420;
export const isleBed = (x: number, z: number) =>
  Math.min(0, -shoreOf(x, z) * slope);

export type Piece = Block & { h: number; look: string; paint?: number };
export const pieces: Piece[] = [];
const put = (
  look: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  o: { base?: number; paint?: number } = {},
) => pieces.push({ look, x, z, w, d, h, base: 0, ...o });
// Two hangars open to the west, towards the runway.
for (const [z, paint] of [
  [-175, 0xb9c4c8],
  [-140, 0xc98a5a],
] as const) {
  for (const s of [-1, 1])
    put("side", -1392, z + s * 13, 26, 0.6, 7.6, { paint });
  put("back", -1379.3, z, 0.6, 26.6, 7.6, { paint });
  put("roof", -1392, z, 27.4, 28, 0.5, { base: 7.6, paint });
}
// The tower, a shed and fuel tanks.
put("tower", -1396, -96, 6, 6, 13);
put("cabin", -1396, -96, 9, 9, 3.4, { base: 13 });
put("shed", -1390, -66, 14, 7, 3.6, { paint: 0x8fb0a4 });
for (const z of [-46, -39]) put("fuel", -1392, z, 7.5, 3, 3.1);
// Beach huts in the east, a lighthouse in the north.
for (const [z, paint] of [
  [-70, 0xe58a6a],
  [-52, 0x6fb7b0],
  [-34, 0xe8c46a],
] as const)
  put("hut", -1284, z, 6, 7, 3.2, { paint });
put("light", -1392, -352, 5.4, 5.4, 19);
put("jetty", -1238, -120, 64, 5, 0.5, { base: -0.5 });
for (const [x, z] of [
  [-1405, -60],
  [-1403, -57],
  [-1405.5, -56],
  [-1366, -178],
  [-1366, -136],
])
  put("crate", x, z, 1.5, 1.5, 1.5);
export const palms: Spot[] = [
  { x: -1300, z: -90 },
  { x: -1294, z: -20 },
  { x: -1290, z: -8 },
  { x: -1302, z: 24 },
  { x: -1322, z: 62 },
  { x: -1350, z: 92 },
  { x: -1296, z: -160 },
  { x: -1301, z: -196 },
  { x: -1318, z: -240 },
  { x: -1340, z: -290 },
  { x: -1366, z: -318 },
  { x: -1500, z: -300 },
  { x: -1514, z: -220 },
  { x: -1517, z: -90 },
  { x: -1510, z: 10 },
  { x: -1500, z: 60 },
];
for (const q of palms) put("trunk", q.x, q.z, 0.5, 0.5, 6);
export const refuge = {
  x: -1386,
  z: -57,
  name: "Gull Island",
  color: "#7fd8ff",
};
