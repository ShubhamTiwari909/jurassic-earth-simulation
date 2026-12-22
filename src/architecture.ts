import * as T from "three";
// Room-local shading for the fixed shelf lights, pendant pools and joinery.
// Keeps dozens of light fittings in one batch without extra shadow maps.
export function readingRoomMaterial() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.54 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 room;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 room=(instanceMatrix*vec4(position,1.)).xyz-vec3(33.,0.,-33.);
 `,
      );
    s.fragmentShader =
      "varying vec3 room;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec3 local=vec3(abs(room.x),room.y,room.z);
 vec2 desk=vec2(local.x-5.,abs(local.z+1.)-4.);
 float pool=exp(-.37*dot(desk,desk));
 float shelf=exp(-1.45*abs(local.z+9.38))*smoothstep(1.5,2.,local.x);
 float spill=exp(-.4*abs(local.z+10.))*(.18+1.5*pow(max(0.,cos(local.x*1.52)),5.));
 float lightGain=.23+.74*pool+shelf*(.3+.55*fract(local.y/.54))+.5*spill;
 if(room.y<.024){
 vec2 q=room.xz/vec2(.22,1.86);
 q.y+=.37*floor(q.x);
 vec2 edge=abs(fract(q)-.5);
 vec2 seam=smoothstep(vec2(.49)-fwidth(q)*.5,vec2(.5),edge);
 float oak=fract(sin(dot(floor(q),vec2(23.4,53.1)))*7243.);
 float grain=sin(room.x*273.+1.5*sin(room.x*48.+room.z*2.));
 diffuseColor.rgb*=vec3(1.12,.86,.61)*(.8+.35*oak+.07*grain)*(1.-.27*max(seam.x,seam.y));
 float contact=length(max(abs(desk)-vec2(1.68,1.54),0.));
 float shade=.46+.54*smoothstep(.0,.92,contact);
 shade*=.45+.55*smoothstep(-9.6,-8.32,room.z);
 diffuseColor.rgb*=shade;
 lightGain*=shade;
 }
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.78,.52)*lightGain;
 `,
      );
  };
  return mat;
}
// Builders write into the parent tile's shared instance batches.
export type Put = (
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
export type Block = (
  x: number,
  z: number,
  w: number,
  d: number,
  h?: number,
  base?: number,
) => void;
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
  openBase = false,
) {
  const roof = 6 + Math.max(4, Math.round((h - 6) / 3.8)) * 3.8;
  const cladding = hue < 0.33 ? 0x43899b : hue < 0.66 ? 0x67899d : 0x607e77;
  const frame = hue < 0.33 ? 0xb1c5c6 : hue < 0.66 ? 0xe2dcd1 : 0xb6a185;
  const edge = circular ? "round" : "box",
    wall = circular ? "spire" : "wall";
  const levels = roof > 65 ? 3 : roof > 36 ? 2 : 1;
  let base = openBase ? 9.8 : 6;
  for (let i = 0; i < levels; i++) {
    const top =
      i === levels - 1
        ? roof
        : 6 + 3.8 * Math.round((((roof - 6) / 3.8) * (i + 1)) / levels);
    const W = w * (1 - i * (circular ? 0.13 : 0.17)),
      D = d * (1 - i * 0.12);
    const X = circular ? x : x + Math.sign(x) * i * w * 0.059;
    const H = top - base;
    // Solid upper storeys, so a glider can crash into or land on them.
    if (near) {
      if (circular)
        for (const s of [0.38, 0.71, 0.92])
          block(X, z, W * s, D * Math.sqrt(1 - s * s), H + 0.2, base);
      else block(X, z, W, D, H + 0.2, base);
    }
    put(wall, cladding, X, base + H / 2, z, W, H, D);
    put(
      near && !circular ? "dressed" : edge,
      frame,
      X,
      top,
      z,
      W + 1,
      0.46,
      D + 1,
    );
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
  if (openBase) {
    put(edge, stone, x, 9.46, z, w + 2, 0.72, d + 2);
    put(edge, steel, x, 9.05, z, w + 1.6, 0.19, d + 1.6);
    return;
  }
  put(
    near && !circular ? "dressed" : edge,
    stone,
    x,
    5.72,
    z,
    w + 2,
    0.64,
    d + 2,
  );
  put(edge, steel, x, 5.25, z, w + 1.6, 0.3, d + 1.6);

  put(wall, 0x435968, x, 2.55, z, W, 5.1, D);
  if (!near) return;
  block(x, z, w + 1.6, d + 1.6, 0.9, 5.1);
  if (circular) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        px = x + W * 0.5 * Math.cos(a),
        pz = z + D * 0.5 * Math.sin(a);
      put("round", frame, px, 2.6, pz, 0.72, 5.2, 0.72);
      block(px, pz, 0.72, 0.72);
      // Overlapping strips approximate the curved ground floor.
      const t = (i + 0.5) / 6 - 1;
      const inner = Math.max(0, Math.abs(t) - 1 / 12);
      block(x, z + (t * D) / 2, W * Math.sqrt(1 - inner * inner), D / 12);
    }
  } else {
    block(x, z, W, D);
    for (const s of [-1, 1])
      for (const j of [-1, 1])
        block(x + j * (W / 2 - 0.24), z + s * (D / 2 - 0.14), 0.75, 0.58);
    for (const sign of [-1, 1]) {
      for (const j of [-1, 1]) {
        put(
          "pier",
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
      block(x, z + sign * (D / 2 + 1), 6.8, 2.36, 0.24, 3.53);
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
    put(kind === "box" ? "interior" : kind, c, X + x, y, Z + z, w, h, d);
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
    block(X + x, Z + z, w, d, h);
  }
  const width = 26;
  // Limestone podium and projecting copper fascia.
  for (let i = 0; i < 11; i++)
    part(0xc0a584, 0, 0.009, i * 2 - 10, width, 0.018, 2);
  // Bronze inlaid compass rose on a fluted walnut screen.
  for (let j = -32; j <= 32; j++)
    part(0x965731, j * 0.39, 4.1, -10.52, 0.077, 7.4, 0.14);
  for (let n = 0; n < 48; n++) {
    const a = (n * Math.PI) / 24;
    const radius = 1.39;
    put(
      "interior",
      bronze,
      X + radius * Math.sin(a),
      4.15 + radius * Math.cos(a),
      Z - 10.06,
      0.19,
      0.075,
      0.2,
      0,
      -a,
    );
    if (n % 3 === 0)
      put(
        "light",
        light,
        X + 1.23 * Math.sin(a),
        4.15 + 1.23 * Math.cos(a),
        Z - 10,
        0.034,
        n % 12 === 0 ? 0.25 : 0.095,
        0.08,
        0,
        -a,
      );
  }
  put("interior", bronze, X, 4.15, Z - 10, 0.83, 0.83, 0.13, 0, 0.785);
  part(light, 0, 4.15, -9.9, 0.06, 2.5, 0.04, "light");
  part(light, 0, 4.15, -9.9, 1.78, 0.06, 0.04, "light");
  part(steel, 0, 8.1, 0, 28, 0.65, 24);
  block(X, Z, 28, 24, 0.65, 7.775);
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
      block(X + s * 13.3, Z + z, 0.64, 0.13);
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
      block(X + s * 5, Z + z, 3.6, 1.32, 0.85);
      for (const leg of [-1, 1]) {
        part(steel, s * 5 + leg * 1.42, 0.38, z, 0.12, 0.72, 1.05);
        part(0xdac29b, s * 5 + leg * 0.93, 0.846, z, 0.44, 0.035, 0.29);
        part(0x305466, s * 5 + leg * 0.93, 0.87, z, 0.46, 0.02, 0.3);
      }
      // Reading lamps with opal shades and brass footings.
      part(bronze, s * 5, 0.845, z, 0.38, 0.045, 0.31);
      part(steel, s * 5, 1.01, z, 0.034, 0.33, 0.034);
      part(0x2a665b, s * 5, 1.215, z, 0.62, 0.14, 0.26);
      part(light, s * 5, 1.145, z, 0.55, 0.035, 0.22, "light");
      part(bronze, s * 5, 0.68, z, 3.52, 0.09, 1.1);
      part(oak, s * 5, 0.77, z, 3.6, 0.1, 1.32);
      part(light, s * 5, 2.8, z, 3, 0.11, 0.12, "light");
      block(X + s * 5, Z + z, 3, 0.12, 0.11, 2.745);
      for (const t of [-1, 1]) {
        part(steel, s * 5 + t, 5.18, z, 0.025, 4.72, 0.025);
        solid(0x334340, s * 5, z + t * 1.21, 3, 0.31, 0.45);
        for (let k = -1; k <= 1; k++)
          part(
            0x648481,
            s * 5 + 1.08 * k,
            0.405,
            z + t * 1.21,
            1.05,
            0.16,
            0.56,
          );
        part(0x37535a, s * 5, 0.7, z + t * 1.48, 3.25, 0.54, 0.1);
      }
    }
    part(steel, s * 7.72, 4, 11.02, 10.6, 0.16, 0.25);
  }
  part(steel, 0, 4, 12.3, 9, 0.26, 3.1);
  part(light, 0, 3.84, 13.65, 8.7, 0.05, 0.08, "light");
  part(bronze, 0, 4.69, 13.69, 8.8, 1.18, 0.23);
  part(0xffffff, 0, 4.69, 13.82, 8.7, 1.14, 0.01, "sign");
  // Set-back glazed stacks, rooftop screened mechanical plant.
  for (let i = 0; i < 3; i++) {
    const W = 24 - i * 4;
    part(0x5b838c, 0, 12.6 + i * 7.6, -i, W, 7.6, 19 - 2 * i, "wall");
    part(stone, 0, 16.4 + i * 7.6, -i, W + 1, 0.39, 20 - 2 * i);
    for (let n = -4; n <= 4; n++)
      part(bronze, (n * W) / 9, 12.6 + i * 7.6, 9.52 - 2 * i, 0.17, 7.6, 0.51);
  }
}
