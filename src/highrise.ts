import { exhibit } from "./exhibit";
import { sill } from "./lift-state";
import type { Tower } from "./venues";
import type { Put } from "./architecture";
import { level, start, end, flightX, steps, edge, type Solid } from "./storey";

const brass = 0xc79652,
  basalt = 0x182d34,
  oak = 0xb47949,
  ivory = 0xe9e1ce,
  light = 0xffe7b6;

// The model and the physics world consume the same local layout. At every
// landing there is a full-width path around the stair and a clear lift lobby.
export function highrise(v: Tower, near: boolean, write: Put, solid: Solid) {
  const top = level * v.floors.length;
  const put: Put = (kind, color, x, y, z, w, h, d, yaw, roll) =>
    write(kind, color, v.x + x, y, v.z + z, w, h, d, yaw, roll);
  const part = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    kind = "lobby",
  ) => put(kind, c, x, y, z, w, h, d);
  const box = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    kind = "lobby",
  ) => {
    part(c, x, y, z, w, h, d, kind);
    solid(x, y, z, w, h, d);
  };
  const band = v.warm ? oak : ivory;
  if (!near) {
    part(0x528495, 0, top / 2, 0, 22, top, 20, "wall");
    for (let i = 1; i < v.floors.length; i++)
      part(band, 0, i * level, 0, 23, 0.38, 21);
  } else {
    // The rear glazing gives riders a view of the skyline as they travel.
    box(0x8dc4ce, 0, top / 2, -10, 22, top, 0.2, "glass");
    for (const s of [-1, 1]) {
      box(ivory, s * 10.78, top / 2, 0, 0.48, top, 20);
      box(basalt, s * 2, top / 2, -8, 0.24, top, 4);
      part(brass, s * 1.82, top / 2, -9.77, 0.09, top, 0.12);
      for (let j = -4; j <= 4; j++) {
        part(v.color, s * 10.47, top / 2, j * 2, 0.22, top, 0.31);
        part(band, s * 10.99, top / 2, j * 2, 0.33, top, 0.54);
      }
    }
    for (let i = 0; i < v.floors.length; i++) {
      const y = i * level;
      const floor =
        "theme" in v
          ? { space: 0x49536a, sea: 0x548187, clay: 0xc89f7a, cycle: 0x92968c }[
              v.theme
            ]
          : i % 2
            ? 0xbaa68a
            : 0xb7c3bd;
      // Recessed perimeter cove and patterned ceiling slats above the central lobby.
      for (let slat = -6; slat <= 6; slat++) {
        part(
          v.warm ? oak : basalt,
          slat * 0.63,
          y + 4.66,
          3.4,
          0.13,
          0.22,
          6.9,
        );
      }
      for (const side of [-1, 1]) {
        part(light, side * 4.07, y + 4.68, 3.4, 0.087, 0.045, 6.93, "light");
        part(brass, side * 4.18, y + 4.69, 3.4, 0.058, 0.21, 6.96);
      }
      // Finish the lobby above the street paving to avoid coplanar surfaces.
      if (!i) part(floor, 0, 0.01, 2, 21.6, 0.02, 16);
      // Walkable slabs leave a continuous 4 x 4 shaft and a stacked stairwell.
      const slab = (a: number, b: number, c: number, d: number) =>
        box(floor, (a + b) / 2, y - 0.13, (c + d) / 2, b - a, 0.26, d - c);
      slab(-11, edge, sill, 10);
      slab(-11, -2, -10, sill);
      slab(2, edge, -10, sill);
      slab(edge, 11, -10, end);
      slab(edge, 11, start, 10);
      if (!i) slab(edge, 11, end, start);
      if (i) box(0x89c2cb, 0, y + 2.5, 10, 22, 5, 0.12, "glass");
      else {
        for (const s of [-1, 1])
          box(0x89c2cb, 6.5 * s, 2.5, 10, 9, 5, 0.12, "glass");
        box(basalt, 0, 4.42, 10, 4, 1.36, 0.23);
      }
      for (let j = -5; j <= 5; j++) {
        if (i || j !== 0) part(basalt, j * 2.1, y + 2.5, 10, 0.14, 5, 0.32);
        if (Math.abs(j) > 1) part(basalt, j * 2.1, y + 2.5, -10, 0.13, 5, 0.25);
      }
      if (i) part(ivory, 0, y - 0.06, 10.29, 23, 0.4, 0.75);
      if (i) part(v.color, 0, y - 0.27, 10.41, 23, 0.14, 0.76);
      for (const s of [-1, 1]) {
        // Lift jambs, hall lanterns and call plates.
        box(v.color, s * 1.59, y + 1.5, sill, 0.98, 3, 0.28);
        part(brass, s * 1.11, y + 1.5, sill + 0.17, 0.08, 3, 0.12);
        part(light, s * 1.17, y + 1.5, sill + 0.18, 0.026, 2.84, 0.08, "light");
        part(basalt, s * 1.54, y + 1.38, sill + 0.16, 0.22, 0.49, 0.08);
        part(light, s * 1.54, y + 1.39, sill + 0.21, 0.1, 0.1, 0.02, "light");
        for (const z of [-7.5, 1, 7.7]) {
          part(basalt, 5.24 * s, y + 4.73, z, 9.85, 0.12, 0.4);
          part(light, 5.24 * s, y + 4.65, z, 9.6, 0.046, 0.11, "light");
        }
      }
      box(v.color, 0, y + 3.95, sill, 4.16, 1.9, 0.29);
      put(v.key + i, 0xffffff, 0, y + 3.47, sill + 0.17, 3.8, 0.53, 1);
      // Frosted partition prevents stepping sideways into another flight.
      box(0x98bfbd, edge, y + 2.55, 0.8, 0.12, level, start - end, "glass");
      if (i === v.floors.length - 1) {
        box(0x9dbbbb, flightX, y + 0.62, start, 2.1, 1.24, 0.1, "glass");
        part(brass, flightX, y + 1.26, start, 2.1, 0.08, 0.12);
      } else {
        const pitch = Math.atan2(level, start - end);
        for (let j = 0; j < steps; j++) {
          const h = ((j + 1) * level) / steps,
            z = start - ((j + 0.5) * (start - end)) / steps;
          part(band, flightX, y + h - 0.115, z, 2, 0.23, 0.325);
          part(
            light,
            flightX,
            y + h - 0.045,
            z + 0.165,
            1.9,
            0.026,
            0.015,
            "light",
          );
          if (j % 3 === 0)
            part(brass, edge + 0.06, y + h + 0.48, z, 0.064, 1, 0.064);
        }
        put(
          "lobby",
          brass,
          edge + 0.06,
          y + level / 2 + 1,
          0.8,
          Math.hypot(start - end, level),
          0.085,
          0.095,
          Math.PI / 2,
          pitch,
        );
        put(v.key + (i + 1), 0xffffff, flightX, y + 3, start, 2.12, 0.32, 1);
      }
      // At the back of the lowest flight there is no staircase down.
      if (!i) box(v.color, flightX, 2.25, end - 0.06, 2, 4.5, 0.12);
      furnishFloor(v, i, put, solid);
    }
    box(basalt, 0, top - 0.14, 0, 22, 0.28, 20);
    part(basalt, 0, 3.99, 11.1, 12, 0.37, 4.6);
    part(v.color, 0, 4.34, 13.32, 10, 1.13, 0.26);
    put(v.key, 0xffffff, 0, 4.33, 13.47, 9.6, 1.03, 1);
    part(light, 0, 3.79, 13.26, 11.85, 0.044, 0.075, "light");
    for (const s of [-1, 1]) {
      box(basalt, s * 2.15, 2, 10, 0.42, 4, 0.68);
      // Keep the street route clear of the projecting sun shades.
      if ("theme" in v) solid(s * 8.78, 1.55, 10.62, 4.68, 3.1, 1.04);
      if ("theme" in v && v.theme === "sea") {
        for (let j = 0; j < 19; j++) {
          const width = 3.3 + 0.81 * Math.sin(j * 0.52);
          part(
            j % 4 ? v.color : 0x50b8c4,
            s * (11 - width / 2),
            0.47 + j * 0.79,
            10.51,
            width,
            0.25,
            1.2,
          );
        }
      } else if ("theme" in v && v.theme === "cycle") {
        for (let j = 0; j < 3; j++)
          for (const k of [-1, 1])
            put(
              "lobby",
              k === 1 ? v.color : oak,
              s * 8.7,
              level * (j + 0.5),
              10.68,
              0.28,
              6.65,
              0.55,
              0,
              k * 0.7,
            );
      } else if ("theme" in v && v.theme === "clay") {
        for (let j = 0; j < 3; j++) {
          part(v.color, s * (7.14 + j * 1.85), top / 2, 10.46, 0.72, top, 1.22);
          for (let i = 0; i < 3; i++)
            part(
              brass,
              s * (7.14 + j * 1.85),
              i * level + 4.89,
              10.46,
              0.79,
              0.27,
              1.32,
            );
        }
      } else
        for (let j = 0; j < 6; j++)
          part(v.color, s * (7.3 + j * 0.66), top / 2, 10.47, 0.18, top, 1.24);
    }
  }
  part(ivory, 0, top, 0, 24, 0.54, 22);
  part(v.color, 0, top + 0.37, 0, 23, 0.25, 21);
  if ("theme" in v && v.theme === "space") {
    part(ivory, 0, top + 0.9, 0, 10, 1.25, 10, "round");
    part(basalt, 0, top + 1.4, 0, 9.6, 9.5, 9.6, "dome");
    part(brass, 0, top + 1.6, 0, 9.9, 0.3, 9.9, "round");
    put("round", ivory, 2.7, top + 5, 0, 1.45, 6, 1.45, 0, -0.63);
  } else part(basalt, 0, top + 1, 0, 10, 1.8, 7);
  for (let j = -4; j <= 4; j++)
    part(0x244756, j * 2.32, top + 0.78, 6, 2.22, 0.11, 4);
}

function furnishFloor(v: Tower, i: number, put: Put, solid: Solid) {
  if ("theme" in v) return exhibit(v, i, put, solid);
  const label = v.floors[i],
    y = i * level;
  const kind = /garden|nursery|plant|palm/i.test(label)
    ? "plant"
    : /book|library|reading/i.test(label)
      ? "book"
      : /lab|workroom/i.test(label)
        ? "model"
        : /sound|record/i.test(label)
          ? "audio"
          : /guest/i.test(label)
            ? "bed"
            : "seat";
  const shade = i % 2 ? v.color : 0x2c5954;
  const part = (
    c: number,
    x: number,
    h: number,
    z: number,
    w: number,
    dY: number,
    d: number,
    k = "lobby",
  ) => put(k, c, x, y + h, z, w, dY, d);
  function base(x: number, z: number, w: number, h: number, d: number) {
    solid(x, y + h / 2, z, w, h, d);
    part(0xffffff, x, i ? 0.007 : 0.027, z, w + 0.84, 1, d + 0.84, "contact");
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? -5.8 : 4.68;
    // A suspended halo above each island.
    part(brass, x, 4, 1, 0.05, 1.7, 0.05, "round");
    part(basalt, x, 3.22, 1, 1.7, 0.2, 1.7, "round");
    part(light, x, 3.1, 1, 1.62, 0.055, 1.62, "light");
    if (kind === "plant") {
      for (const z of [-2, 3]) {
        base(x, z, 3.2, 1.65, 2.5);
        part(v.color, x, 0.38, z, 3.2, 0.75, 2.5);
        part(brass, x, 0.7, z, 3.26, 0.09, 2.56);
        part(0x354e26, x, 0.79, z, 3, 0.1, 2.27);
        for (let j = 0; j < 45; j++) {
          const a = 2.4 * j,
            size = 0.8 + 0.85 * Math.sin(j * 1.8) ** 2;
          put(
            "leaf",
            [0x75ac54, 0x216752, 0x367048][j % 3],
            x + 0.8 * Math.cos(a),
            y + 0.84,
            z + 0.56 * Math.sin(a),
            size,
            size,
            0.47,
            a,
            0.52 + 0.78 * Math.sin(j) ** 2,
          );
        }
      }
    } else if (kind === "book" || kind === "audio") {
      for (const z of [-2, 3]) {
        base(x, z, 3.32, 2.16, 0.86);
        part(basalt, x, 1.09, z - 0.31, 3.32, 2.15, 0.2);
        for (let r = 0; r < 5; r++) {
          part(oak, x, 0.1 + 0.51 * r, z, 3.32, 0.09, 0.86);
          if (r === 4) continue;
          for (let j = -7; j <= 7; j++)
            part(
              [brass, shade, ivory, 0xab432a][(j + 8 + r) % 4],
              x + j * 0.21,
              0.31 + r * 0.51,
              z,
              0.18,
              0.32 + 0.08 * Math.sin(j * j + r),
              0.48,
            );
        }
      }
      if (kind === "audio")
        for (const side of [-1, 1]) {
          const px = x + side * 1.14;
          base(px, 1, 0.86, 2, 0.8);
          part(oak, px, 1, 1, 0.86, 2, 0.8);
          for (const h of [0.55, 1.37])
            put(
              "round",
              basalt,
              px,
              y + h,
              1.44,
              0.64,
              0.08,
              0.64,
              Math.PI / 2,
              Math.PI / 2,
            );
        }
    } else if (kind === "model") {
      base(x, 1, 4, 2.1, 3.6);
      part(shade, x, 0.47, 1, 3.62, 0.94, 3.25);
      part(oak, x, 1, 1, 4, 0.16, 3.6);
      for (let a = -3; a <= 3; a++)
        for (let b = -2; b <= 2; b++) {
          const h = 0.22 + Math.cos(a * 2 + b + s + i) ** 4 * 1.38;
          part(
            b ? ivory : brass,
            x + a * 0.5,
            1.08 + h / 2,
            1 + b * 0.62,
            0.42,
            h,
            0.49,
          );
        }
    } else if (kind === "bed") {
      base(x, 1, 3.8, 1.22, 4.6);
      part(oak, x, 0.35, 1, 3.8, 0.7, 4.6);
      part(ivory, x, 0.82, 1, 3.68, 0.27, 4.48);
      part(shade, x, 0.96, 2.42, 3.73, 0.13, 1.28);
      part(shade, x, 1, -1.25, 3.8, 1.42, 0.14);
      for (const k of [-1, 1])
        part(0xfff2dd, x + k * 0.9, 1.06, -0.47, 1.59, 0.23, 0.76);
    } else {
      part(0xb18e68, x, i ? 0.012 : 0.034, 1, 4.3, 0.02, 5.2);
      for (const k of [-1, 1]) {
        const z = 1 + k * 1.85;
        base(x, z, 3.62, 1, 1);
        part(basalt, x, 0.2, z, 3.36, 0.35, 0.92);
        part(shade, x, 0.49, z, 3.62, 0.32, 1);
        part(shade, x, 0.8, z + k * 0.41, 3.62, 0.58, 0.2);
        for (let j = -1; j <= 1; j++)
          part(j ? ivory : brass, x + j * 1.18, 0.67, z, 1.13, 0.1, 0.68);
      }
      base(x, 1, 2.45, 0.65, 1.24);
      part(oak, x, 0.31, 1, 2.32, 0.62, 1.15);
      part(ivory, x, 0.67, 1, 2.45, 0.11, 1.24);
      part(brass, x, 0.89, 1, 0.31, 0.37, 0.31, "round");
    }
    // Vertical slats and a district mural frame the west wall.
    if (s === -1) {
      part(basalt, -10.39, 2.4, 0, 0.18, 3, 8.5);
      put(
        v.key + "Mural",
        0xffffff,
        -10.28,
        y + 2.4,
        0,
        8.2,
        2.73,
        1,
        Math.PI / 2,
      );
    }
  }
}
