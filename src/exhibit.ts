import type { Put } from "./architecture";
import type { Tower } from "./venues";
import { level, type Solid } from "./storey";

const ink = 0x192835,
  brass = 0xd4a357,
  milk = 0xeee4cb,
  jade = 0x1b7866,
  orange = 0xda5c32;
type Gallery = Extract<Tower, { theme: string }>;

// Leave both landings, the full central aisle and the stair approach clear.
// Each exhibit owns its footprint, including any overhanging glass.
export function exhibit(v: Gallery, floor: number, put: Put, solid: Solid) {
  const y = floor * level,
    base = floor ? 0.009 : 0.029;
  const glow =
    v.theme === "sea" ? 0x83faff : v.theme === "space" ? 0xaff0ff : 0xffe5af;
  const part: Put = (k, c, x, h, z, w, b, d, a, r) =>
    put(k, c, x, y + h, z, w, b, d, a, r);
  const box = (
    c: number,
    x: number,
    h: number,
    z: number,
    w: number,
    b: number,
    d: number,
  ) => part("lobby", c, x, h, z, w, b, d);
  const footprint = (x: number, z: number, w: number, h: number, d: number) => {
    solid(x, y + h / 2, z, w, h, d);
    part("contact", 0xffffff, x, base + 0.004, z, w + 0.85, 1, d + 0.85);
  };
  // Wall-mounted collections keep the long western gallery legible from
  // the stairs. Everything is recessed behind the existing wall ribs.
  for (const z of [-5, -1, 3, 7]) {
    box(v.theme === "clay" ? 0x794534 : ink, -10.46, 2.23, z, 0.14, 3.33, 3.65);
    part("light", glow, -10.37, 3.78, z, 0.04, 0.05, 3.45);
    if (v.theme === "space") {
      for (let j = 0; j < 38; j++) {
        const r = j % 5 ? 0.026 : 0.055;
        part(
          "light",
          j % 3 ? milk : glow,
          -10.36,
          2.1 + 1.25 * Math.sin(j * 14.25 + z),
          z + 1.57 * Math.sin(j * 4.8 + floor),
          0.038,
          r,
          r,
        );
      }
      part("decal", brass, -10.36, 2.17, z, 2.16, 2.16, 0.28, Math.PI / 2);
      part("globe", 0x4e8098, -10.34, 2.17, z, 0.13, 1.31, 1.31);
    } else if (v.theme === "clay") {
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 4; k++) {
          const c = [milk, jade, orange, brass][(j + k + floor) % 4];
          part(
            "round",
            c,
            -10.36,
            1.09 + j * 0.72,
            z + (k - 1.5) * 0.86,
            0.62,
            0.12,
            0.62,
            0,
            Math.PI / 2,
          );
          part(
            "decal",
            milk,
            -10.29,
            1.09 + j * 0.72,
            z + (k - 1.5) * 0.86,
            0.43,
            0.43,
            0.4,
            Math.PI / 2,
          );
        }
    } else if (v.theme === "sea") {
      for (let j = 0; j < 14; j++) {
        const h = 1.06 + (2.21 * ((j * 17) % 13)) / 13;
        const w = 0.14 + 0.19 * Math.cos(j * 4) ** 2;
        part(
          "decal",
          j % 3 ? 0x5bbdc1 : milk,
          -10.35,
          h,
          z + 1.39 * Math.sin(j * 2.4 + floor),
          w,
          w,
          w,
          Math.PI / 2,
        );
      }
    } else {
      for (let j = 0; j < 3; j++) {
        part(
          "decal",
          j === floor ? orange : milk,
          -10.34,
          1.68 + 0.66 * (j % 2),
          z + 1.08 * (j - 1),
          1.03,
          1.03,
          1,
          Math.PI / 2,
        );
      }
      box(jade, -10.35, 0.97, z, 0.06, 0.09, 3.32);
    }
  }
  for (const sign of [-1, 1]) {
    const center = sign < 0 ? -5.65 : 4.76;
    part("light", glow, sign * 1.94, base, 1, 0.04, 0.008, 15.7);
    for (const z of [-1.9, 3.1]) {
      const x =
        center + (sign < 0 && v.theme !== "sea" ? (z > 0 ? 0.68 : -0.91) : 0);
      if (v.theme === "clay" && floor < 2) {
        for (const dx of [-1.09, 1.09]) {
          part("round", ink, x + dx, 4, z, 0.036, 1.66, 0.036);
          part("dome", brass, x + dx, 3.12, z, 1.17, 1.22, 1.17);
          part("round", milk, x + dx, 3.08, z, 1.09, 0.075, 1.09);
        }
      }
      // Suspended lamps, canopies and accent trim.
      box(v.color, x, 4.52, z, 4.1, 0.21, 2.54);
      for (const dx of [-1.74, 1.74])
        part("light", glow, x + dx, 4.4, z, 0.085, 0.05, 2.24);
      if (v.theme === "sea") {
        footprint(x, z, 4, 3.6, 2.35);
        box(ink, x, 0.35, z, 4, 0.7, 2.35);
        box(v.color, x, 3.62, z, 4, 0.26, 2.35);
        part("glass", 0x00befe, x, 2.1, z, 3.95, 2.8, 2.31);
        box(0x0a4563, x, 2.1, z - 1.14, 3.92, 2.8, 0.04);
        for (const dy of [0.68, 3.48])
          part("light", glow, x, dy, z, 4.02, 0.042, 2.36);
        for (let k = 0; k < 11; k++) {
          const a = k * 2.4 + z + sign,
            u = x + (floor === 1 ? 1.07 : 1.5) * Math.cos(a),
            b = z + (floor === 1 ? 0.39 : 0.83) * Math.sin(a);
          part(
            "plant",
            k % 2 ? 0xb3917d : 0x356768,
            u,
            0.76,
            b,
            0.81,
            0.44,
            0.5,
          );
          if (floor === 2) {
            if (k > 5) continue;
            const h = 2.18 + 0.7 * Math.cos(a * 2);
            part(
              "bead",
              k % 2 ? 0xc27bbc : 0x60d6e2,
              u,
              h,
              b,
              0.59,
              0.38,
              0.59,
            );
            part("orbit", 0xffc7f4, u, h - 0.06, b, 0.58, 1, 0.58);
            for (let j = -2; j <= 2; j++)
              part(
                "round",
                0xebabdb,
                u + j * 0.064,
                h - 0.32,
                b,
                0.025,
                0.45 + 0.08 * Math.cos(j),
                0.025,
                0,
                0.15 * j,
              );
          } else if (floor === 1) {
            for (let j = -1; j <= 1; j++)
              part(
                "leaf",
                j ? 0x66a531 : 0x1b7e55,
                u,
                0.75,
                b,
                1.66 + 0.54 * Math.sin(a + j),
                0.74,
                0.33,
                a,
                Math.PI / 2 + 0.16 * j,
              );
          } else {
            const c = [0xf17059, 0xecab51, 0xd56b97][k % 3];
            for (let j = -1; j <= 1; j++) {
              part(
                "round",
                c,
                u + j * 0.13,
                1.08,
                b,
                0.102,
                0.61,
                0.1,
                0,
                -j * 0.52,
              );
              part(
                "plant",
                c,
                u + j * 0.245,
                1.36 + 0.16 * Math.sin(a + j),
                b,
                0.16,
                0.52,
                0.17,
              );
            }
          }
        }
        if (floor !== 2)
          for (let j = 0; j < 7; j++) {
            const u = x - 1.32 + j * 0.44,
              h = 2.3 + 0.55 * Math.sin(j * 1.4 + z),
              b = z + 0.56 * Math.cos(j + sign);
            part(
              "bead",
              j % 2 ? 0xf9bf34 : 0x87ecf1,
              u,
              h,
              b,
              0.41,
              0.216,
              0.14,
            );
            part("plant", orange, u - 0.21, h, b, 0.14, 0.19, 0.07);
            part(
              "plant",
              ink,
              u + 0.112,
              h + 0.03,
              b + 0.052,
              0.044,
              0.044,
              0.044,
            );
          }
      } else if (v.theme === "space") {
        footprint(x, z, 3.2, 0.5, 2.5);
        part("round", ink, x, 0.22, z, 3.24, 0.44, 2.6);
        part("orbit", glow, x, 0.44, z, 3.17, 1, 2.54);
        if (floor === 0) {
          const n = (sign < 0 ? 0 : 2) + (z < 0 ? 1 : 0);
          const diameter = [1.83, 1.3, 1.49, 1.75][n];
          part("round", brass, x, 3.38, z, 0.036, 2, 0.036);
          part(
            "globe",
            [0xc38947, 0x3980aa, 0xd66f4e, 0x4f8d95][n],
            x,
            2.27,
            z,
            diameter,
            diameter,
            diameter,
          );
          for (let j = 0; j < 3; j++)
            part(
              "orbit",
              j === 1 ? brass : glow,
              x,
              2.27,
              z,
              2.6 + j * 0.27,
              1,
              2.6 + j * 0.27,
              0,
              sign * 0.31,
            );
          for (let j = 0; j < 3; j++) {
            const a = j * 2.12 + n;
            part(
              "globe",
              j ? milk : orange,
              x + 1.45 * Math.cos(a),
              2.27 + 0.46 * sign * Math.cos(a),
              z + 1.45 * Math.sin(a),
              0.24,
              0.24,
              0.24,
            );
          }
        } else if (floor === 1) {
          footprint(x, z, 2, 2.67, 1.8);
          box(brass, x, 1.43, z, 1.56, 0.69, 1.55);
          part("globe", milk, x, 2.11, z, 1.51, 1.46, 1.51);
          part("globe", ink, x, 2.22, z + 0.47, 1.05, 0.62, 0.72);
          for (const s of [-1, 1])
            for (const t of [-1, 1]) {
              part(
                "round",
                milk,
                x + s * 0.88,
                0.92,
                z + t * 0.71,
                0.072,
                1.19,
                0.072,
                0,
                s * 0.61,
              );
              part(
                "round",
                brass,
                x + s * 1.21,
                0.51,
                z + t * 0.71,
                0.44,
                0.14,
                0.44,
              );
            }
          part("round", ink, x, 3, z, 0.04, 0.8, 0.04);
          part("globe", glow, x, 3.4, z, 0.13, 0.13, 0.13);
        } else {
          footprint(x, z, 2.5, 2.2, 1.5);
          for (const s of [-1, 1])
            part(
              "round",
              brass,
              x + s * 0.47,
              1.45,
              z,
              0.11,
              2.26,
              0.11,
              0,
              s * 0.42,
            );
          const a = sign * 0.76;
          for (const [t, w, h, c] of [
            [0, 0.68, 2.6, milk],
            [1.29, 0.85, 0.25, ink],
            [1.44, 0.68, 0.09, 0x377597],
            [-1.44, 0.27, 0.41, ink],
            [0.55, 0.72, 0.19, brass],
          ])
            part(
              "round",
              c,
              x - t * Math.sin(a),
              2.55 + t * Math.cos(a),
              z,
              w,
              h,
              w,
              0,
              a,
            );
        }
      } else if (v.theme === "clay") {
        const clay = [0xac4e30, 0x336b6b, 0xf0d4ab, 0x863f32, 0x529c95];
        const vessel = (u: number, h: number, s: number, k: number) => {
          const c = clay[k % 5];
          part("globe", c, u, h + 0.46 * s, z, 0.78 * s, s, 0.78 * s);
          for (const [a, b, w, color] of [
            [0.11, 0.18, 0.58, c],
            [0.91, 0.46, 0.32, c],
            [1.14, 0.09, 0.41, brass],
            [1.19, 0.01, 0.3, ink],
          ])
            part("round", color, u, h + a * s, z, w * s, b * s, w * s);
          for (const a of [0.38, 0.49])
            part("orbit", milk, u, h + a * s, z, 0.8 * s, 1, 0.8 * s);
        };
        if (!floor) {
          footprint(x, z, 3.6, 2.4, 1.45);
          box(0x784635, x, 0.44, z, 3.6, 0.88, 1.45);
          box(milk, x, 0.9, z, 3.68, 0.1, 1.53);
          for (let j = 0; j < 3; j++)
            vessel(
              x + (j - 1) * 1.18,
              0.95,
              j === 1 ? 1.38 : 0.86,
              j + (sign + 1) + (z > 0 ? 1 : 0),
            );
        } else if (floor === 1) {
          for (const s of [-1, 1]) {
            const u = x + s * 0.94;
            footprint(u, z, 1.44, 1.2, 1.33);
            part("round", jade, u, 0.43, z, 1.07, 0.86, 1.07);
            part("round", milk, u, 0.93, z, 1.39, 0.14, 1.39);
            vessel(u, 1, 0.59, s + 1);
            footprint(u, z + 1.22, 0.71, 0.65, 0.71);
            part("round", ink, u, 0.27, z + 1.22, 0.25, 0.54, 0.25);
            part("round", brass, u, 0.58, z + 1.22, 0.71, 0.14, 0.71);
          }
        } else {
          footprint(x, z, 2.63, 3, 2.13);
          box(0xa2573a, x, 1.38, z, 2.62, 2.76, 2.11);
          for (let j = 0; j < 5; j++)
            box(ink, x, j * 0.58 + 0.21, z, 2.68, 0.058, 2.15);
          box(ink, x, 1.51, z + 1.08, 1.82, 1.85, 0.14);
          part("light", 0xff902a, x, 1.6, z + 1.16, 1.38, 0.69, 0.04);
          part("round", ink, x, 3.68, z, 0.7, 1.84, 0.7);
        }
      } else {
        const h = floor === 2 ? 1.42 : 0.65;
        footprint(x, z, 3.58, h + 1.24, 1.14);
        box(ink, x, 0.14, z, 3.58, 0.28, 1.14);
        if (floor) {
          part("round", ink, x, h / 2, z - 0.24, 0.12, h, 0.12);
          box(ink, x - 0.07, h, z - 0.14, 0.22, 0.12, 0.36);
        }
        const tube = (
          a: number,
          b: number,
          c: number,
          d: number,
          color: number,
          w = 0.051,
        ) =>
          part(
            "lobby",
            color,
            x + (a + c) / 2,
            h + (b + d) / 2,
            z,
            Math.hypot(c - a, d - b),
            w,
            w,
            0,
            Math.atan2(d - b, c - a),
          );
        for (const s of [-1, 1]) {
          const u = s * (floor === 1 ? 0.85 : 0.66),
            r = floor === 1 ? 0.69 : 0.37;
          const b = floor === 1 ? 0.59 : 0;
          part("rim", ink, x + u, h + b, z, r * 2, r * 2, r * 2);
          part("rim", brass, x + u, h + b, z, r * 1.86, r * 1.86, r);
          for (let j = 0; j < 8; j++)
            tube(
              u - r * Math.cos(j * 0.39),
              b - r * Math.sin(j * 0.39),
              u + r * Math.cos(j * 0.39),
              b + r * Math.sin(j * 0.39),
              milk,
              0.012,
            );
          if (floor === 1) tube(0, 0, u, b, ink, 0.092);
        }
        if (floor !== 1) {
          const c = z > 0 ? orange : jade;
          tube(-0.66, 0, -0.14, -0.04, c);
          tube(-0.66, 0, -0.28, 0.58, c);
          tube(-0.14, -0.04, -0.28, 0.67, c);
          tube(-0.14, -0.04, 0.49, 0.51, c);
          tube(-0.28, 0.56, 0.49, 0.51, c);
          tube(0.66, 0, 0.43, 0.74, ink);
          tube(0.4, 0.74, 0.7, 0.74, ink, 0.078);
          tube(-0.46, 0.7, -0.16, 0.7, ink, 0.097);
          part("rim", ink, x - 0.14, h - 0.04, z, 0.25, 0.25, 0.42);
        }
      }
    }
  }
}
