import { building, venues, floorCount, type Venue } from "./venues";
import { furnish } from "./furnish";
import type { Put } from "./architecture";

export const level = 5.1,
  flightX = 9.42,
  start = 5.6,
  end = -4,
  edge = 8.43,
  steps = 30;

export function stairHeight(z: number) {
  return level * Math.max(0, Math.min(1, (start - z) / (start - end)));
}
export type Solid = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => void;
const ivory = 0xe0d6c0,
  brass = 0xad7950,
  wood = 0x865336,
  ink = 0x253437,
  lamp = 0xffedbd,
  teal = 0x28645c;

// Local coordinates are shared by the instanced artwork and the rigid bodies.
export function storey(venue: Venue, put: Put, solid: Solid = () => {}) {
  const cafe = venue.warm;
  const accent =
    venue.use === "cafe" ? wood : venue.use === "art" ? ink : venue.color;
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    kind = "lobby",
  ) {
    put(kind, c, x, y, z, w, h, d);
    solid(x, y, z, w, h, d);
  }
  function slab(x: number, z: number, w: number, d: number) {
    box(cafe ? 0xc19773 : 0xb8c5c4, x, level - 0.12, z, w, 0.24, d);
  }
  slab((edge - 11) / 2, 0, edge + 11, 20);
  slab((edge + 11) / 2, (end - 10) / 2, 11 - edge, 10 + end);
  slab((edge + 11) / 2, (start + 10) / 2, 11 - edge, 10 - start);
  box(ink, 0, 9.05, 0, 23, 0.3, 21);
  box(accent, 0, 7, -10, 22, 4, 0.34);
  for (const s of [-1, 1]) {
    box(ivory, s * 11, 7, 0, 0.42, 4, 20);
    for (let j = -4; j <= 4; j++) {
      put("lobby", accent, s * 10.7, 7, j * 2, 0.18, 3.8, 0.24);
      put("light", lamp, s * 10.59, 7.4, j * 2, 0.035, 1.9, 0.09);
    }
  }
  box(0x95c9cd, 0, 7, 10, 22, 4, 0.12, "glass");
  for (let i = -5; i <= 5; i++) {
    put("lobby", accent, i * 2.15, 7, 10, 0.16, 4, 0.43);
    put("lobby", brass, i * 2.15, 7, 10.23, 0.07, 4, 0.1);
  }
  for (let j = -9; j <= 9; j++) {
    put("lobby", cafe ? 0xb58157 : ivory, 0, 8.82, j, 21.6, 0.18, 0.18);
    if (j % 3 === 0) put("light", lamp, 0, 8.72, j, 20, 0.03, 0.075);
  }
  put("lobby", brass, -1, 7.05, -9.75, 9, 3.13, 0.12);
  put(venue.key + "Mural", 0xffffff, -1, 7.05, -9.66, 8.8, 2.93, 1);
  put(venue.key + "Upper", 0xffffff, 8.1, 6.9, -9.79, 4.5, 0.6, 1);

  // The opening spans the whole flight. The long balustrade and return
  // panel protect the upper landing without closing off the top step.
  box(
    0xa2cbd5,
    edge,
    level + 0.58,
    (start + end) / 2,
    0.08,
    1.16,
    start - end,
    "glass",
  );
  box(0xa2cbd5, flightX, level + 0.58, start, 2.12, 1.16, 0.08, "glass");
  put("lobby", accent, edge, level + 1.17, 0.8, 0.12, 0.1, start - end);
  put("lobby", accent, flightX, level + 1.17, start, 2.12, 0.1, 0.12);
  put(
    venue.key + "Upper",
    0xffffff,
    flightX,
    2.84,
    start + 0.06,
    2.09,
    0.31,
    1,
  );
  put("lobby", ink, flightX, 2.84, start, 2.14, 0.43, 0.09);
  const run = (start - end) / steps,
    rise = level / steps;
  for (let i = 0; i < steps; i++) {
    const y = (i + 1) * rise,
      z = start - run * (i + 0.5);
    put("lobby", accent, flightX, y / 2, z, 2, y, run);
    put(
      "lobby",
      cafe ? 0xc49260 : 0x9baba8,
      flightX,
      y - 0.024,
      z,
      2,
      0.048,
      run + 0.008,
    );
    put(
      "light",
      lamp,
      flightX,
      y - 0.034,
      z + run / 2 + 0.007,
      1.88,
      0.018,
      0.014,
    );
    if (i % 3 === 0) {
      for (const x of [edge, 10.41])
        put("lobby", brass, x, y + 0.48, z, 0.055, 1, 0.055);
      put("lobby", accent, edge, level + 0.58, z, 0.07, 1.16, 0.07);
    }
  }
  for (const x of [edge, 10.41]) {
    put(
      "lobby",
      brass,
      x,
      level / 2 + 1.05,
      0.8,
      Math.hypot(level, start - end),
      0.095,
      0.09,
      Math.PI / 2,
      Math.atan2(level, start - end),
    );
  }
  if (venue.use !== "cafe" && venue.use !== "art") {
    furnish(venue, level, put, solid);
    return;
  }
  // Upper rooms keep a clear circulation path along both ends and the stairs.
  for (const s of [-1, 1]) {
    const x = -1 + s * 4.8;
    if (cafe) {
      put("lobby", 0x613c35, x, level + 0.007, 2.5, 4.5, 0.012, 4.65);
      put("lobby", 0xb27a46, x, level + 0.015, 2.5, 4.32, 0.008, 4.44);
      put("lobby", 0x925641, x, level + 0.021, 2.5, 4.23, 0.006, 4.35);
      for (const z of [1, 4]) {
        box(teal, x, level + 0.24, z, 3.6, 0.48, 0.92);
        box(
          teal,
          x,
          level + 0.68,
          z + (z === 1 ? -0.39 : 0.39),
          3.6,
          0.59,
          0.18,
        );
        for (const side of [-1, 1]) {
          put("lobby", teal, x + side * 1.74, level + 0.6, z, 0.19, 0.4, 0.96);
          put(
            "lobby",
            brass,
            x + side * 1.74,
            level + 0.82,
            z,
            0.19,
            0.054,
            0.96,
          );
        }
        for (const k of [-1, 0, 1])
          put(
            "lobby",
            k === 0 ? 0xdda75b : 0x648983,
            x + k * 1.16,
            level + 0.52,
            z,
            1.11,
            0.15,
            0.76,
          );
      }
      box(wood, x, level + 0.34, 2.5, 2.65, 0.68, 0.94);
      put("lobby", ivory, x, level + 0.7, 2.5, 2.81, 0.08, 1.05);
      put("round", brass, x, level + 0.94, 2.5, 0.28, 0.4, 0.28);
      for (let i = 0; i < 10; i++)
        put(
          "leaf",
          i % 2 ? 0x4e9968 : 0x216653,
          x,
          level + 1.12,
          2.5,
          0.37,
          0.49,
          0.18,
          i * 2.4,
          0.61 + 0.062 * i,
        );
      for (const side of [-1, 1]) {
        put(
          "round",
          ivory,
          x + side * 0.93,
          level + 0.81,
          2.5,
          0.15,
          0.14,
          0.15,
        );
        put(
          "round",
          0x382820,
          x + side * 0.93,
          level + 0.883,
          2.5,
          0.129,
          0.006,
          0.129,
        );
      }
      put("round", brass, x, 8.36, 2.5, 0.04, 0.95, 0.04);
      put("round", ink, x, 7.88, 2.5, 1.32, 0.19, 1.32);
      put("light", lamp, x, 7.77, 2.5, 1.22, 0.05, 1.22);
    } else {
      for (const z of [-3, 3]) {
        box(ink, x, level + 0.068, z, 2.38, 0.136, 2.38);
        box(ivory, x, level + 0.45, z, 2.5, 0.63, 2.5);
        put("lobby", brass, x, level + 0.15, z, 2.51, 0.045, 2.51);
        put("light", lamp, x, level + 0.78, z, 2.34, 0.04, 2.34);
        solid(x, level + 1.88, z, 1.95, 2.24, 1.95);
        for (let i = 0; i < 19; i++) {
          const a = i * 0.175 * s;
          put(
            "lobby",
            z * s > 0 ? brass : teal,
            x,
            level + 0.85 + i * 0.112,
            z,
            2,
            0.085,
            0.52,
            a,
          );
        }
      }
    }
    const potX = x + s * 2.2;
    box(accent, potX, level + 0.37, -1.9, 0.95, 0.74, 0.95);
    for (let i = 0; i < 23; i++)
      put(
        "leaf",
        i % 2 ? 0x43814f : 0x68945a,
        potX,
        level + 0.7,
        -1.9,
        1.15,
        1.35,
        0.37,
        i * 2.4,
        0.13 + i * 0.057,
      );
  }
}

// Save rigid transforms, never velocities or constraints. Each room has a
// separate set so leaving a building cannot move objects in its neighbor.
export type Items = Record<string, number[][]>;
export const pieces = [
  { x: -2, y: 0, z: 6, ball: false },
  { x: -3.3, y: 0, z: 6, ball: true },
  { x: 0.45, y: level, z: -4, ball: false },
  { x: -0.8, y: level, z: -4, ball: true },
];
export function furnitureItems(v: Venue) {
  if (!("floors" in v)) return pieces;
  return v.floors.flatMap((_, i) => [
    { x: -2.5, y: i * level, z: 5.7, ball: false },
    { x: -3.65, y: i * level, z: 5.7, ball: true },
  ]);
}
export function validItems(items: Items) {
  return (
    !!items &&
    typeof items === "object" &&
    !Array.isArray(items) &&
    Object.entries(items).every(([key, list]) => {
      const venue = venues.find((v) => v.key === key);
      return (
        venue &&
        Array.isArray(list) &&
        list.length === furnitureItems(venue).length &&
        list.every(
          (v) =>
            Array.isArray(v) &&
            v.length === 7 &&
            v.every(Number.isFinite) &&
            Math.abs(v[0]) <= 11 &&
            Math.abs(v[2]) <= 10 &&
            v[1] >= 0 &&
            v[1] < floorCount(venue) * level - 0.3 &&
            Math.abs(Math.hypot(...v.slice(3)) - 1) < 0.001,
        )
      );
    })
  );
}
export function validHeight(x: number, z: number, h: number) {
  const venue = building(x, z);
  if (!venue || !Number.isFinite(h)) return false;
  if (z - venue.z > 5 && Math.abs(x - venue.x) < 4 && h >= 0 && h <= 0.8)
    return true;
  const flight =
    x - venue.x > edge && z - venue.z <= start && z - venue.z >= end;
  const y = h - (flight ? stairHeight(z - venue.z) : 0),
    n = Math.round(y / level);
  return (
    n >= 0 &&
    n < floorCount(venue) - (flight ? 1 : 0) &&
    Math.abs(y - n * level) < 0.35
  );
}
