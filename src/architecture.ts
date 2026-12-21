// Builders write into the parent tile's shared instance batches.
type Put = (
  kind: string,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  yaw?: number,
  roll?: number,
) => void;
type Block = (x: number, z: number, w: number, d: number) => void;
type Lot = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  circular: boolean;
  hue: number;
};
const stone = 0xdaceb9,
  bronze = 0xa26a43,
  steel = 0x304148,
  oak = 0xba8153,
  light = 0xffe6ac;
export function towerLot(
  { x, z, w, d, h, circular, hue }: Lot,
  near: boolean,
  put: Put,
  block: Block,
) {
  const roof = 6 + Math.max(4, Math.round((h - 6) / 3.8)) * 3.8;
  const cladding = hue < 0.33 ? 0x43899b : hue < 0.66 ? 0x67899d : 0x607e77;
  const frame = hue < 0.33 ? 0xb1c5c6 : hue < 0.66 ? 0xe2dcd1 : 0xb6a185;
  const edge = circular ? "round" : "box",
    wall = circular ? "spire" : "wall";
  const levels = roof > 65 ? 3 : roof > 36 ? 2 : 1;
  let base = 6;
  for (let i = 0; i < levels; i++) {
    const top =
      i === levels - 1
        ? roof
        : 6 + 3.8 * Math.round((((roof - 6) / 3.8) * (i + 1)) / levels);
    const W = w * (1 - i * (circular ? 0.13 : 0.17)),
      D = d * (1 - i * 0.12);
    const X = circular ? x : x + Math.sign(x) * i * w * 0.059;
    const H = top - base;
    put(wall, cladding, X, base + H / 2, z, W, H, D);
    put(edge, frame, X, top, z, W + 1, 0.46, D + 1);
    put(edge, steel, X, top - 0.4, z, W + 0.5, 0.3, D + 0.5);
    if (near) {
      // Continuous fins on the sun-facing elevations, interrupted by sky gardens.
      for (const s of [-1, 1]) {
        if (!circular) {
          for (let j = -2; j <= 2; j++)
            put(
              "box",
              frame,
              X + j * W * 0.21,
              base + H / 2,
              z + s * D * 0.5,
              0.19,
              H,
              0.62,
            );
          put(
            "box",
            frame,
            X + s * W * 0.49,
            base + H / 2,
            z,
            0.8,
            H,
            D * 0.18,
          );
        } else {
          for (let j = 0; j < 6; j++) {
            const a = Math.PI * (j / 6 + (s === 1 ? 0 : 1));
            put(
              "box",
              frame,
              X + W * 0.5 * Math.sin(a),
              base + H / 2,
              z + D * 0.5 * Math.cos(a),
              0.18,
              H,
              0.55,
              a,
            );
          }
        }
      }
      if (hue > 0.64 || i === 0) {
        for (let y = base + 7.6; y < top - 1; y += hue > 0.64 ? 7.6 : 15.2) {
          put(edge, stone, X, y, z, W + 2, 0.32, D + 2);
          put(edge, steel, X, y + 0.22, z, W + 1.85, 0.14, D + 1.85);
          if (!circular)
            for (const s of [-1, 1]) {
              put(
                "box",
                frame,
                X,
                y + 1.14,
                z + s * (D / 2 + 0.87),
                W + 1.8,
                0.07,
                0.09,
              );
              for (let k = -1; k <= 1; k++)
                put(
                  "plant",
                  k === 0 ? 0x577834 : 0x364f2f,
                  X + k * W * 0.28,
                  y + 0.56,
                  z + s * (D / 2 + 0.54),
                  W * 0.31,
                  0.88,
                  1.22,
                );
            }
        }
      }
    }
    base = top;
  }
  put(edge, steel, x, roof + 1.45, z, w * 0.4, 2.9, d * 0.44);
  put(edge, frame, x, roof + 3, z, w * 0.43, 0.22, d * 0.47);
  if (roof > 78) put("round", steel, x, roof + 6, z, 0.24, 9, 0.24);
  // Recessed retail plinth with a deep projecting canopy and load-bearing piers.
  const W = w - 2,
    D = d - 2;
  put(edge, stone, x, 5.72, z, w + 2, 0.64, d + 2);
  put(edge, steel, x, 5.25, z, w + 1.6, 0.3, d + 1.6);
  put(wall, 0x435968, x, 2.55, z, W, 5.1, D);
  if (!near) return;
  if (circular) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        px = x + W * 0.5 * Math.cos(a),
        pz = z + D * 0.5 * Math.sin(a);
      put("round", frame, px, 2.6, pz, 0.72, 5.2, 0.72);
      block(px, pz, 0.72, 0.72);
      // Overlapping strips approximate the curved ground floor.
      const t = (i + 0.5) / 6 - 1;
      block(x, z + (t * D) / 2, W * Math.sqrt(1 - t * t), D / 12);
    }
  } else {
    block(x, z, W, D);
    for (const sign of [-1, 1]) {
      for (const j of [-1, 1]) {
        put(
          "box",
          frame,
          x + j * (W / 2 - 0.24),
          2.58,
          z + sign * (D / 2 - 0.14),
          0.75,
          5.16,
          0.58,
        );
        put(
          "box",
          bronze,
          x + j * 1.5,
          1.8,
          z + (sign * D) / 2,
          0.14,
          3.6,
          0.18,
        );
        put(
          "box",
          steel,
          x + j * 0.75,
          1.77,
          z + (sign * D) / 2,
          1.36,
          3.54,
          0.08,
        );
        put(
          "box",
          light,
          x + j * 0.14,
          1.32,
          z + sign * (D / 2 + 0.055),
          0.04,
          0.74,
          0.055,
        );
      }
      put("box", bronze, x, 3.65, z + sign * (D / 2 + 1), 6.8, 0.24, 2.36);
      put("light", light, x, 3.52, z + sign * (D / 2 + 1.93), 6, 0.04, 0.07);
    }
  }
}

// Public reading room at the north plaza. Local +Z faces the entrance.
export function library(put: Put, block: Block) {
  const X = 33,
    Z = -33;
  function part(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    kind = "box",
  ) {
    put(kind, c, X + x, y, Z + z, w, h, d);
  }
  function solid(
    c: number,
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    kind = "box",
  ) {
    part(c, x, h / 2, z, w, h, d, kind);
    block(X + x, Z + z, w, d);
  }
  const width = 26;
  // Limestone podium and projecting copper fascia.
  part(0x978776, 0, 0.009, 0, width, 0.018, 22);
  part(steel, 0, 8.1, 0, 28, 0.65, 24);
  part(stone, 0, 8.58, 0, 28.6, 0.44, 24.6);
  part(bronze, 0, 7.86, 0, 28.2, 0.22, 24.2);
  solid(0x72503a, 0, -10.8, width, 7.9, 0.4);
  for (let n = -16; n <= 16; n++) {
    part(oak, n * 0.79, 7.59, 0, 0.15, 0.35, 22);
    if (n % 5 === 0)
      part(light, n * 0.79 + 0.33, 7.63, 0, 0.095, 0.12, 20, "light");
  }
  for (const s of [-1, 1]) {
    solid(0x99deea, s * 12.88, 0, 0.09, 7.8, 21.6, "glass");
    solid(0x99deea, s * 7.65, 10.92, 10.5, 7.8, 0.08, "glass");
    part(0x95cbd4, 0, 5.95, 10.92, 4.8, 3.72, 0.08, "glass");
    for (let n = -5; n <= 5; n++) {
      const z = n * 2;
      part(steel, s * 12.9, 3.9, z, 0.2, 7.8, 0.13);
      part(bronze, s * 13.3, 4, z, 0.64, 7.6, 0.13);
    }
    for (let n = 0; n < 6; n++) {
      const x = s * (2.4 + n * 2.08);
      part(steel, x, 3.9, 11, 0.13, 7.8, 0.19);
      if (n !== 0) part(bronze, x, 5.92, 11.3, 0.12, 3.75, 0.62);
    }
    for (const z of [-8, 0, 8]) {
      solid(stone, s * 10, z, 0.8, 7.8, 0.8, "round");
      part(bronze, s * 10, 0.22, z, 0.88, 0.44, 0.88, "round");
      part(bronze, s * 10, 7.4, z, 1.1, 0.62, 1.1, "round");
    }
    // Bookshelves, individual spines, low tables and upholstered reading benches.
    solid(0x382925, s * 7, -10, 10.4, 4.6, 0.9);
    for (let row = 0; row < 8; row++) {
      part(oak, s * 7, 0.23 + row * 0.54, -9.46, 10.5, 0.075, 0.28);
      for (let j = 0; j < 52; j++) {
        const h = 0.25 + 0.19 * Math.abs(Math.cos(j * 71 + row * 31));
        part(
          [0x925c40, 0x244350, 0x768463, 0xe3cda0, 0x4d3731][
            (j * 17 + row * 3) % 5
          ],
          s * (2 + j * 0.195),
          0.27 + row * 0.54 + h / 2,
          -9.47,
          0.165,
          h,
          0.26,
        );
      }
    }
    for (let j = 0; j < 6; j++)
      part(bronze, s * (1.84 + j * 2.08), 2.3, -9.34, 0.08, 4.6, 0.2);
    for (const z of [-5, 3]) {
      solid(steel, s * 5, z, 2.9, 0.72, 0.85);
      part(oak, s * 5, 0.77, z, 3.6, 0.1, 1.32);
      part(light, s * 5, 2.8, z, 3, 0.11, 0.12, "light");
      for (const t of [-1, 1]) {
        part(steel, s * 5 + t, 5.18, z, 0.025, 4.72, 0.025);
        solid(0x466464, s * 5, z + t * 1.21, 3.25, 0.48, 0.55);
        part(0x37535a, s * 5, 0.7, z + t * 1.48, 3.25, 0.54, 0.1);
      }
    }
    part(steel, s * 7.72, 4, 11.02, 10.6, 0.16, 0.25);
  }
  part(steel, 0, 4, 12.3, 9, 0.26, 3.1);
  part(light, 0, 3.84, 13.65, 8.7, 0.05, 0.08, "light");
  part(bronze, 0, 4.69, 11.35, 8.8, 1.18, 0.23);
  part(0xffffff, 0, 4.69, 11.48, 8.7, 1.14, 0.01, "sign");
  // Set-back glazed stacks, rooftop screened mechanical plant.
  for (let i = 0; i < 3; i++) {
    const W = 24 - i * 4;
    part(0x5b838c, 0, 12.6 + i * 7.6, -i, W, 7.6, 19 - 2 * i, "wall");
    part(stone, 0, 16.4 + i * 7.6, -i, W + 1, 0.39, 20 - 2 * i);
    for (let n = -4; n <= 4; n++)
      part(bronze, (n * W) / 9, 12.6 + i * 7.6, 9.52 - 2 * i, 0.17, 7.6, 0.51);
  }
}
