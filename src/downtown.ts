import type { Put, Block } from "./architecture";
export const destinations = {
  "Orchard Grocer": [-167, 84],
  "Harbor Apartments": [-133, -116],
  "Canal Parking": [-133, 84],
  "Cobalt Records": [167, -116],
} as const;
export const downtown = (x: number, z: number) =>
  Math.max(Math.abs(x), Math.abs(z)) <= 250;
// Middle of the tune bay, measured from the centre of Canal Parking.
export const tuneBay = { x: -133, z: 67, v: -2.6 };
const sand = 0xe7d9bc,
  iron = 0x253238,
  oak = 0xaa653d,
  light = 0xffdfad;

// All four addresses reuse the existing lot grid. The clear centre aisle
// continues from the pavement to the back wall, including the drive-in bays.
export function frontage(
  x: number,
  z: number,
  near: boolean,
  put: Put,
  block: Block,
) {
  const index = Object.values(destinations).findIndex(
    ([a, b]) => x === a && z === b - 17,
  );
  if (index < 0) return false;
  const garage = index === 2,
    home = index === 1,
    record = index === 3;
  const accent = [0x215746, 0xa24f36, 0x324559, 0x244499][index];
  const part = (
    c: number,
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    k = "box",
  ) => put(k, c, x + u, y, z + v, w, h, d);
  function solid(
    c: number,
    u: number,
    v: number,
    w: number,
    h: number,
    d: number,
    k = "box",
  ) {
    part(c, u, h / 2, v, w, h, d, k);
    block(x + u, z + v, w, d, h);
  }
  const opening = garage ? 4.6 : 2;
  part(iron, 0, 4.85, 0, 23, 0.38, 22);
  block(x, z, 23, 22, 0.38, 4.66);
  solid(garage ? 0x646974 : sand, 0, -10.4, 22, 4.7, 0.35);
  for (const s of [-1, 1]) {
    solid(accent, s * 10.85, 0, 0.35, 4.7, 21);
    const span = 11 - opening,
      offset = s * (opening + span / 2);
    solid(
      garage ? iron : 0xa7dfe2,
      offset,
      10.4,
      span,
      4.7,
      0.14,
      garage ? "box" : "glass",
    );
    part(accent, offset, 0.32, 10.4, span, 0.64, 0.38);
    for (let i = 0; i <= 4; i++)
      part(iron, s * (opening + (span * i) / 4), 2.37, 10.5, 0.12, 4.74, 0.22);
    part(accent, s * 10.8, 2.34, 10.58, 0.7, 4.7, 0.57);
  }
  part(accent, 0, 4.08, 10.62, 22, 1.24, 0.45);
  part(sand, 0, 4.81, 11.3, 23, 0.27, 3.5);
  part(light, 0, 4.59, 12.66, 21.7, 0.08, 0.09, "light");
  part(
    0xffffff,
    0,
    4.07,
    10.87,
    8.6,
    1.05,
    1,
    ["grocer", "residence", "parking", "records"][index],
  );
  const floors = garage ? 3 : home ? 9 : 5;
  for (let i = 0; i < floors; i++) {
    const y = 5.1 + i * 3.7;
    part(
      garage ? iron : 0x486a78,
      0,
      y + 1.8,
      0,
      21.7,
      3.6,
      20.6,
      garage ? "box" : "wall",
    );
    part(sand, 0, y, 0, 22.4, 0.32, 21.4);
    if (!near) continue;
    for (let j = -2; j <= 2; j++) {
      const u = j * 4.25;
      part(accent, u - 1.96, y + 1.85, 10.41, 0.33, 3.66, 0.56);
      if (garage) {
        for (let n = 0; n < 5; n++)
          part(0x77808a, u, y + 0.6 + n * 0.52, 10.55, 3.84, 0.21, 0.23);
        continue;
      }
      part(sand, u, y + 0.1, 11, 3.78, 0.24, 1.65);
      part(iron, u, y + 1.16, 11.76, 3.8, 0.07, 0.07);
      for (let k = -3; k <= 3; k++)
        part(iron, u + 0.57 * k, y + 0.68, 11.76, 0.043, 1, 0.04);
      if ((j + i) % 3 === 0) {
        part(oak, u + 0.84, y + 0.47, 11.31, 1.25, 0.46, 0.59);
        part(0x497047, u + 0.84, y + 0.81, 11.31, 1.42, 0.6, 0.63, "plant");
      }
    }
  }
  part(sand, 0, 5.1 + floors * 3.7, 0, 22.6, 0.52, 21.6);
  if (!near) return true;
  part(accent, 0, 2.28, -10.18, 21.5, 4.52, 0.12);
  part(
    0xffffff,
    0,
    3.56,
    -10.06,
    9,
    1.1,
    1,
    ["grocer", "residence", "parking", "records"][index],
  );
  if (!garage) {
    solid(iron, 0, -8.8, 6.5, 1.09, 0.98);
    part(oak, 0, 1.14, -8.8, 6.67, 0.11, 1.08);
    for (let i = -13; i <= 13; i++)
      part(oak, i * 0.23, 0.56, -8.29, 0.075, 0.99, 0.04);
    part(iron, -1.9, 1.46, -8.75, 0.12, 0.62, 0.15);
    part(iron, -1.9, 1.76, -8.75, 0.85, 0.54, 0.15);
    part(0x92d2cc, -1.9, 1.76, -8.66, 0.74, 0.43, 0.04, "light");
    for (const s of [-1, 1]) {
      solid(oak, s * 7, -9.68, 5.4, 2.97, 0.94);
      for (let i = 0; i < 4; i++) {
        part(iron, s * 7, 0.57 + i * 0.65, -9.19, 5.26, 0.56, 0.06);
        part(light, s * 7, 0.84 + i * 0.65, -9.11, 5.26, 0.039, 0.12, "light");
        for (let k = -8; k <= 8; k++)
          part(
            [sand, accent, oak, 0xc95444, 0x97ad8c][(k + 10 + i) % 5],
            s * 7 + k * 0.3,
            0.49 + i * 0.65,
            -9.06,
            0.24,
            0.35 + 0.11 * Math.sin(k * 4 + i),
            0.2,
          );
      }
    }
    for (const u of [-6, 0, 6])
      for (const v of [-4, 3]) {
        part(iron, u, 3.99, v, 0.043, 1.33, 0.043);
        part(oak, u, 3.27, v, 0.92, 0.35, 0.92, "round");
        part(light, u, 3.07, v, 0.81, 0.09, 0.81, "light");
      }
  }
  for (const s of [-1, 1]) {
    for (const v of [-7, -2, 3, 8]) {
      part(light, s * 4, 4.56, v, 3.4, 0.08, 0.22, "light");
      if (garage) {
        part(sand, s * 7, 0.036, v, 6, 0.025, 0.1);
        solid(0xe5a22d, s * 9.8, v - 1.6, 0.25, 0.16, 2);
      }
    }
    if (garage) {
      // The tune bay: a lit frame on the floor, ramps and a tool wall.
      part(0x57f0d8, s * 1.75, 0.03, tuneBay.v, 0.09, 0.02, 6.4, "light");
      part(0x57f0d8, 0, 0.03, tuneBay.v + s * 3.2, 3.5, 0.02, 0.09, "light");
      part(0x3c434a, s * 0.95, 0.04, tuneBay.v, 0.55, 0.05, 5.6);
      solid(0xc9372c, s * 6.6, -9.5, 2.6, 1.15, 0.9);
      for (let i = 0; i < 4; i++)
        part(0xe9edef, s * 6.6, 0.25 + i * 0.27, -9.03, 2.3, 0.04, 0.03);
      part(iron, s * 6.6, 2.4, -10.08, 4.4, 1.5, 0.06);
      for (let i = -4; i <= 4; i++)
        part(
          [0xd9dee1, 0xf0b52e, 0xc9372c][(i + 4) % 3],
          s * 6.6 + i * 0.44,
          2.4 + 0.12 * (i % 2),
          -10,
          0.09,
          0.7 + 0.12 * (Math.abs(i) % 3),
          0.05,
        );
      for (const v of [-7.2, -6.5])
        solid(0x1b1d20, s * 9.6, v, 0.8, 0.9, 0.62, "round");
      continue;
    }
    if (home) {
      solid(oak, s * 6, -4, 6, 1.05, 1.36);
      part(sand, s * 6, 1.08, -4, 6.1, 0.1, 1.45);
      solid(0x755539, s * 7, 4, 4, 0.52, 1.4);
      part(0xc68a55, s * 7, 0.89, 4.57, 4, 0.83, 0.28);
      for (let j = -1; j <= 1; j++)
        part(0xe3bd91, s * 7 + j * 1.3, 0.58, 4, 1.25, 0.21, 1);
      solid(iron, s * 3, 6, 1, 0.9, 1, "round");
      part(0x447344, s * 3, 1.45, 6, 1.53, 1.86, 1.6, "plant");
    } else {
      for (const v of [-6, 0, 6]) {
        solid(oak, s * 6, v, 5.8, 0.82, 1.35);
        for (let i = -3; i <= 3; i++) {
          const color = [0xda663e, 0xe8ac35, 0x87ad53, 0xab3748, 0x546c94][
            (i + 9 + v / 3) % 5
          ];
          const u = s * 6 + i * 0.78;
          part(iron, u, 0.9, v, 0.74, 0.2, 1.24);
          for (let k = -1; k <= 1; k++)
            part(
              color,
              u,
              1.08,
              v + 0.33 * k,
              record ? 0.57 : 0.4,
              record ? 0.54 : 0.38,
              record ? 0.09 : 0.39,
              record ? "box" : "globe",
            );
        }
      }
    }
  }
  return true;
}
