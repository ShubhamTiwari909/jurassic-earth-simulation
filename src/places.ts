import type { Block, Put } from "./architecture";

// Walk-in places on the downtown grid. All positions inside are measured from
// the middle of the building: u to the east, v to the south and the street.
export const front = 10.4;
export type Key = "market" | "gym" | "mall" | "club" | "arcade" | "range";
export type Place = {
  key: Key;
  name: string;
  x: number;
  z: number;
  // Half the width, the distance to the back wall and the room height.
  half: number;
  back: number;
  tall: number;
  door: number;
  accent: number;
  floor: number;
  // Storeys above the hall.
  upper: number;
};
const hall = { half: 11, back: 10.4, tall: 4.7, door: 2 };
export const places: Place[] = [
  {
    ...hall,
    key: "market",
    name: "Halo Market",
    x: 33,
    z: 67,
    accent: 0x1f7a4d,
    floor: 0xd6d2c5,
    upper: 3,
  },
  {
    ...hall,
    key: "gym",
    name: "Ironworks Gym",
    x: 67,
    z: 67,
    accent: 0xa8321f,
    floor: 0x34373c,
    upper: 4,
  },
  {
    key: "mall",
    name: "Meridian Mall",
    x: -50,
    z: 67,
    half: 28,
    back: 10.4,
    tall: 8.4,
    door: 4,
    accent: 0x274f7d,
    floor: 0xe4dccb,
    upper: 0,
  },
  {
    ...hall,
    key: "club",
    name: "Club Pulsar",
    x: 167,
    z: 67,
    accent: 0x5a2290,
    floor: 0x17151f,
    upper: 2,
  },
  {
    ...hall,
    key: "arcade",
    name: "Pixel Palace",
    x: 233,
    z: 67,
    accent: 0x116a72,
    floor: 0x20204a,
    upper: 2,
  },
  {
    ...hall,
    key: "range",
    name: "Longshot Range",
    x: -233,
    z: 67,
    back: 17.6,
    accent: 0x66783f,
    floor: 0x6a6f6b,
    upper: 0,
  },
];
export const placeOf = (key: Key) => places.find((p) => p.key === key)!;
// Where the map drops visitors: on the pavement in front of each door.
export const addresses = Object.fromEntries(
  places.map((p) => [p.name, [p.x, p.z + 17] as const]),
);
export const inside = (x: number, z: number, margin = 0) =>
  places.find(
    (p) =>
      Math.abs(x - p.x) < p.half - margin &&
      z - p.z > -p.back + margin &&
      z - p.z < front - margin,
  );

// Things to use. A visitor within the radius gets the button.
export type Spot = { at: Key; id: string; u: number; v: number; r: number };
export const spots: Spot[] = [
  { at: "gym", id: "press", u: -4.6, v: -4, r: 1.7 },
  { at: "gym", id: "run", u: 5, v: -5, r: 1.9 },
  { at: "gym", id: "bag", u: 6.4, v: 3.6, r: 1.9 },
  { at: "club", id: "dance", u: 0, v: -1.2, r: 4.2 },
  { at: "club", id: "bar", u: -7.4, v: 1, r: 1.9 },
  { at: "arcade", id: "swarm", u: -8.5, v: -4.5, r: 1.3 },
  { at: "arcade", id: "bricks", u: -8.5, v: 0, r: 1.3 },
  { at: "arcade", id: "snake", u: 8.5, v: -2.25, r: 1.3 },
  { at: "market", id: "till", u: 5.6, v: 6, r: 2 },
  { at: "mall", id: "clothes", u: -23.5, v: -5.6, r: 2.6 },
  { at: "mall", id: "hair", u: -14.1, v: -5.6, r: 2.6 },
  { at: "mall", id: "shoes", u: -4.7, v: -5.6, r: 2.4 },
  { at: "mall", id: "food", u: 23.5, v: -5.6, r: 2.6 },
  { at: "mall", id: "fountain", u: 0, v: 3.1, r: 1.8 },
  { at: "range", id: "guns", u: 6, v: 6.4, r: 2.6 },
  { at: "range", id: "lane", u: 0, v: 2, r: 11 },
];
// Goods for the trolley dash, with the place on the shelf that lights up.
export const goods = [
  { name: "bread", u: -3.2, v: -3.5, y: 1.35, color: 0xc98a45 },
  { name: "coffee", u: -5.2, v: 3.2, y: 1.35, color: 0x6b3f22 },
  { name: "pasta", u: 3.2, v: -4, y: 0.95, color: 0xe8c24a },
  { name: "cereal", u: 5.2, v: 1.5, y: 1.35, color: 0xd8502f },
  { name: "soap", u: 8.8, v: -3, y: 0.95, color: 0x6fb6e8 },
  { name: "tea", u: -8.8, v: -1, y: 0.95, color: 0x4d8a4a },
  { name: "milk", u: -6, v: -8.9, y: 1.4, color: 0xf4f6f7 },
  { name: "juice", u: 5, v: -8.9, y: 1.4, color: 0xf09a2a },
  { name: "apples", u: -5, v: 7.1, y: 0.95, color: 0xc93a2c },
] as const;

const cream = 0xe9ddc6,
  iron = 0x262c33,
  oak = 0xa9683f,
  steel = 0x9aa5ab,
  glow = 0xffe2b0,
  white = 0xffffff;
const { PI, sin } = Math;
type Tools = {
  part: (
    color: number,
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    kind?: string,
    yaw?: number,
    roll?: number,
  ) => void;
  solid: (
    color: number,
    u: number,
    v: number,
    w: number,
    h: number,
    d: number,
    kind?: string,
  ) => void;
  wall: (u: number, v: number, w: number, d: number, h: number) => void;
};

export function store(
  x: number,
  z: number,
  near: boolean,
  put: Put,
  block: Block,
) {
  // The mall fills two lots and is drawn once, with its western one.
  if (x === -33 && z === 67) return true;
  const p = places.find(
    (q) => q.z === z && (q.x === x || (q.key === "mall" && x === -67)),
  );
  if (!p) return false;
  const part: Tools["part"] = (c, u, y, v, w, h, d, k = "box", yaw, roll) =>
    put(k, c, p.x + u, y, p.z + v, w, h, d, yaw, roll);
  const wall: Tools["wall"] = (u, v, w, d, h) =>
    block(p.x + u, p.z + v, w, d, h);
  const solid: Tools["solid"] = (c, u, v, w, h, d, k) => {
    part(c, u, h / 2, v, w, h, d, k);
    wall(u, v, w, d, h);
  };
  const { half, back, tall, accent, door } = p,
    deep = front + back,
    mid = (front - back) / 2,
    top = tall + 0.2,
    dark = p.key === "club" || p.key === "range";
  // Shell: roof, back, sides, and a front with an open door.
  part(iron, 0, top, mid, half * 2 + 1, 0.4, deep + 1.2);
  block(p.x, p.z + mid, half * 2 + 1, deep + 1.2, 0.4, tall);
  if (p.key !== "club")
    part(
      p.key === "range" ? 0x8b918c : 0xc9c5ba,
      0,
      tall - 0.02,
      mid,
      half * 2 - 0.4,
      0.04,
      deep - 0.3,
    );
  part(p.floor, 0, 0.03, mid, half * 2 - 0.3, 0.03, deep);
  solid(
    p.key === "club" ? 0x23262b : p.key === "range" ? 0x59605b : cream,
    0,
    -back,
    half * 2,
    tall,
    0.35,
  );
  for (const s of [-1, 1]) {
    solid(accent, s * (half - 0.15), mid, 0.35, tall, deep);
    const span = half - door,
      off = s * (door + span / 2);
    solid(
      dark ? 0x23262b : 0xa7dfe2,
      off,
      front,
      span,
      tall,
      0.14,
      dark ? "box" : "glass",
    );
    part(accent, off, 0.32, front, span, 0.64, 0.38);
    const panes = Math.round(span / 2.2);
    for (let i = 0; i <= panes; i++)
      part(
        iron,
        s * (door + (span * i) / panes),
        tall / 2,
        front + 0.1,
        0.12,
        tall,
        0.22,
      );
    part(accent, s * (half - 0.2), tall / 2, front + 0.18, 0.7, tall, 0.57);
  }
  part(accent, 0, tall - 0.62, front + 0.22, half * 2, 1.24, 0.45);
  part(cream, 0, top + 0.05, front + 0.9, half * 2 + 1, 0.27, 3.5);
  part(glow, 0, tall - 0.06, front + 2.4, half * 2 - 0.4, 0.08, 0.09, "light");
  const wide = p.key === "mall" ? 13 : 8.6;
  part(
    white,
    0,
    tall - 0.63,
    front + 0.47,
    wide,
    wide / 8.2,
    1,
    p.key + "Sign",
  );
  for (let i = 0; i < p.upper; i++) {
    const y = top + 0.3 + i * 3.7;
    part(0x486a78, 0, y + 1.8, 0, half * 2 - 0.4, 3.6, front * 2 - 0.3, "wall");
    part(cream, 0, y, 0, half * 2 + 0.4, 0.32, front * 2 + 0.6);
    if (near)
      for (let j = -2; j <= 2; j++)
        part(accent, j * 4.9, y + 1.85, front, 0.4, 3.66, 0.6);
  }
  const roof = top + 0.3 + p.upper * 3.7;
  part(cream, 0, roof, 0, half * 2 + 0.6, 0.5, front * 2 + 0.8);
  if (p.upper) block(p.x, p.z, half * 2, front * 2, roof - top + 0.25, top);
  // A landmark on each roof.
  if (p.key === "gym")
    for (const s of [-1, 1]) {
      part(iron, s * 2.6, roof + 2.2, 3, 0.7, 3, 3, "round", 0, PI / 2);
      part(accent, s * 3.3, roof + 2.2, 3, 2.2, 0.6, 2.2, "round", 0, PI / 2);
      part(steel, 0, roof + 2.2, 3, 0.45, 8.4, 0.45, "round", 0, PI / 2);
    }
  if (p.key === "arcade")
    for (const [a, b] of [
      [0, 0],
      [1, 1],
      [-1, 1],
      [1, 2],
      [-1, 2],
      [0, 1],
      [2, 1],
      [-2, 1],
      [2, 3],
      [-2, 3],
      [0, 2],
      [1, 3],
      [-1, 3],
      [0, 3],
    ])
      part(0x62ffd9, a * 1.1, roof + 1 + b * 1.1, 8, 0.95, 0.95, 0.4, "light");
  if (p.key === "club")
    for (let i = 0; i < 9; i++)
      part(
        i % 2 ? 0xff4fd8 : 0x7a5cff,
        i * 1.5 - 6,
        roof + 1.2 + 1.5 * Math.abs(sin(i * 1.3)),
        8.6,
        0.5,
        1.6 + 3 * Math.abs(sin(i * 1.3)),
        0.3,
        "light",
      );
  if (!near) return true;
  furnishing[p.key]({ part, solid, wall });
  return true;
}

const palette = [
  0xda663e, 0xe8ac35, 0x87ad53, 0xab3748, 0x546c94, 0xf1ead8, 0x3f9aa8,
  0x8a4c86,
];
const strips = ({ part }: Tools, rows: number[], color = glow, y = 4.56) => {
  for (const u of rows)
    for (const v of [-7, -2, 3, 8])
      part(color, u, y, v, 3.4, 0.08, 0.22, "light");
};
const plant = ({ part, solid }: Tools, u: number, v: number, size = 1) => {
  solid(iron, u, v, 0.9 * size, 0.7, 0.9 * size, "round");
  part(0x447344, u, 1.3, v, 1.4 * size, 1.5, 1.4 * size, "plant");
};

const furnishing: Record<Key, (t: Tools) => void> = {
  market(t) {
    const { part, solid } = t;
    strips(t, [-7, 0, 7], 0xf6fbff);
    // Four runs of shelves, stocked on both sides.
    for (const at of [-7.4, -4.2, 4.2, 7.4]) {
      solid(0xcdd3d2, at, -0.5, 0.16, 1.9, 9.6);
      solid(0xe8ebea, at, -0.5, 1.0, 0.24, 9.6);
      for (let row = 0; row < 4; row++) {
        const y = 0.24 + row * 0.44;
        part(0xb9c1c2, at, y + 0.01, -0.5, 1.0, 0.03, 9.6);
        for (const s of [-1, 1])
          for (let i = 0; i < 17; i++)
            part(
              palette[(i * 3 + row * 5 + (s > 0 ? 2 : 0) + Math.round(at)) & 7],
              at + s * 0.3,
              y + 0.17 + 0.03 * sin(i * 7 + row),
              -5 + i * 0.56,
              0.3,
              0.26 + 0.07 * sin(i * 5 + row * 3),
              0.4 - 0.08 * Math.abs(sin(i * 3)),
              (i + row) % 5 === 0 ? "round" : "box",
            );
      }
      part(0x1f7a4d, at, 2.2, 4.3, 0.9, 0.5, 0.08);
    }
    // Fridges along the back wall.
    for (let i = -4; i <= 4; i++) {
      if (!i) continue;
      const u = i * 2.35;
      solid(0xdfe6e8, u, -9.75, 2.2, 2.5, 0.9);
      part(0xc6f2ff, u, 2.36, -9.26, 2, 0.06, 0.06, "light");
      for (let row = 0; row < 4; row++)
        for (let k = -3; k <= 3; k++)
          part(
            palette[(k + 3 + row * 2 + i + 8) & 7],
            u + k * 0.27,
            0.5 + row * 0.5,
            -9.24,
            0.16,
            0.34,
            0.14,
            "round",
          );
      part(0xa7dfe2, u, 1.3, -9.12, 2.05, 2.2, 0.03, "glass");
      part(steel, u + 0.92, 1.3, -9.06, 0.05, 1, 0.06);
    }
    // Fruit and vegetables in crates by the window.
    for (let j = 0; j < 3; j++) {
      const u = -9 + j * 2.1;
      solid(oak, u, 7.4, 1.9, 0.72, 1.3);
      for (let i = 0; i < 18; i++)
        part(
          [0x6f9f3c, 0xe58b2c, 0xc93a2c][j],
          u - 0.72 + (i % 6) * 0.29,
          0.8 + (i % 2) * 0.05,
          6.98 + Math.floor(i / 6) * 0.38,
          0.27,
          0.27,
          0.27,
          "globe",
        );
    }
    // Two tills with belts.
    for (const u of [4.2, 7.4]) {
      solid(0x2f6d4c, u, 8, 0.8, 0.92, 2.6);
      part(iron, u, 0.94, 7.7, 0.56, 0.03, 1.7);
      part(iron, u, 1.18, 9, 0.3, 0.5, 0.1);
      part(0x9be8c0, u, 1.32, 8.94, 0.36, 0.26, 0.03, "light");
      part(steel, u + 0.5, 0.5, 8, 0.04, 1, 2.4);
    }
    // Trolleys.
    for (let i = 0; i < 3; i++) {
      part(steel, 9.6, 0.75, 3.4 + i * 0.6, 0.6, 0.4, 0.9, "glass");
      part(steel, 9.6, 0.55, 3.4 + i * 0.6, 0.6, 0.04, 0.9);
      part(0x1f7a4d, 9.6, 1.02, 3.9 + i * 0.6, 0.62, 0.05, 0.05);
    }
  },
  gym(t) {
    const { part, solid } = t;
    strips(t, [-6.5, 0, 6.5], 0xfff1dc);
    // Mirrors, and a red line around the walls.
    for (const s of [-1, 1]) part(0xa8321f, s * 10.6, 2.9, 0, 0.06, 0.16, 20);
    for (let v = -9; v < 8; v += 2.2)
      part(0x9fb7c2, -10.62, 1.55, v + 0.2, 0.05, 2.3, 2.1);
    // Benches with barbells.
    for (const v of [-7.4, -4, -0.6, 2.8]) {
      const u = -7.4;
      part(iron, u, 0.44, v, 1.6, 0.12, 0.46);
      part(0x8d1f16, u, 0.5, v, 1.56, 0.06, 0.4);
      for (const s of [-1, 1]) part(steel, u + s * 0.6, 0.2, v, 0.07, 0.4, 0.4);
      for (const s of [-1, 1]) {
        part(steel, u - 0.6, 0.6, v + s * 0.55, 0.07, 1.2, 0.07);
        // The first two bars move with whoever lifts them.
        if (v < -3) continue;
        for (const [w, r, c] of [
          [0.95, 0.46, 0x1c1f23],
          [0.87, 0.4, 0xa8321f],
        ] as const)
          part(c, u - 0.6, 1.24, v + s * w, r, r, 0.07, "gymPlate");
      }
      if (v > -3) part(steel, u - 0.6, 1.24, v, 0.045, 0.045, 2.2);
      t.wall(u, v, 1.8, 1.4, 1.1);
    }
    // Dumbbells along the back wall.
    for (const u of [-6.5, 6.5]) {
      solid(iron, u, -9.6, 6, 0.3, 0.7);
      for (let row = 0; row < 3; row++) {
        part(steel, u, 0.4 + row * 0.42, -9.7, 6, 0.04, 0.4);
        for (let i = 0; i < 9; i++) {
          const w = 0.14 + i * 0.009;
          for (const s of [-1, 1])
            part(
              row === 1 ? 0xa8321f : 0x22262b,
              u - 2.6 + i * 0.65,
              0.53 + row * 0.42,
              -9.7 + s * 0.13,
              w,
              w,
              0.11,
            );
          part(
            steel,
            u - 2.6 + i * 0.65,
            0.53 + row * 0.42,
            -9.7,
            0.04,
            0.04,
            0.3,
          );
        }
      }
      t.wall(u, -9.6, 6, 0.8, 1.6);
    }
    // Treadmills face the middle of the room.
    for (const v of [-7, -5, -3, -1]) {
      const u = 7.4;
      part(iron, u, 0.12, v, 2, 0.2, 0.86);
      part(0x111316, u + 0.05, 0.225, v, 1.7, 0.02, 0.56);
      for (const s of [-1, 1]) {
        part(
          steel,
          u - 0.8,
          0.72,
          v + s * 0.38,
          0.06,
          1.1,
          0.06,
          "box",
          0,
          -0.1,
        );
        part(steel, u - 0.4, 1.02, v + s * 0.38, 0.8, 0.05, 0.05);
      }
      part(iron, u - 0.88, 1.3, v, 0.1, 0.3, 0.8);
      part(0xff8a4a, u - 0.82, 1.32, v, 0.02, 0.18, 0.5, "light");
      t.wall(u, v, 2, 0.9, 1.1);
    }
    // The frame for the punch bag.
    for (const s of [-1, 1]) {
      part(iron, 7.6 + s * 1.2, 1.5, 4.9, 0.12, 3, 0.12);
      part(iron, 7.6 + s * 1.2, 0.05, 4.9, 0.3, 0.1, 1.6);
    }
    part(iron, 7.6, 3, 4.9, 2.5, 0.12, 0.12);
    part(0x7c2a1d, 7.6, 0.05, 4.9, 4, 0.04, 3.4);
    t.wall(7.6, 4.9, 0.6, 0.6, 2.6);
    // Front desk with towels.
    solid(0x2a2d33, -7.4, 7.6, 4, 1.05, 0.8);
    part(0xa8321f, -7.4, 1.07, 7.6, 4.1, 0.05, 0.9);
    for (let i = 0; i < 4; i++)
      part(cream, -8.6 + i * 0.1, 1.14 + i * 0.09, 7.6, 0.5, 0.08, 0.4);
    plant(t, 9.6, 8.6);
  },
  mall(t) {
    const { part, solid } = t;
    // Round columns, a gallery above the shops and a glazed roof.
    for (const u of [-18.8, -9.4, 9.4, 18.8])
      for (const v of [-5.4, 6.6]) {
        solid(cream, u, v, 0.7, 8.4, 0.7, "round");
        part(oak, u, 0.3, v, 0.95, 0.6, 0.95, "round");
        part(glow, u, 7.4, v, 0.9, 0.12, 0.9, "light");
      }
    part(cream, 0, 4.5, -7.9, 55.4, 0.4, 5);
    part(iron, 0, 5.75, -5.45, 55.4, 0.07, 0.07);
    part(0xa7dfe2, 0, 5.2, -5.45, 55.4, 1, 0.04, "glass");
    for (let i = -9; i <= 9; i++) {
      part(iron, i * 3, 5.2, -5.45, 0.06, 1.1, 0.06);
      if (i % 2) part(0x4f8a45, i * 3, 5.1, -5.9, 1.6, 0.8, 0.8, "plant");
      part(0x28404f, i * 3, 6.3, -10.15, 2.4, 2.4, 0.1);
      part(i % 3 ? glow : 0x9fe6ff, i * 3, 6.4, -10.08, 2, 1.9, 0.02, "light");
    }
    for (let i = -6; i <= 6; i++)
      part(0xeaf4ff, i * 4.3, 8.33, 2.4, 3.6, 0.06, 6.4, "light");
    for (let i = -6; i < 6; i++)
      part(iron, i * 4.3 + 2.15, 8.25, 2.4, 0.3, 0.25, 7);
    // Inlaid paths.
    part(0x9d7a55, 0, 0.05, 2.6, 54, 0.012, 0.3);
    part(0x9d7a55, 0, 0.05, -4.6, 54, 0.012, 0.3);
    // Fountain.
    solid(0xf1e8d6, 0, -0.6, 5, 0.55, 5, "round");
    part(0x4db7c9, 0, 0.5, -0.6, 4.6, 0.14, 4.6, "round");
    part(0xf1e8d6, 0, 0.9, -0.6, 0.6, 1.3, 0.6, "round");
    part(0xf1e8d6, 0, 1.55, -0.6, 2, 0.16, 2, "round");
    part(0x8fe3ef, 0, 1.65, -0.6, 1.8, 0.06, 1.8, "round");
    for (let i = 0; i < 10; i++)
      part(
        0xc8f7ff,
        1.02 * Math.cos((i * PI) / 5),
        1.05,
        -0.6 + 1.02 * sin((i * PI) / 5),
        0.05,
        1,
        0.05,
        "light",
      );
    // Benches and planters.
    for (const s of [-1, 1])
      for (const u of [6.5, 14]) {
        solid(oak, s * u, 2.6, 2.6, 0.46, 0.8);
        solid(cream, s * (u + 2.2), 2.6, 1.2, 0.6, 1.2);
        part(0x4f8a45, s * (u + 2.2), 1.2, 2.6, 1.5, 1.4, 1.5, "plant");
      }
    // Six shops side by side.
    const units = [
      ["threads", 0x8c3b4a],
      ["fade", 0x20343f],
      ["kicks", 0xd36b28],
      ["volt", 0x24407a],
      ["petals", 0x3f7d4f],
      ["foodhall", 0xb7862d],
    ] as const;
    units.forEach(([key, color], i) => {
      const u = -23.5 + i * 9.4;
      for (const s of [-1, 1])
        if (s < 0 || i === 5) solid(cream, u + s * 4.6, -8, 0.22, 4.3, 4.6);
      part(color, u, 3.85, -5.6, 9, 0.9, 0.2);
      part(white, u, 3.85, -5.48, 5.6, 0.68, 1, key + "Sign");
      part(color, u, 2.2, -10.12, 9, 4.2, 0.08);
      part(glow, u, 4.2, -8, 7, 0.06, 0.3, "light");
      part(color, u, 0.05, -7.9, 9, 0.012, 4.4);
      if (key === "threads") {
        for (const s of [-1, 1]) {
          part(steel, u + s * 2.6, 1.6, -8.6, 3, 0.05, 0.05);
          for (const e of [-1, 1])
            part(steel, u + s * 2.6 + e * 1.45, 0.8, -8.6, 0.05, 1.6, 0.05);
          for (let k = 0; k < 12; k++)
            part(
              palette[(k * 3 + (s > 0 ? 1 : 4)) & 7],
              u + s * 2.6 - 1.3 + k * 0.235,
              1.12,
              -8.6,
              0.07,
              0.86,
              0.5,
            );
          t.wall(u + s * 2.6, -8.6, 3.1, 0.7, 1.6);
        }
        solid(oak, u + 3.4, -6.4, 1.6, 0.9, 0.6);
      } else if (key === "fade") {
        for (const s of [-1, 1]) {
          const c = u + s * 2;
          part(0x9fb7c2, c, 1.9, -10.04, 1.4, 1.7, 0.04);
          part(glow, c, 2.85, -10.02, 1.4, 0.07, 0.05, "light");
          part(oak, c, 0.95, -9.8, 1.8, 0.08, 0.5);
          solid(steel, c, -8.4, 0.5, 0.36, 0.5, "round");
          part(0x7c1d1d, c, 0.5, -8.4, 0.7, 0.2, 0.7);
          part(0x7c1d1d, c, 0.98, -8.07, 0.66, 0.9, 0.16);
          t.wall(c, -8.4, 0.8, 0.9, 1.2);
        }
        for (let k = 0; k < 6; k++)
          part(
            k % 2 ? 0xffffff : k % 4 ? 0xd12f2f : 0x2f57c4,
            u + 4.1,
            1.4 + k * 0.2,
            -5.5,
            0.26,
            0.2,
            0.26,
            "round",
          );
      } else if (key === "kicks") {
        for (let row = 0; row < 4; row++) {
          part(cream, u, 0.7 + row * 0.6, -9.85, 7.6, 0.05, 0.5);
          for (let k = 0; k < 9; k++) {
            const c = palette[(k * 5 + row * 3) & 7];
            part(
              white,
              u - 3.4 + k * 0.85,
              0.76 + row * 0.6,
              -9.75,
              0.2,
              0.06,
              0.4,
            );
            part(
              c,
              u - 3.4 + k * 0.85,
              0.84 + row * 0.6,
              -9.8,
              0.18,
              0.12,
              0.3,
            );
          }
        }
        solid(oak, u, -7.9, 3, 0.45, 0.8);
      } else if (key === "volt") {
        for (let k = -1; k <= 1; k++) {
          part(0x0d1116, u + k * 2.7, 2.2, -10, 2.4, 1.4, 0.08);
          part(
            [0x4fc3ff, 0xff7ab0, 0x8dff9e][k + 1],
            u + k * 2.7,
            2.2,
            -9.95,
            2.25,
            1.26,
            0.02,
            "light",
          );
        }
        solid(cream, u, -8, 5.6, 0.85, 1);
        for (let k = 0; k < 7; k++)
          part(0x15191d, u - 2.4 + k * 0.8, 0.95, -8, 0.4, 0.18, 0.5);
      } else if (key === "petals") {
        for (let k = 0; k < 16; k++) {
          const a = u - 3.6 + (k % 8) * 1.03,
            v = k < 8 ? -9.5 : -8.2,
            y = k < 8 ? 0.8 : 0.4;
          part(oak, a, y / 2, v, 0.9, y, 0.8);
          part(0x4c8a45, a, y + 0.3, v, 0.7, 0.5, 0.7, "plant");
          for (let n = 0; n < 4; n++)
            part(
              [0xf2577a, 0xf6d34b, 0xf5f2ff, 0xb35cf0][(k + n) & 3],
              a - 0.2 + (n & 1) * 0.4,
              y + 0.6 + 0.08 * n,
              v - 0.18 + (n >> 1) * 0.36,
              0.2,
              0.2,
              0.2,
              "bead",
            );
        }
        t.wall(u, -8.8, 8.3, 2.1, 0.9);
      } else {
        solid(oak, u, -8.4, 7.4, 1.05, 0.9);
        part(cream, u, 1.08, -8.4, 7.6, 0.08, 1);
        for (let k = -1; k <= 1; k++) {
          part(0x1b1f23, u + k * 2.5, 3, -10.02, 2.2, 1, 0.04);
          for (let n = 0; n < 4; n++)
            part(
              glow,
              u + k * 2.5 - 0.3,
              3.32 - n * 0.2,
              -9.98,
              1.2,
              0.05,
              0.02,
              "light",
            );
          part(palette[k + 2], u + k * 2.5, 1.24, -8.4, 0.5, 0.24, 0.5, "dome");
        }
      }
    });
    // Tables of the food hall.
    for (const [a, b] of [
      [20.6, 0.2],
      [24.6, 0.2],
      [22.6, 5],
      [25.6, 6],
    ]) {
      solid(oak, a, b, 1.3, 0.78, 1.3, "round");
      for (let k = 0; k < 4; k++)
        part(
          0xb7862d,
          a + 1.05 * Math.cos((k * PI) / 2 + 0.8),
          0.25,
          b + 1.05 * sin((k * PI) / 2 + 0.8),
          0.45,
          0.5,
          0.45,
          "round",
        );
    }
    // A play corner in the west.
    solid(0xf0b43c, -23.6, 5.4, 1.6, 1.6, 1.6);
    solid(0x3f9aa8, -21.8, 6.2, 1.1, 1.1, 1.1);
    part(0xd8502f, -23.6, 2.2, 5.4, 1.4, 1.4, 1.4, "globe");
  },
  club(t) {
    const { part, solid } = t;
    // The dance floor glows on its own. Its frame is part of the building.
    part(0x3a3350, 0, 0.055, -1.2, 9.4, 0.02, 9.4);
    // Booth of the DJ, between two walls of speakers.
    solid(0x201c2c, 0, -7.9, 4.4, 1.15, 0.9);
    for (let i = 0; i < 9; i++)
      part(
        i % 2 ? 0xff4fd8 : 0x7a5cff,
        -1.9 + i * 0.475,
        0.6,
        -7.43,
        0.06,
        1,
        0.02,
        "light",
      );
    for (const s of [-1, 1]) {
      part(0x0f1013, s * 0.9, 1.2, -7.9, 0.8, 0.08, 0.7);
      part(0x3b3f46, s * 0.9, 1.26, -7.9, 0.56, 0.03, 0.56, "round");
      for (let k = 0; k < 3; k++) {
        solid(0x121318, s * 4.6, -9.2, 1.6, 1 + k, 1);
        part(0x2c2f38, s * 4.6, 0.5 + k, -8.68, 0.8, 0.8, 0.05, "gymPlate");
      }
    }
    // Bar along the western wall.
    solid(0x2a1d3d, -8.9, 1, 0.8, 1.08, 8);
    part(0x8a5cff, -8.46, 0.2, 1, 0.03, 0.05, 7.8, "light");
    part(cream, -8.9, 1.1, 1, 1, 0.05, 8.2);
    for (let row = 0; row < 3; row++) {
      part(0x453160, -10.5, 1.3 + row * 0.55, 1, 0.35, 0.05, 7.4);
      part(0xc58cff, -10.62, 1.36 + row * 0.55, 1, 0.03, 0.05, 7.4, "light");
      for (let i = 0; i < 20; i++)
        part(
          palette[(i * 3 + row) & 7],
          -10.45,
          1.48 + row * 0.55,
          -2.5 + i * 0.37,
          0.11,
          0.32,
          0.11,
          "round",
        );
    }
    for (let i = 0; i < 5; i++) {
      part(steel, -7.9, 0.36, -2 + i * 1.5, 0.07, 0.72, 0.07, "round");
      part(0xff4fd8, -7.9, 0.75, -2 + i * 1.5, 0.42, 0.09, 0.42, "round");
    }
    // Booths with sofas on the eastern side.
    for (const v of [-5, -0.5, 4]) {
      solid(0x4a1f66, 9.7, v, 1, 0.5, 3);
      part(0x5e2a80, 10.2, 0.85, v, 0.3, 0.8, 3);
      solid(iron, 7.9, v, 0.8, 0.62, 1.1, "round");
      part(0xffa9ef, 7.9, 0.68, v, 0.16, 0.14, 0.16, "light");
    }
    // Truss with lamps.
    for (const v of [-5.4, 3]) part(steel, 0, 4.2, v, 18, 0.12, 0.12);
    for (const u of [-5, 5]) part(steel, u, 4.2, -1.2, 0.12, 0.12, 9);
    for (const s of [-1, 1])
      for (const v of [-6, 0, 6])
        part(0x7a3cff, s * 10.6, 3.6, v, 0.05, 0.12, 3.5, "light");
  },
  arcade(t) {
    const { part, solid } = t;
    // Confetti carpet.
    for (let i = 0; i < 90; i++)
      part(
        [0xff5fa2, 0x54e0d8, 0xffd34d, 0x8c7bff][i & 3],
        ((i * 7.3) % 19) - 9.5,
        0.052,
        ((i * 4.7) % 18) - 9,
        0.5,
        0.01,
        0.12,
        "box",
        i,
      );
    // Two rows of cabinets, screens towards the middle.
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const v = -9 + i * 2.25,
          u = s * 10,
          live = (s < 0 && (i === 2 || i === 4)) || (s > 0 && i === 3) ? 1 : 0,
          c = [0xe23d6b, 0x2f7bea, 0xf2a71b, 0x31b36b, 0x8f48e0][
            (i + s + 5) % 5
          ];
        solid(c, u, v, 1, 1, 0.9);
        part(0x14151c, u + s * 0.12, 1.4, v, 0.75, 0.9, 0.9);
        for (const e of [-1, 1]) part(c, u, 1.2, v + e * 0.46, 0.95, 1.9, 0.05);
        part(
          live ? 0xd9fffa : [0x3f7de0, 0xd0508a, 0x47b98a][i % 3],
          u - s * 0.28,
          1.42,
          v,
          0.03,
          0.62,
          0.72,
          "light",
        );
        part(
          0x22242e,
          u - s * 0.52,
          1.02,
          v,
          0.36,
          0.07,
          0.84,
          "box",
          0,
          s * 0.2,
        );
        part(0xe23d3d, u - s * 0.52, 1.13, v - 0.2, 0.07, 0.12, 0.07, "bead");
        for (let k = 0; k < 3; k++)
          part(
            [0xffe14d, 0x4de0ff, 0xff6bd0][k],
            u - s * 0.52,
            1.08,
            v + 0.05 + k * 0.13,
            0.07,
            0.04,
            0.07,
            "round",
          );
        part(
          live ? 0xffe27a : 0xb8b2ff,
          u - s * 0.2,
          2.05,
          v,
          0.3,
          0.26,
          0.86,
          "light",
        );
        if (live) part(0xffe27a, u - s * 1.1, 0.06, v, 0.9, 0.02, 0.9, "decal");
        t.wall(u, v, 1, 0.95, 2.1);
      }
    // Prize counter.
    solid(0x2b2360, 0, -8.9, 7, 1.05, 0.8);
    part(0xffd34d, 0, 1.08, -8.9, 7.1, 0.05, 0.9);
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 13; i++)
        part(
          palette[(i * 5 + row * 3) & 7],
          -3.6 + i * 0.6,
          1.65 + row * 0.62,
          -10,
          0.42,
          0.42,
          0.3,
          i % 3 ? "globe" : "box",
        );
    // Air hockey and claw machines.
    solid(0x1d4fa0, -4.6, 5.8, 1.5, 0.84, 2.8);
    part(white, -4.6, 0.86, 5.8, 1.3, 0.03, 2.6);
    part(0xe23d3d, -4.6, 0.89, 5.8, 1.3, 0.01, 0.05);
    for (const s of [-1, 1])
      part(0xffd34d, -4.6, 0.91, 5.8 + s * 0.9, 0.18, 0.08, 0.18, "round");
    for (const u of [4.4, 6.2]) {
      solid(0xe23d6b, u, 7, 1.3, 0.9, 1.3);
      part(0xa7dfe2, u, 1.6, 7, 1.25, 1.4, 1.25, "glass");
      part(0xe23d6b, u, 2.4, 7, 1.35, 0.25, 1.35);
      part(0xffe27a, u, 2.4, 7.7, 1.1, 0.14, 0.03, "light");
      for (let k = 0; k < 9; k++)
        part(
          palette[(k * 3) & 7],
          u - 0.4 + (k % 3) * 0.4,
          1.08,
          6.6 + Math.floor(k / 3) * 0.4,
          0.36,
          0.36,
          0.36,
          "globe",
        );
      t.wall(u, 7, 1.3, 1.3, 2.4);
    }
    strips(t, [-5, 5], 0xa79bff);
  },
  range(t) {
    const { part, solid } = t;
    strips(t, [-5.5, 5.5], 0xf4f2e4);
    for (const v of [-6, -10, -14])
      for (const u of [-8, -2.7, 2.7, 8])
        part(0xf4f2e4, u, 4.5, v, 2.6, 0.08, 0.2, "light");
    // The table of the firing line closes off the lanes.
    solid(oak, 0, 0.7, 21.4, 1, 0.6);
    part(iron, 0, 1.03, 0.7, 21.4, 0.05, 0.66);
    for (const u of [-10.7, -5.4, 0, 5.4, 10.7]) {
      part(0x3b4230, u, 1.2, 1.1, 0.12, 2.4, 1.7);
      t.wall(u, 1.1, 0.12, 1.7, 2.4);
    }
    for (let i = 0; i < 4; i++)
      part(
        white,
        -8.05 + i * 5.37,
        2.9,
        0.75,
        0.9,
        0.5,
        0.04,
        "lane" + (i + 1),
      );
    for (const u of [-5.4, 0, 5.4])
      part(0xd9c34a, u, 0.05, -8.4, 0.08, 0.012, 17);
    for (const v of [-4.6, -9.6, -14.6])
      part(0xcfd3c4, 0, 0.052, v, 21, 0.012, 0.08);
    // Rubber blocks stop the bullets at the end.
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 5; j++)
        part(
          (i + j) % 2 ? 0x4a4640 : 0x57524a,
          -9.9 + i * 1.8,
          0.45 + j * 0.9,
          -17.2,
          1.76,
          0.86,
          0.4 + 0.1 * ((i * 3 + j) % 2),
        );
    // Counter and gun wall.
    solid(oak, 8.4, 6.4, 0.9, 1.05, 6);
    part(0xa7dfe2, 8.4, 1.1, 6.4, 0.94, 0.05, 6.05, "glass");
    part(0x2f3429, 10.6, 2, 6.4, 0.08, 2.6, 6.4);
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 4; i++) {
        const v = 4.1 + i * 1.5,
          y = 1.2 + row * 0.75;
        part(0x1c1f22, 10.48, y, v, 0.07, 0.09, 0.95);
        part(
          row === 1 ? 0x6b4a2c : 0x30353a,
          10.48,
          y - 0.05,
          v + 0.42,
          0.07,
          0.17,
          0.3,
        );
        part(0x1c1f22, 10.48, y - 0.13, v + 0.1, 0.05, 0.2, 0.08);
        part(steel, 10.52, y + 0.14, v, 0.1, 0.02, 0.06);
      }
    part(glow, 10.5, 3.5, 6.4, 0.06, 0.06, 6, "light");
    // Ammunition, lockers and a bench.
    for (let i = 0; i < 5; i++)
      part(
        0x4c5a30,
        -10,
        0.2 + (i % 3) * 0.36,
        4 + Math.floor(i / 3) * 0.9,
        0.5,
        0.34,
        0.8,
      );
    t.wall(-10, 4.4, 0.6, 1.8, 1);
    for (let i = 0; i < 5; i++) {
      solid(i % 2 ? 0x58653b : 0x4c5a30, -10.2, 6.4 + i * 0.72, 0.6, 2, 0.7);
      part(iron, -9.89, 1.1, 6.6 + i * 0.72, 0.02, 0.2, 0.04);
    }
    solid(oak, -6.6, 8.6, 2.6, 0.46, 0.6);
  },
};
