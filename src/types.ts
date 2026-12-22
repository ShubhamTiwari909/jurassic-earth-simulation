import type { Group } from "three";
export type Id = "earth" | "city";
export type Block = {
  x: number;
  z: number;
  w: number;
  d: number;
  h?: number;
  base?: number;
}; // center and FULL width/depth
export type Tile = {
  setLow?: (low: boolean) => void;
  group: Group;
  blocks: Block[];
  // Street and hall lamps, by bulb height.
  lamps?: { x: number; y: number; z: number; power?: number }[];
  dispose: () => void;
};
export type World = {
  // Surfaces that carry the mirrored picture.
  water?: import("three").Material[];
  overview?: (enabled: boolean, x: number, z: number) => void;
  tile: (x: number, z: number, near: boolean) => Tile;
  update: (
    seconds: number,
    x: number,
    z: number,
    delays?: number[],
    meal?: import("./wildlife").Meal,
  ) => void;
  dispose: () => void;
};
// tile centers are multiples of 100 PLUS 50. seconds absolute world time.
