// Cormorant Rock: a small prison on an island south-west of the city. Its
// yard lies on y = 0 like the city.
import type { Spot } from "./crosstown";
import type { Block } from "./types";

export const rock = { x: -960, z: 560, w: 150, d: 124, r: 34 } as const;
// A place on the island, from its middle.
export const at = (x: number, z: number): Spot => ({
  x: rock.x + x,
  z: rock.z + z,
});
export function coastOf(x: number, z: number) {
  const a = Math.abs(x - rock.x) - rock.w / 2 + rock.r,
    b = Math.abs(z - rock.z) - rock.d / 2 + rock.r;
  return (
    Math.hypot(Math.max(a, 0), Math.max(b, 0)) +
    Math.min(Math.max(a, b), 0) -
    rock.r +
    3 * Math.sin(z * 0.09 + x * 0.05) +
    2 * Math.sin(x * 0.15 - z * 0.06)
  );
}
// The same for a shader, on `at`.
export const rockGlsl = `float gaol(vec2 at){vec2 q=abs(at-vec2(${rock.x}.,${rock.z}.))-vec2(${rock.w / 2 - rock.r}.,${rock.d / 2 - rock.r}.);
return length(max(q,0.))+min(max(q.x,q.y),0.)-${rock.r}.+3.*sin(at.y*.09+at.x*.05)+2.*sin(at.x*.15-at.y*.06);}`;
export const fall = 0.09;
export const close = (x: number, z: number) =>
  Math.abs(x - rock.x) < 160 && Math.abs(z - rock.z) < 150;
export const rockBed = (x: number, z: number) =>
  Math.min(0, -coastOf(x, z) * fall);

export type Stone = Block & { h: number; look: string };
export const stones: Stone[] = [];
const put = (
  look: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  base = 0,
) => stones.push({ look, ...at(x, z), w, d, h, base });
export const wall = { x: 46, z: 36, h: 5 } as const;
export const gateway = { z: 8, w: 7 } as const;
put("wall", 0, -wall.z, wall.x * 2 + 0.8, 0.8, wall.h);
put("wall", 0, wall.z, wall.x * 2 + 0.8, 0.8, wall.h);
put("wall", -wall.x, 0, 0.8, wall.z * 2, wall.h);
for (const [a, b] of [
  [-wall.z, gateway.z - gateway.w / 2],
  [gateway.z + gateway.w / 2, wall.z],
])
  put("wall", wall.x, (a + b) / 2, 0.8, b - a, wall.h);
export const gateBlock: Block = {
  ...at(wall.x, gateway.z),
  w: 0.4,
  d: gateway.w,
  h: 4,
};
// Two towers with a light each.
export const towers = [at(-wall.x, -wall.z), at(wall.x, wall.z)];
for (const s of [-1, 1]) {
  put("tower", s * wall.x, s * wall.z, 4, 4, 9);
  put("cabin", s * wall.x, s * wall.z, 5.4, 5.4, 2.8, 9);
}
// Eight cells along the north wall, under one roof with a walkway.
export const cells = { x0: -38, n: 8, w: 5, front: -30 } as const;
const right = cells.x0 + cells.n * cells.w;
put("roof", (cells.x0 + right) / 2, -31.2, right - cells.x0 + 0.6, 9, 0.4, 3.4);
for (let i = 0; i <= cells.n; i++) {
  const x = cells.x0 + i * cells.w;
  put("inner", x, -32.8, 0.3, 5.6, 3.4);
  if (i < cells.n) put("bars", x + 1.75, cells.front, 3.2, 0.12, 3.4);
  if (i % 2 === 0) put("post", x, -27, 0.3, 0.3, 3.4);
}
// The third one is the player's.
export const home = cells.x0 + 2.5 * cells.w;
for (let i = 0; i < cells.n; i++)
  put("bunk", cells.x0 + i * cells.w + 1.15, -33.8, 1.9, 2.6, 0.55);
// The laundry in the west, open to the yard.
put("inner", -39.5, 4, 12, 0.4, 3.4);
put("inner", -39.5, 14, 12, 0.4, 3.4);
put("roof", -39.4, 9, 13, 10.8, 0.4, 3.4);
for (const z of [6, 8, 10, 12]) put("washer", -44.6, z, 1.2, 1.5, 1.15);
// Kitchen, tables, the wardens' house, a stand and the hoop.
put("house", 20, -31, 18, 9, 3.6);
for (const x of [-9, 1]) put("table", x, -10, 6, 1, 0.78);
put("house", 38, 22, 9, 8, 3.2);
for (let i = 0; i < 3; i++)
  put("stand", -8, 30 + i * 1.1, 14, 1.1, 0.45 * (i + 1));
put("hoop", 30, -21, 0.3, 0.3, 3.4);
put("pier", 90, gateway.z, 44, 5, 0.5, -0.5);
// A narrow one in the north that the wardens forgot.
put("pier", -8, -76, 3, 36, 0.5, -0.5);
// Big stones on the shore.
export const boulders = Array.from({ length: 46 }, (_, i) => {
  const a = i * 2.399,
    r = 0.93 + ((i * 7) % 10) * 0.017;
  return {
    ...at(Math.cos(a) * 78 * r, Math.sin(a) * 65 * r),
    size: 0.7 + ((i * 13) % 9) * 0.16,
    turn: i * 1.9,
  };
}).filter(
  // Not on the way to the pier or where people come ashore.
  (b) =>
    !(b.x > rock.x && Math.abs(b.z - rock.z - gateway.z) < 7) &&
    Math.hypot(b.x - rock.x + 10, b.z - rock.z + 60) > 9 &&
    Math.hypot(b.x - rock.x + 70, b.z - rock.z - 20) > 9,
);
// Where things happen.
export const spots = {
  cell: at(home, -31.6),
  poster: at(home + 0.9, -34.6),
  bunk: at(home - 0.3, -33.6),
  spoon: at(-1.5, -8.7),
  bags: at(-37, 9),
  van: at(31, gateway.z),
  rope: at(-44.9, 21),
  over: at(-50, 21),
  hole: at(-10, -44),
  boat: at(-108, 21),
} as const;
