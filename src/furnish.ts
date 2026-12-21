import type { Put } from "./architecture";
import type { Solid } from "./storey";
import type { Venue } from "./venues";

const oak = 0xad7346,
  dark = 0x222d31,
  gold = 0xd8a765,
  linen = 0xf3e6c9,
  glow = 0xffecbd;
const spines = [0x21444c, 0x9b422a, 0xe3bf83, 0x437872, 0xaf7038, 0x493b4e];

// All offsets are measured from the current floor. Reserve the aisle by
// the south glazing and the north landing for the full width of the flight.
export function furnish(v: Venue, floor: number, put: Put, solid: Solid) {
  const upper = floor > 0,
    accent = v.color;
  function part(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    kind = "lobby",
    yaw = 0,
    roll = 0,
  ) {
    put(kind, color, x, floor + y, z, w, h, d, yaw, roll);
  }
  // Use a single contact volume per piece, including open shelf bays.
  function footprint(x: number, z: number, w: number, h: number, d: number) {
    solid(x, floor + h / 2, z, w, h, d);
    part(
      0xffffff,
      x,
      upper ? 0.006 : 0.036,
      z,
      w + 0.92,
      1,
      d + 0.92,
      "contact",
    );
  }
  function bench(x: number, z: number, color: number) {
    footprint(x, z, 3, 0.96, 0.98);
    part(dark, x, 0.18, z, 2.8, 0.34, 0.84);
    part(color, x, 0.44, z, 3, 0.32, 0.97);
    part(color, x, 0.74, z - 0.39, 3, 0.48, 0.2);
    for (const s of [-1, 1])
      part(gold, x + 1.42 * s, 0.59, z, 0.12, 0.43, 0.98);
  }
  function pendant(x: number, z: number) {
    const top = upper ? 3.63 : 4.7;
    part(gold, x, top - 0.46, z, 0.04, 0.92, 0.04, "round");
    part(accent, x, top - 0.94, z, 1.05, 0.19, 1.05, "round");
    part(glow, x, top - 1.05, z, 0.94, 0.04, 0.94, "light");
  }
  function plant(x: number, z: number, y: number, size: number) {
    part(
      linen,
      x,
      y + 0.26 * size,
      z,
      0.76 * size,
      0.52 * size,
      0.76 * size,
      "round",
    );
    part(
      gold,
      x,
      y + 0.48 * size,
      z,
      0.79 * size,
      0.06 * size,
      0.79 * size,
      "round",
    );
    part(
      dark,
      x,
      y + 0.53 * size,
      z,
      0.68 * size,
      0.02 * size,
      0.68 * size,
      "round",
    );
    for (let i = 0; i < 17; i++)
      part(
        [0x31724c, 0x86a443, 0x16503f][i % 3],
        x,
        y + 0.49 * size,
        z,
        size * (0.66 + i * 0.017),
        size,
        0.29 * size,
        "leaf",
        i * 2.4,
        0.1 + 0.079 * i,
      );
  }
  function casework(x: number, z: number, records: boolean) {
    const rows = records ? 2 : 4;
    footprint(x, z, 3.4, 0.18 + rows * 0.49, 0.76);
    part(dark, x, 0.1 + rows * 0.245, z - 0.32, 3.4, 0.16 + rows * 0.49, 0.1);
    for (const side of [-1, 1])
      part(
        oak,
        x + side * 1.66,
        0.1 + rows * 0.245,
        z,
        0.08,
        0.16 + rows * 0.49,
        0.76,
      );
    for (let k = 0; k <= rows; k++) {
      const y = 0.12 + k * 0.49;
      part(oak, x, y, z, 3.34, 0.09, 0.76);
      if (k === rows) break;
      const count = records ? 7 : 28;
      for (let i = 0; i < count; i++) {
        const px = x + 3.18 * ((i + 0.5) / count - 0.5),
          h = records ? 0.39 : 0.26 + 0.12 * Math.abs(Math.sin(i * 9 + z + k));
        part(
          spines[(i + 3 * k + Math.floor(Math.abs(z))) % 6],
          px,
          y + 0.05 + h / 2,
          z,
          (0.96 * 3.18) / count,
          h,
          0.48,
        );
        if (records) {
          part(
            dark,
            px,
            y + 0.24,
            z + 0.25,
            0.3,
            0.015,
            0.3,
            "round",
            Math.PI / 2,
            Math.PI / 2,
          );
          part(
            gold,
            px,
            y + 0.24,
            z + 0.27,
            0.095,
            0.02,
            0.095,
            "round",
            Math.PI / 2,
            Math.PI / 2,
          );
        } else part(gold, px, y + 0.12, z + 0.243, 0.085, 0.015, 0.01);
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = upper ? -1 + side * 4.8 : side * 5.5;
    const z = upper ? 2.5 : 3.65;
    pendant(x, z);
    if (!upper) pendant(x, -3.65);
    if (!upper && (v.use === "books" || v.use === "music")) {
      for (const aisle of [-3.5, 1.8]) casework(x, aisle, v.use === "music");
    } else if (v.use === "garden") {
      for (const row of [-2.45, 3]) {
        const w = upper ? 3.9 : 2.95;
        footprint(x, row, w, 1.67, 1.55);
        part(dark, x, 0.14, row, w - 0.22, 0.28, 1.35);
        part(upper ? accent : oak, x, 0.52, row, w, 0.64, 1.55);
        part(gold, x, 0.83, row, w + 0.06, 0.055, 1.6);
        for (const k of [-1, 0, 1])
          plant(x + k * w * 0.31, row, 0.86, k === 0 ? 1.2 : 0.71);
        if (upper) {
          for (const k of [-1, 1])
            part(accent, x + k * (w / 2 - 0.04), 1.72, row, 0.07, 2, 0.07);
          part(dark, x, 2.71, row, w, 0.14, 0.73);
          for (const k of [-1, 0, 1])
            part(
              0xe6ffca,
              x,
              2.63,
              row + k * 0.24,
              w - 0.22,
              0.025,
              0.08,
              "light",
            );
        }
      }
    } else if (v.use === "design") {
      for (const row of [-2.5, 3]) {
        footprint(x, row, 3.7, 1.65, 2.3);
        part(accent, x, 0.46, row, 3.25, 0.87, 1.95);
        part(oak, x, 0.94, row, 3.7, 0.1, 2.3);
        part(dark, x, 1.01, row, 3.48, 0.05, 2.09);
        for (let i = -3; i <= 3; i++) {
          for (let j = -1; j <= 1; j++) {
            const h =
              0.16 + 0.85 * Math.pow(Math.cos(i + row + side * 1.4 + j), 4);
            const px = x + i * 0.47,
              pz = row + j * 0.64;
            const shape = upper && (i + j) % 2 ? "round" : "lobby";
            part(
              (i + j) % 3 ? linen : gold,
              px,
              1.03 + h / 2,
              pz,
              0.33,
              h,
              0.44,
              shape,
            );
            part(accent, px, 1.06 + h, pz, 0.35, 0.04, 0.46, shape);
          }
        }
        if (upper)
          for (const k of [-1, 1]) {
            footprint(x + k, row + 1.56, 0.53, 0.61, 0.53);
            part(dark, x + k, 0.27, row + 1.56, 0.12, 0.54, 0.12, "round");
            part(oak, x + k, 0.57, row + 1.56, 0.52, 0.09, 0.52, "round");
          }
      }
    } else if (upper && v.use === "hotel") {
      footprint(x, 2, 3.42, 1.37, 3.96);
      part(accent, x, 0.71, 0.13, 3.42, 1.36, 0.18);
      part(oak, x, 0.28, 2, 3.28, 0.54, 3.88);
      part(linen, x, 0.68, 2, 3.24, 0.34, 3.78);
      part(accent, x, 0.86, 3.28, 3.29, 0.09, 0.82);
      for (const k of [-1, 1])
        part(0xfff8e3, x + k * 0.78, 0.98, 0.84, 1.38, 0.22, 0.78);
      footprint(x, -1.89, 5.55, 2.93, 0.17);
      part(oak, x, 1.46, -1.89, 5.55, 2.92, 0.17);
      for (let i = -15; i <= 15; i++)
        part(accent, x + i * 0.18, 1.48, -1.77, 0.087, 2.9, 0.095);
      bench(x, 6.2, accent);
    } else {
      bench(x, z, accent);
      if (upper && v.use === "music") {
        for (const k of [-1, 1]) {
          const px = x + k * 1.38;
          footprint(px, -2, 0.82, 1.9, 0.82);
          part(oak, px, 0.95, -2, 0.82, 1.9, 0.82);
          for (const y of [0.57, 1.38]) {
            part(
              dark,
              px,
              y,
              -1.56,
              0.61,
              0.08,
              0.61,
              "round",
              Math.PI / 2,
              Math.PI / 2,
            );
            part(
              gold,
              px,
              y,
              -1.5,
              0.24,
              0.06,
              0.24,
              "round",
              Math.PI / 2,
              Math.PI / 2,
            );
          }
        }
        footprint(x, -2, 1.76, 0.79, 0.8);
        part(dark, x, 0.39, -2, 1.76, 0.78, 0.8);
        part(gold, x, 0.81, -2, 0.72, 0.04, 0.72, "round");
        part(linen, x, 0.85, -2, 0.17, 0.035, 0.17, "round");
      } else if (upper) casework(x, -2.45, false);
      else {
        footprint(x, -3, 1.2, 1.76, 1.2);
        plant(x, -3, 0, 1.5);
      }
    }
  }
  if (!upper) {
    footprint(0, -6.35, 5.2, 1.2, 1.32);
    part(accent, 0, 0.55, -6.35, 5.1, 1.08, 1.27);
    part(linen, 0, 1.13, -6.35, 5.2, 0.12, 1.32);
    for (let i = -15; i <= 15; i++)
      part(gold, i * 0.16, 0.55, -5.71, 0.034, 1.04, 0.046);
    part(dark, -1.4, 1.44, -6.36, 0.8, 0.48, 0.14);
    plant(1.72, -6.35, 1.2, 0.46);
  }
}
