// The home districts of the four gangs and the western shore of Crosstown
// Heat. They replace the towers of some city blocks, only inside this mode.
// Gang and district share their number. North is towards negative z.
import { edge, hill as rise } from "./country";
import type { Spot } from "./crosstown";
import { isleBed, near } from "./isle";
import { close, rockBed } from "./rock";
import type { Lamp } from "./night";
import { gym } from "./skills";
import type { Block } from "./types";

export type Side = "n" | "s" | "e" | "w";
export type Prop = Block & {
  h: number;
  look: string;
  paint?: number;
  // Where the front door is.
  face?: Side;
};
export const districts = [
  { name: "Rust Street", x0: -400, x1: -200, z0: -300, z1: -100 },
  { name: "Palmera Beach", x0: -800, x1: -500, z0: 0, z1: 300 },
  { name: "Nine Docks", x0: -760, x1: -500, z0: -400, z1: -100 },
  { name: "Belmira Heights", x0: 0, x1: 300, z0: -600, z1: -400 },
] as const;
export const districtAt = (x: number, z: number) =>
  districts.findIndex((d) => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1);

// --- the shore ---
// West of the coast road the city ends. Quays drop into the sea, the beach
// slopes into it.
export const coast = -600,
  sea = -1.5,
  quay = -640,
  dock = -700,
  sand = -622;
const deep = -6;
export function bed(x: number, z: number) {
  if (x >= sand) return x > edge ? rise(x, z) : 0;
  if (near(x, z)) return Math.max(deep, isleBed(x, z));
  if (close(x, z)) return Math.max(deep, rockBed(x, z));
  if (z >= 0 && z <= 300) return Math.max(deep, (x - sand) * 0.032);
  return x >= (z > -400 && z < -100 ? dock : quay) ? 0 : deep;
}
export const wet = (x: number, z: number) => bed(x, z) < sea - 0.5;
// The same as a condition of a shader, on `at`: no flat ground here.
export const pit = `at.x<${sand}.&&(at.y>=0.&&at.y<=300.||at.x<(at.y>-400.&&at.y<-100.?${dock}.:${quay}.))`;
// Cells without any city, and cells that keep their roads and nothing else.
export const cleared = (x: number) => x < coast;
export const bare = (x: number, z: number) =>
  x > coast && districtAt(x, z) >= 0;
// Turns the traffic round at the shore.
export const shoreline: Block = { x: coast - 50, z: 0, w: 64, d: 8000 };

// --- building blocks ---
export const props: Prop[] = [];
export const lamps: Lamp[] = [];
export type Mural = Spot & {
  y: number;
  w: number;
  h: number;
  face: Side;
  gang: number;
  // A name sign instead of a painting.
  text?: string;
  tone?: string;
};
export const murals: Mural[] = [];
// Things without a body: rugs, towels, laundry, plants.
export type Trim = Spot & {
  look: string;
  y?: number;
  w?: number;
  d?: number;
  h?: number;
  paint?: number;
  yaw?: number;
};
export const trims: Trim[] = [];
// Where members stand together, and how many.
export type Corner = Spot & { gang: number; n: number };
export const corners: Corner[] = [];
// Gang cars wait at the kerb.
export type Bay = Spot & { gang: number; yaw: number };
export const bays: Bay[] = [];

const put = (
  look: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  o: { base?: number; paint?: number; face?: Side } = {},
) => {
  const p: Prop = { look, x, z, w, d, h, base: 0, ...o };
  props.push(p);
  return p;
};
const trim = (look: string, x: number, z: number, o: Partial<Trim> = {}) =>
  trims.push({ look, x, z, ...o });
// A painting or sign on one wall of a building, `off` metres from its middle.
function mural(
  p: Prop,
  face: Side,
  off: number,
  w: number,
  h: number,
  gang: number,
  o: { y?: number; text?: string; tone?: string } = {},
) {
  const out = 0.09,
    flat = face === "n" || face === "s",
    s = face === "s" || face === "e" ? 1 : -1;
  murals.push({
    x: p.x + (flat ? off : s * (p.w / 2 + out)),
    z: p.z + (flat ? s * (p.d / 2 + out) : off),
    y: (p.base ?? 0) + (o.y ?? 0.5 + h / 2),
    w,
    h,
    face,
    gang,
    ...o,
  } as Mural);
}
const steps = (
  x: number,
  z: number,
  w: number,
  from: number,
  to: number,
  // Direction in which the stairs climb.
  face: Side,
  paint: number,
) => {
  const n = Math.round((to - from) / 0.4),
    flat = face === "n" || face === "s",
    s = face === "s" || face === "e" ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const at = s * (i - n + 0.5) * 0.45,
      h = ((i + 1) * (to - from)) / n;
    put(
      "step",
      flat ? x : x + at,
      flat ? z + at : z,
      flat ? w : 0.45,
      flat ? 0.45 : w,
      h,
      { base: from, paint },
    );
  }
};
function lampRow(cx: number, cz: number) {
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      for (const [x, z] of [
        [cx + s * 37.5, cz + t * 5],
        [cx + t * 5, cz + s * 37.5],
      ]) {
        lamps.push({ x, y: 4.6, z });
        put("lamp", x, z, 0.3, 0.3, 4.9);
      }
}
const brick = [0x8d4a38, 0x9c6a4c, 0x7a5b4d, 0xa3806a, 0x6d4740];

// --- 0 · Rust Street: tired brick flats, bungalows and a basketball court ---
function hood() {
  for (const cx of [-350, -250]) for (const cz of [-250, -150]) lampRow(cx, cz);
  // Bungalows back to back.
  const plank = [0xb9ad8d, 0x7f9a94, 0xc08f6a, 0x9a8f9c, 0xa9b48d, 0xc7b9a0];
  let k = 0;
  for (const row of [-1, 1])
    for (const col of [-1, 0, 1]) {
      const x = -350 + col * 23,
        z = -250 + row * 17;
      put("house", x, z, 13.5, 11.5, 3.7, {
        paint: plank[k++],
        face: row < 0 ? "n" : "s",
      });
      // Low fences between the yards. A jump clears them.
      if (col < 1)
        put("picket", x + 11.5, z + row * 8, 0.16, 15, 1.05, {
          paint: 0x9a917d,
        });
      trim("bin", x - 8.4, z + row * 4);
      if (col) trim("shrub", x + 5, z + row * 9.5, { paint: 0x7c7a3c });
    }
  put("husk", -363, -250, 4.6, 1.9, 1.25, { paint: 0x5e4a40 });
  put("shack", -339, -250, 4, 3, 2.4, { paint: 0x6b6a5e });
  // Flats around a yard.
  const west = put("flats", -270, -262, 24, 17, 16, {
      paint: brick[0],
      face: "n",
    }),
    east = put("flats", -232, -262, 24, 17, 12.8, {
      paint: brick[1],
      face: "n",
    }),
    long = put("flats", -250, -227, 54, 15, 12.8, {
      paint: brick[2],
      face: "s",
    });
  mural(west, "s", -4, 11, 5.4, 0);
  mural(east, "s", 3, 9, 4.4, 0);
  mural(long, "w", 0, 9, 4.6, 0);
  mural(long, "n", 16, 9, 4.4, 0);
  for (const x of [-279, -243]) trim("laundry", x, -243, { w: 9 });
  put("skip", -222, -243, 2, 4.2, 1.5, { paint: 0x3f5a48 });
  put("skip", -277.5, -249.5, 4.2, 2, 1.5, { paint: 0x4d5560 });
  trim("sofa", -252, -249.5, { paint: 0x6e4c56 });
  trim("drum", -256, -243.6);
  trim("tyres", -234, -247);
  // Shops with a car park in front, flats and an empty lot behind.
  const shops: [string, number, string][] = [
    ["CORNER LIQUOR", 0xa8523f, "#f7d488"],
    ["LUCKY LAUNDRY", 0x6f8f98, "#cfeef2"],
    ["PAWN & LOAN", 0x9d8a52, "#ffe28a"],
    ["RUST ST. TYRES", 0x70675c, "#f1b07a"],
  ];
  shops.forEach(([text, paint, tone], i) => {
    const s = put("shop", -376 + i * 17.3, -174, 17.1, 13, 5, {
      paint,
      face: "s",
    });
    mural(s, "s", 0, 9.6, 1.25, 0, { y: 4, text, tone });
    if (i === 3) mural(s, "e", 0, 9, 3.8, 0);
  });
  for (const [x, z, paint] of [
    [-374, -161, 0x5a6470],
    [-355, -160.6, 0x6a3a30],
  ])
    put("husk", x, z, 1.9, 4.6, 1.25, { paint });
  const corner = put("flats", -368, -131, 26, 20, 12.8, {
    paint: brick[3],
    face: "s",
  });
  mural(corner, "e", 0, 12, 5.6, 0);
  for (const [x, z] of [
    [-334, -138],
    [-329, -131],
    [-340, -129],
    [-324, -140],
  ])
    trim("rubble", x, z);
  put("skip", -322, -125, 4.2, 2, 1.5, { paint: 0x5c4a3a });
  trim("weeds", -335, -124);
  trim("weeds", -326, -147);
  // The court between two taller houses.
  const a = put("flats", -272, -174, 24, 18, 19.2, {
      paint: brick[4],
      face: "n",
    }),
    b = put("flats", -230, -174, 22, 18, 12.8, { paint: brick[0], face: "n" });
  mural(a, "s", 0, 14, 7, 0);
  mural(b, "s", -1, 11, 5, 0);
  trim("court", -250, -141, { w: 32, d: 18 });
  for (const s of [-1, 1]) {
    put("hoop", -250 + s * 15.2, -141, 0.3, 0.3, 3.6, {
      face: s < 0 ? "e" : "w",
    });
    put("fence", -250 + s * 17.5, -141, 0.12, 21, 3.4);
  }
  put("fence", -250, -130.5, 35, 0.12, 3.4);
  trim("drum", -271, -153);
  trim("sofa", -276, -152.6, { paint: 0x4b5a4a });
  trim("bin", -231, -160);
  corners.push(
    { gang: 0, x: -250, z: -141, n: 4 },
    { gang: 0, x: -254, z: -246, n: 4 },
    { gang: 0, x: -346, z: -161.5, n: 3 },
    { gang: 0, x: -350, z: -213, n: 3 },
    { gang: 0, x: -289, z: -150, n: 2 },
  );
  bays.push(
    { gang: 0, x: -294.6, z: -160, yaw: 0 },
    { gang: 0, x: -205.4, z: -240, yaw: 0 },
    { gang: 0, x: -340, z: -205.4, yaw: Math.PI / 2 },
  );
}

// --- 1 · Palmera Beach: pastel hotels, sand and a pier with a big wheel ---
export const wheel = { x: -784, z: 150, r: 15, y: 17.5 };
function beach() {
  const pastel = [0xf2b8a6, 0xa9dccb, 0xf5dd9c, 0xbfd4f0, 0xf0b6cf, 0xe9e2d2],
    names: [string, string][] = [
      ["CORALINE", "#ff7fa6"],
      ["THE FLAMENCO", "#6ff0e0"],
      ["SOLARIS", "#ffd35c"],
      ["OCEANA", "#79c8ff"],
      ["MIRADOR", "#ff9a5c"],
      ["CASA BRISA", "#c79bff"],
    ];
  let k = 0;
  for (const cz of [50, 150, 250]) {
    lampRow(-550, cz);
    for (const s of [-1, 1]) {
      const storeys = 3 + ((k * 2 + (k >> 1)) % 3),
        p = put("hotel", -569, cz + s * 17.5, 25, 24, 3.4 * storeys + 1, {
          paint: pastel[k],
          face: "w",
        });
      const [text, tone] = names[k++];
      mural(p, "w", 0, 11, 1.5, 1, { y: p.h - 1.5, text, tone });
      for (const t of [-1, 1])
        trim("parasol", -585.5, cz + s * 17.5 + t * 6, {
          paint: pastel[(k + t + 6) % 6],
          h: 2.4,
        });
    }
    // Pool yard behind the hotels.
    put("pool", -533, cz - 12, 17, 9, 0.4, { paint: 0xe8dcc3 });
    for (let i = 0; i < 4; i++)
      trim("lounger", -539 + i * 4, cz - 3.6, { paint: pastel[i], yaw: 0 });
    put("bar", -531, cz + 17, 10, 6, 3.2, { paint: 0x9a6b3f, face: "n" });
    for (const [x, z] of [
      [-546, cz - 22],
      [-520, cz - 25],
      [-545, cz + 8],
      [-519, cz + 6],
    ])
      trim("palm", x, z, { h: 6 + ((x * z) % 3) });
  }
  // The promenade.
  for (let i = 0; i < 15; i++) {
    const z = 10 + i * 20;
    if (Math.abs(z - 150) > 12) trim("palm", -611, z, { h: 7 + (i % 3) });
    if (i % 2) {
      lamps.push({ x: -616, y: 4.6, z });
      put("lamp", -616, z, 0.3, 0.3, 4.9);
    } else put("bench", -615.4, z + 6, 0.7, 2.4, 0.48);
  }
  for (const z of [70, 230]) {
    const y = bed(-640, z);
    put("tower", -640, z, 3, 3, 4.4, { base: y, paint: pastel[z % 5] });
  }
  put("bar", -628, 108, 7, 12, 3.4, { base: -0.2, paint: 0xb07a45, face: "w" });
  trim("net", -634, 192, { w: 9, y: bed(-634, 192) });
  for (let i = 0; i < 30; i++) {
    const x = -629 - ((i * 37) % 31),
      z = 8 + ((i * 53) % 285);
    if (
      Math.abs(z - 150) < 14 ||
      Math.abs(z - 108) < 9 ||
      Math.abs(z - 192) < 7 ||
      Math.hypot(x - gym.x, z - gym.z) < 9
    )
      continue;
    trim(i % 3 ? "parasol" : "towel", x, z, {
      paint: pastel[i % 6],
      y: bed(x, z),
      h: 2.2,
    });
    if (i % 3)
      trim("lounger", x + 1, z + 1.4, {
        paint: pastel[(i + 2) % 6],
        y: bed(x, z),
        yaw: 1.57,
      });
  }
  // An open-air gym in the sand: a bar, a frame and a bench with weights.
  const sandy = bed(gym.x, gym.z);
  put("chinup", gym.x - 3.4, gym.z, 0.24, 3.4, 2.5, { base: sandy });
  put("lift", gym.x + 2.4, gym.z - 3.2, 1.5, 2, 1.15, { base: sandy });
  put("lift", gym.x + 2.4, gym.z + 3.2, 1.5, 2, 1.15, { base: sandy });
  // Breakwaters close the bay on both sides.
  for (const z of [-5, 305]) put("rocks", -668, z, 60, 9, 7, { base: deep });
  // The pier. Its planks lie level with the street.
  put("pier", -697, 150, 150, 13, 0.55, { base: -0.55 });
  put("pier", -784, 150, 26, 40, 0.55, { base: -0.55 });
  for (const s of [-1, 1]) {
    put("rail", -699, 150 + s * 6.3, 144, 0.16, 1.1);
    // Open in the middle, where the boats lie.
    for (const k of [-1, 1])
      put("rail", -784 + k * 9.75, 150 + s * 19.8, 6.5, 0.16, 1.1);
    put("rail", -771.2, 150 + s * 13.2, 0.16, 13.2, 1.1);
    put("strut", wheel.x, wheel.z + s * 4.4, 9, 1, 3);
    for (let i = 0; i < 6; i++) {
      const x = -634 - i * 24;
      lamps.push({ x, y: 4.2, z: 150 + s * 5.4 });
      put("lamp", x, 150 + s * 5.4, 0.24, 0.24, 4.5);
    }
  }
  put("rail", -796.8, 150, 0.16, 39.6, 1.1);
  const stands: [number, number, string, string][] = [
    [-662, 145.6, "ICE POPS", "#ff8fb3"],
    [-694, 154.4, "HOOK A DUCK", "#ffe06b"],
    [-722, 145.6, "FRIED DOUGH", "#7be0ff"],
    [-744, 154.4, "LUCKY RINGS", "#b7ff8a"],
  ];
  for (const [x, z, text, tone] of stands) {
    const north = z > 150,
      p = put("stand", x, z, 7, 3, 3, {
        paint: pastel[Math.abs(x) % 6],
        face: north ? "n" : "s",
      });
    mural(p, north ? "n" : "s", 0, 5.6, 0.8, 1, { y: 2.6, text, tone });
  }
  corners.push(
    { gang: 1, x: -613, z: 100, n: 3 },
    { gang: 1, x: -640, z: 200, n: 4 },
    { gang: 1, x: -706, z: 149, n: 3 },
    { gang: 1, x: -530, z: 60, n: 3 },
    { gang: 1, x: -612, z: 262, n: 3 },
  );
  bays.push(
    { gang: 1, x: -594.6, z: 60, yaw: 0 },
    { gang: 1, x: -594.6, z: 178, yaw: 0 },
    { gang: 1, x: -560, z: 105.4, yaw: Math.PI / 2 },
  );
}

// --- 2 · Nine Docks: warehouses, containers, cranes and a freighter ---
export const ship = { x: -722, z: -250, w: 21, d: 128, deck: 2.4 };
function docks() {
  const rust = [0x8a4a33, 0x3f6278, 0xb07a2a, 0x4e6b4a, 0x7a3a3f, 0x8b8f8c];
  for (const [i, cz] of [-350, -250, -150].entries()) {
    lampRow(-550, cz);
    const s = put("shed", -553, cz - 14, 52, 28, 10, {
      paint: [0x7d8c93, 0x9b7a5c, 0x66806f][i],
      face: "s",
    });
    mural(s, "e", 0, 14, 6, 2);
    mural(s, "w", 0, 14, 6, 2);
    mural(s, "s", 0, 15, 1.7, 2, {
      y: 8.6,
      text: ["COLD STORE 7", "NINE & SONS FREIGHT", "HARBOUR CUSTOMS"][i],
      tone: "#f3e4c0",
    });
    // Loose cargo in the yard.
    for (const [x, z, n] of [
      [-576, 22, 1],
      [-568, 22, 2],
      [-532, 27, 1],
      [-524, 14, 1],
    ])
      for (let h = 0; h < n; h++)
        put("box", x, cz + z, 2.5, 6.1, 2.6, {
          base: h * 2.6,
          paint: rust[(i * 2 + h + Math.abs(x)) % 6],
        });
    trim("pallets", -553, cz + 9);
    put("barrels", -546, cz + 24, 3, 3, 1);
  }
  // Container rows on the quay, with lanes between them.
  let k = 0;
  for (const row of [-622, -634, -662])
    for (const z of [
      -384, -366, -330, -312, -276, -224, -188, -170, -134, -116,
    ]) {
      const tall = 1 + ((k * 7 + (k >> 2)) % 3);
      for (let h = 0; h < tall; h++)
        put("box", row, z, 2.5, 12.2, 2.6, {
          base: h * 2.6,
          paint: rust[(k * 5 + h * 2) % 6],
        });
      if (k++ % 4 === 1)
        mural(props.at(-tall)!, "e", 0, 7, 2.2, 2, { y: 1.35 });
    }
  for (let i = 0; i < 8; i++) {
    const z = -384 + i * 38;
    lamps.push({ x: -648, y: 8, z });
    put("mast", -648, z, 0.4, 0.4, 8.4);
  }
  // Cranes stride over the lane along the edge.
  for (const z of [-318, -182]) {
    for (const x of [-697, -677])
      for (const s of [-1, 1])
        put("leg", x, z + s * 8, 1.3, 1.3, 24, { paint: 0xd9a01f });
    put("crane", -702, z, 62, 3.2, 3.4, { base: 24, paint: 0xd9a01f });
  }
  for (let i = 0; i < 12; i++)
    put("bollard", -699, -390 + i * 25, 0.6, 0.6, 0.7);
  const { x, z, w, d, deck } = ship;
  put("hull", x, z, w, d, deck + 7, { base: -7 });
  for (const s of [-1, 1])
    put(
      "bulwark",
      x + s * (w / 2 - 0.15),
      z + (s > 0 ? 34 : 0),
      0.3,
      s > 0 ? d - 72 : d - 6,
      1.1,
      { base: deck },
    );
  put("bulwark", x + w / 2 - 0.15, z - 34, 0.3, d - 72, 1.1, { base: deck });
  put("bridge", x, z + 50, 17, 14, 12, { base: deck });
  put("funnel", x, z + 59, 5, 3.4, 9, { base: deck });
  for (const dz of [-44, -29, -14, 22])
    for (const [i, dx] of [-6.6, -3.9, 3.9, 6.6].entries())
      for (let h = 0; h < 1 + ((i + Math.abs(dz)) % 3); h++)
        put("box", x + dx, z + dz, 2.5, 12.2, 2.6, {
          base: deck + h * 2.6,
          paint: rust[(i + h * 2 + Math.abs(dz)) % 6],
        });
  // The gangway.
  for (let i = 0; i < 8; i++)
    put("plank", -699.6 - i * 1.55, z, 1.6, 2.6, 0.3 * (i + 1) + 0.6, {
      base: -0.6,
    });
  corners.push(
    { gang: 2, x: -553, z: -243, n: 4 },
    { gang: 2, x: -650, z: -250, n: 4 },
    { gang: 2, x: -553, z: -143, n: 3 },
    { gang: 2, x: -690, z: -250, n: 2 },
    { gang: 2, x: -553, z: -341, n: 3 },
  );
  bays.push(
    { gang: 2, x: -594.6, z: -262, yaw: 0 },
    { gang: 2, x: -560, z: -194.6, yaw: Math.PI / 2 },
    { gang: 2, x: -646, z: -205, yaw: 0 },
  );
}

// --- 3 · Belmira Heights: white villas on stone terraces ---
function hill() {
  const stone = 0xb9ab93,
    white = [0xf4f1ea, 0xefe6d8, 0xe6ebee];
  let k = 0;
  for (const cz of [-450, -550])
    for (const cx of [50, 150, 250]) {
      lampRow(cx, cz);
      const back = cz < -500,
        low = back ? 2.4 : 1.2,
        high = low + (back ? 2.4 : 1.6),
        big = back && cx === 150;
      // The terrace leaves the pavement free. A second one lies behind it.
      put("terrace", cx, cz, 66, 62, low, { paint: stone });
      put("terrace", cx, cz - 17, 66, 28, high - low, {
        base: low,
        paint: stone,
      });
      steps(cx, cz + 31, 7, 0, low, "n", stone);
      steps(cx, cz - 3, 5, low, high, "n", stone);
      const w = big ? 44 : 27,
        x = cx + (big ? 0 : k % 2 ? 9 : -9),
        z = cz - 20;
      put("villa", x, z, w, 13, 4, {
        base: high,
        paint: white[k % 3],
        face: "s",
      });
      put("villa", x + (k % 2 ? 4 : -4), z - 0.6, w * 0.58, 10.5, 3.7, {
        base: high + 4,
        paint: white[(k + 1) % 3],
        face: "s",
      });
      if (!big)
        put("villa", cx - (x - cx) * 2.3, z, 12, 10, 3.4, {
          base: high,
          paint: white[(k + 2) % 3],
          face: "s",
        });
      // A pool with a raised rim, loungers and clipped trees.
      const s = k % 2 ? -1 : 1;
      put("pool", cx + s * 17, cz + 13, 20, 9, 0.4, {
        base: low,
        paint: 0xe9e2d3,
      });
      for (let i = 0; i < 4; i++)
        trim("lounger", cx + s * 17 - 6 + i * 4, cz + 20.5, {
          paint: 0xf5f0e6,
          y: low,
        });
      trim("parasol", cx + s * 5, cz + 11, { paint: 0xf5f0e6, y: low, h: 2.6 });
      if (cx === 50 && !back)
        trim("tennis", cx - s * 18, cz + 13, { w: 24, d: 16, y: low });
      else trim("lawn", cx - s * 18, cz + 13, { w: 26, d: 22, y: low });
      for (let i = 0; i < 5; i++) {
        trim("cypress", cx - 31, cz + 26 - i * 6, { y: low, h: 5 + (i % 2) });
        trim("cypress", cx + 31, cz + 26 - i * 6, { y: low, h: 5.4 - (i % 2) });
      }
      // Hedges on the wall leave the stairs open.
      for (const t of [-1, 1]) {
        put("hedge", cx + t * 18.6, cz + 30.4, 28.4, 1, 1.1, { base: low });
        trim("palm", cx + t * 6, cz + 27, { y: low, h: 6.4 });
        lamps.push({ x: cx + t * 4.6, y: low + 1.5, z: cz + 30, power: 0.5 });
        put("pillar", cx + t * 4.4, cz + 30.4, 0.8, 0.8, 1.5, {
          base: low,
          paint: stone,
        });
      }
      if (big)
        mural(
          props.find((p) => p.look === "villa" && p.x === x && p.w === w)!,
          "s",
          0,
          9,
          1.1,
          3,
          {
            y: 3.4,
            text: "THE GILDED CLUB",
            tone: "#e9d6ff",
          },
        );
      k++;
    }
  corners.push(
    { gang: 3, x: 150, z: -537, n: 4 },
    { gang: 3, x: 150, z: -508.5, n: 3 },
    { gang: 3, x: 50, z: -410.5, n: 3 },
    { gang: 3, x: 233, z: -438, n: 3 },
    { gang: 3, x: 211, z: -492, n: 2 },
  );
  bays.push(
    { gang: 3, x: 140, z: -505.4, yaw: Math.PI / 2 },
    { gang: 3, x: 60, z: -405.4, yaw: Math.PI / 2 },
    { gang: 3, x: 205.4, z: -470, yaw: 0 },
  );
}
hood();
beach();
docks();
hill();
// Where to talk to a gang, one ring in every district.
export const contacts: Spot[] = [
  { x: -258, z: -151 },
  { x: -616, z: 118 },
  { x: -553, z: -235 },
  { x: 146, z: -509.5 },
];
