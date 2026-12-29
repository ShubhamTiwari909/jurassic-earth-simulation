// Where the paper hangs: round columns on the pavement, one of them in Ember.
import { edge, hill } from "./country";
import type { Block } from "./types";

export const columns: { x: number; y: number; z: number }[] = [
  { x: -89.8, z: 124 },
  { x: 10.2, z: -76 },
  { x: 110.2, z: 224 },
  { x: 210.2, z: 24 },
  { x: -189.8, z: -76 },
  { x: -489.8, z: -176 },
  { x: -576, z: 10.2 },
  { x: 110.2, z: -376 },
  { x: -389.8, z: -276 },
  { x: 310.2, z: 224 },
  { x: 10.2, z: 524 },
  { x: -476, z: 10.2 },
  { x: 1537, z: 13 },
].map((q) => ({ ...q, y: q.x > edge ? hill(q.x, q.z) : 0 }));
export const stands: Block[] = columns.map((q) => ({
  x: q.x,
  z: q.z,
  base: q.y,
  w: 1.5,
  d: 1.5,
  h: 3.3,
}));
