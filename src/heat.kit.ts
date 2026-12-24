// Shared by the tests of Crosstown Heat: the real blocks and a steady hand.
import * as T from "three";
import { create } from "./city";
import { cleared, props } from "./crosstown";
import { heat, type Input } from "./heat";
import { bare, props as hoodProps } from "./hoods";
import { pieces } from "./isle";
import type { Block } from "./types";

export const blocks: Block[] = [...props, ...hoodProps, ...pieces];
export const lay = () => {
  const city = create(new T.Scene(), cleared, bare);
  for (let x = -550; x <= 650; x += 100)
    for (let z = -650; z <= 650; z += 100)
      blocks.push(...city.tile(x, z, true).blocks);
};
export const idle: Input = {
  forward: 0,
  right: 0,
  up: false,
  down: false,
  run: false,
  fire: false,
  aim: false,
  boost: false,
  yaw: 0,
  pitch: 0,
};
// Only the blocks around the player, as in the game, where far cells are
// not loaded.
const cells = new Map<string, Block[]>();
export function around({ x, z }: { x: number; z: number }) {
  const a = Math.round(x / 100) * 100,
    b = Math.round(z / 100) * 100,
    key = a + "," + b;
  let list = cells.get(key);
  if (!list) {
    list = blocks.filter(
      (q) =>
        Math.abs(q.x - a) < q.w / 2 + 180 && Math.abs(q.z - b) < q.d / 2 + 180,
    );
    cells.set(key, list);
  }
  return list;
}
// The same numbers every time.
export function dice(seed = 7) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const start = (save = {}) => heat(dice(), save, true);
export type Game = ReturnType<typeof heat>;
export function run(
  g: Game,
  seconds: number,
  input: Partial<Input> = {},
  stop?: () => boolean,
  world = {},
) {
  for (let i = 0; i < seconds * 60; i++) {
    g.step(
      1 / 60,
      { ...idle, ...input },
      { blocks: around(g.player), rain: 0, ...world },
    );
    if (stop?.()) return true;
  }
  return false;
}
export const free = (x: number, z: number, r = 0.34) =>
  !blocks.some(
    (b) =>
      Math.abs(b.x - x) < b.w / 2 + r &&
      Math.abs(b.z - z) < b.d / 2 + r &&
      (b.base ?? 0) < 1.7 &&
      (b.base ?? 0) + (b.h ?? 5.1) > 0.42,
  );
