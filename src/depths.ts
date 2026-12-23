// The flooded metro below the district and the mine below the jungle hills.
// Rooms are cut out of the ground. Walls and ceilings follow from them.
import type { Block, Ladder } from "./heights";
import type { Cache } from "./climbs";

export type Rect = { x0: number; x1: number; z0: number; z1: number };
export type Room = Rect & { lo: number; hi: number; mine?: boolean };
// Openings in the street and the jungle floor.
export type Pit = Rect & { mouth: "+x" | "-x" | "+z" | "-z" | "" };
export type Lamp = { x: number; y: number; z: number; zone: number };
export type Motor = { x: number; y: number; z: number; name: string };
export type Slide = Rect & { name: string };

export const platform = -8,
  rail = -9.2,
  seam = -10,
  flood = -8.72,
  dig = -0.35;
const line = -112,
  branch = 112;
export const lift = { x: 706, z: 130, w: 4, d: 4 };
export const cart = { x0: 712, x1: 866, z: 202 };
// Gas collects here until something lights it.
export const pockets = [
  { x: 832, y: seam, z: 258, r: 5 },
  { x: 762, y: seam, z: 246, r: 4 },
  { x: 824, y: seam, z: 238, r: 6 },
  { x: 730, y: seam, z: 202, r: 4 },
];
// Galleries that fall in behind whoever runs through them.
export const slides: Slide[] = [
  { name: "west", x0: 760, x1: 764, z0: 226, z1: 233 },
  { name: "east", x0: 846, x1: 850, z0: 226, z1: 233 },
];
export const inside = (r: Rect, x: number, z: number, grow = 0) =>
  x > r.x0 - grow && x < r.x1 + grow && z > r.z0 - grow && z < r.z1 + grow;

const stations = [
  { name: "Westgate", x: -224, z: line, turned: false },
  { name: "Mercy Cross", x: 0, z: line, turned: false },
  { name: "Harbour Row", x: 224, z: line, turned: false },
  { name: "Southfield", x: branch, z: 112, turned: true },
];
export const stops = stations;
export const pits: Pit[] = [
  ...stations.map(({ x, z, turned }) => {
    const [a, b] = [9, 18.6];
    return turned
      ? { x0: x + 3.2, x1: x + 5.8, z0: z + a, z1: z + b, mouth: "-z" as const }
      : {
          x0: x + a,
          x1: x + b,
          z0: z + 3.2,
          z1: z + 5.8,
          mouth: "-x" as const,
        };
  }),
  { x0: 786, x1: 790, z0: 172, z1: 188, mouth: "-z" },
  {
    x0: lift.x - 2,
    x1: lift.x + 2,
    z0: lift.z - 2,
    z1: lift.z + 2,
    mouth: "",
  },
];
export const overPit = (x: number, z: number) =>
  pits.some((p) => inside(p, x, z));

// What is left of a rectangle once a hole is cut from it.
function without(r: Rect, h: Rect): Rect[] {
  if (h.x0 >= r.x1 || h.x1 <= r.x0 || h.z0 >= r.z1 || h.z1 <= r.z0) return [r];
  const z0 = Math.max(r.z0, h.z0),
    z1 = Math.min(r.z1, h.z1);
  return [
    { x0: r.x0, x1: r.x1, z0: r.z0, z1: z0 },
    { x0: r.x0, x1: r.x1, z0: z1, z1: r.z1 },
    { x0: r.x0, x1: Math.max(r.x0, h.x0), z0, z1 },
    { x0: Math.min(r.x1, h.x1), x1: r.x1, z0, z1 },
  ].filter((a) => a.x1 - a.x0 > 0.01 && a.z1 - a.z0 > 0.01);
}
export function depths() {
  const blocks: Block[] = [],
    rooms: Room[] = [],
    ladders: Ladder[] = [],
    caches: Cache[] = [],
    lamps: Lamp[] = [],
    motors: Motor[] = [];
  const tile = 0x8d9086,
    stone = 0x5b5249,
    slab = 0x4d4f4c;
  const room = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    lo: number,
    hi: number,
    mine = false,
  ) => rooms.push({ x0, x1, z0, z1, lo, hi, mine });
  const put = (r: Rect, lo: number, h: number, look: number, more = {}) =>
    blocks.push({
      x: (r.x0 + r.x1) / 2,
      z: (r.z0 + r.z1) / 2,
      w: r.x1 - r.x0,
      d: r.z1 - r.z0,
      lo,
      h,
      look,
      ...more,
    });

  // The metro: one line below a street, a branch below another.
  room(-256, 256, line - 5, line + 2, rail, -4.4);
  room(branch - 5, branch + 2, line + 2, 186, rail, -4.4);
  for (const [zone, { x, z, turned }] of stations.entries()) {
    // Places are given along the line and across it.
    const turn = (a0: number, a1: number, c0: number, c1: number): Rect =>
      turned
        ? { x0: x + c0, x1: x + c1, z0: z + a0, z1: z + a1 }
        : { x0: x + a0, x1: x + a1, z0: z + c0, z1: z + c1 };
    const cut = (r: Rect, lo: number, hi: number) =>
      rooms.push({ ...r, lo, hi });
    const way = (s: "+" | "-") => (s + (turned ? "z" : "x")) as Block["ramp"];
    cut(turn(-26, 26, -5, 2), rail, -3);
    cut(turn(-26, 26, 2, 9), platform, -3);
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-31, -26] : [26, 31];
      cut(turn(a, b, 2, 5), rail, -4.4);
      put(turn(a, b, 2, 5), rail, platform, slab, {
        ramp: way(s < 0 ? "+" : "-"),
        deck: true,
      });
    }
    put(turn(9, 23, 3.2, 5.8), platform, 0, 0x6b6a64, {
      ramp: way("-"),
      deck: true,
    });
    // The room behind the platform holds the generator and supplies.
    cut(turn(-23, -13, 10, 17), platform, -5);
    cut(turn(-19, -17, 9, 10), platform, -5.6);
    const spot = (a: number, c: number, y = platform) =>
      turned ? { x: x + c, y, z: z + a } : { x: x + a, y, z: z + c };
    motors.push({ ...spot(-21.4, 15.6), name: stations[zone].name });
    caches.push(
      { ...spot(-15, 15.4), gun: [3, -1, 5, 7][zone] },
      { ...spot(-15, 11.6), gun: [-3, -3, -3, -3][zone] },
      { ...spot(-3, 8), gun: [-1, 4, -1, -2][zone] },
    );
    for (let a = -22; a <= 22; a += 11)
      lamps.push({ ...spot(a, a > 6 && a < 20 ? 7.8 : 5.5, -3.25), zone });
    lamps.push({ ...spot(-18, 13.4, -5.2), zone });
    for (const a of [-46, 46]) lamps.push({ ...spot(a, -1.5, -4.6), zone });
    // Pillars along the platform, clear of the stairs.
    for (const a of [-24, -10, 0, 25])
      put(turn(a - 0.35, a + 0.35, 2.7, 3.4), platform, -3, tile);
    // Dead trains, level with the platform, with their doors open.
    const cars = [[-25, -7], [-24, -6, -4, 14], [-2, 16], []][zone];
    for (let k = 0; k < cars.length; k += 2) {
      const [a, b] = [cars[k], cars[k + 1]],
        body = 0x7d6a42;
      put(turn(a, b, -1.1, 1.95), platform - 0.7, platform, 0x3c3d3c, {
        deck: true,
      });
      put(turn(a, b, -1.1, 1.95), -5.45, -5.2, body);
      put(turn(a, b, -1.1, -0.98), platform, -5.45, body);
      // Three doorways face the platform and one faces each neighbour.
      const long = b - a;
      let from = a;
      for (const u of [0.2, 0.5, 0.8]) {
        const at = a + long * u;
        put(turn(from, at - 0.8, 1.83, 1.95), platform, -5.45, body);
        from = at + 0.8;
      }
      put(turn(from, b, 1.83, 1.95), platform, -5.45, body);
      for (const e of [a, b - 0.12]) {
        put(turn(e, e + 0.12, -1.1, -0.25), platform, -5.45, body);
        put(turn(e, e + 0.12, 1.05, 1.95), platform, -5.45, body);
      }
      for (const u of [0.35, 0.65])
        put(
          turn(a + long * u - 1, a + long * u + 1, -0.95, -0.45),
          platform,
          platform + 0.48,
          0x3e4d5c,
        );
      caches.push({ ...spot(a + 1.6, 0.4), gun: k ? -1 : 6 });
    }
  }
  // Rubble closes the ends of both lines.
  for (const r of [
    { x0: -256, x1: -254, z0: line - 5, z1: line + 2 },
    { x0: 254, x1: 256, z0: line - 5, z1: line + 2 },
    { x0: branch - 5, x1: branch + 2, z0: 184, z1: 186 },
  ])
    put(r, rail, -4.4, stone);

  // The mine: an incline, a shaft with a lift, galleries in two loops.
  const mine = (x0: number, x1: number, z0: number, z1: number, hi = -6.6) =>
    room(x0, x1, z0, z1, seam, hi, true);
  mine(786, 790, 172, 200);
  put({ x0: 786, x1: 790, z0: 172, z1: 190 }, seam, 0, 0x62513a, {
    ramp: "-z",
    deck: true,
  });
  mine(704, 872, 200, 204);
  mine(701, 711, 125, 135);
  mine(704, 708, 135, 200);
  mine(778, 784, 193, 200);
  mine(800, 830, 214, 244, -3);
  mine(813, 817, 204, 214);
  mine(820, 824, 244, 256);
  mine(760, 764, 204, 256);
  mine(760, 850, 256, 260);
  mine(846, 850, 204, 256);
  motors.push({ x: 780, y: seam, z: 194.6, name: "Mine" });
  for (const [x, z, y] of [
    [788, 196, -6.8],
    [781, 197, -6.8],
    [706, 133, -6.8],
    [706, 160, -6.8],
    [706, 184, -6.8],
    [720, 202, -6.8],
    [745, 202, -6.8],
    [772, 202, -6.8],
    [815, 202, -6.8],
    [848, 203, -6.8],
    [808, 222, -3.3],
    [822, 236, -3.3],
    [808, 238, -3.3],
    [762, 230, -6.8],
    [790, 258, -6.8],
    [848, 230, -6.8],
  ])
    lamps.push({ x, y, z, zone: 4 });
  caches.push(
    { x: 783, y: seam, z: 198.8, gun: -3 },
    { x: 804, y: seam, z: 241, gun: 7 },
    { x: 826, y: seam, z: 217, gun: 5 },
    { x: 803, y: seam, z: 217, gun: -1 },
    { x: 702.4, y: seam, z: 126.6, gun: 3 },
    { x: 870, y: seam, z: 202, gun: 7 },
    { x: 799, y: seam, z: 258, gun: -2 },
    { x: 709.6, y: seam, z: 133.6, gun: -3 },
  );
  for (const [x, z, h] of [
    [806, 232, 1.4],
    [812, 219, 1.1],
    [827, 228, 1.6],
    [818, 241, 0.9],
  ])
    put(
      { x0: x - 1.4, x1: x + 1.4, z0: z - 1.1, z1: z + 1.1 },
      seam,
      seam + h,
      stone,
    );
  // A ladder runs up the side of the shaft.
  ladders.push({
    x: lift.x - 1.75,
    z: lift.z,
    lo: seam,
    hi: 0,
    nx: -1,
    nz: 0,
    foot: { x: lift.x - 1.1, y: seam, z: lift.z },
    head: { x: lift.x - 3.1, y: 0, z: lift.z },
  });

  // Floors and ceilings.
  for (const r of rooms) {
    const look = r.mine ? stone : slab;
    // Floors reach a little under the walls, so routes join at doorways.
    const t = 0.1;
    put(
      { x0: r.x0 - t, x1: r.x1 + t, z0: r.z0 - t, z1: r.z1 + t },
      r.lo - 2,
      r.lo,
      look,
      { deck: true },
    );
    let open: Rect[] = [r];
    for (const p of pits) open = open.flatMap((q) => without(q, p));
    for (const q of open) put(q, r.hi, dig, r.mine ? stone : 0x6f716b);
  }
  // Walls line every cell next to an open one.
  const cells = new Map<string, { lo: number; hi: number }>(),
    key = (x: number, z: number) => x + "," + z;
  for (const r of rooms)
    for (let x = r.x0; x < r.x1; x++)
      for (let z = r.z0; z < r.z1; z++) {
        const c = cells.get(key(x, z));
        cells.set(key(x, z), {
          lo: Math.min(r.lo, c?.lo ?? 0),
          hi: Math.max(r.hi, c?.hi ?? -99),
        });
      }
  const lining = new Map<string, { x: number; z: number; mine: boolean }>();
  for (const r of rooms)
    for (let x = r.x0 - 1; x <= r.x1; x++)
      for (let z = r.z0 - 1; z <= r.z1; z++)
        if (!cells.has(key(x, z)))
          lining.set(key(x, z), { x, z, mine: !!r.mine });
  const used = new Set<string>();
  for (const { x, z, mine } of lining.values()) {
    if (used.has(key(x, z))) continue;
    const free = (a: number, b: number) =>
      lining.has(key(a, b)) && !used.has(key(a, b));
    let w = 1,
      d = 1;
    // Grow along whichever direction goes further.
    while (free(x + w, z)) w++;
    while (free(x, z + d)) d++;
    if (w >= d) d = 1;
    else w = 1;
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++) used.add(key(x + i, z + j));
    put(
      { x0: x, x1: x + w, z0: z, z1: z + d },
      seam - 1.5,
      dig,
      mine ? stone : tile,
    );
  }
  // Low walls around the openings, with a post in the middle of each stair.
  for (const p of pits) {
    const t = 0.25,
      look = 0x6e7069;
    const [w, e, n, s] = [
      { x0: p.x0 - t, x1: p.x0, z0: p.z0 - t, z1: p.z1 + t },
      { x0: p.x1, x1: p.x1 + t, z0: p.z0 - t, z1: p.z1 + t },
      { x0: p.x0, x1: p.x1, z0: p.z0 - t, z1: p.z0 },
      { x0: p.x0, x1: p.x1, z0: p.z1, z1: p.z1 + t },
    ];
    if (!p.mouth) {
      // The shaft stays open to the west, where the ladder comes up, and to
      // the east for the lift.
      put(n, dig, 1.05, look);
      put(s, dig, 1.05, look);
      continue;
    }
    for (const [side, r] of [
      ["-x", w],
      ["+x", e],
      ["-z", n],
      ["+z", s],
    ] as const)
      if (side !== p.mouth) put(r, dig, 1.05, look);
    const x = p.mouth === "-x" ? p.x0 : (p.x0 + p.x1) / 2,
      z = p.mouth === "-z" ? p.z0 : (p.z0 + p.z1) / 2;
    put(
      { x0: x - 0.13, x1: x + 0.13, z0: z - 0.13, z1: z + 0.13 },
      dig,
      0.95,
      0xb08a2c,
    );
  }
  // Moving parts, placed by the rules.
  const stage: Block = {
    x: lift.x,
    z: lift.z,
    w: lift.w - 0.2,
    d: lift.d - 0.2,
    lo: -0.2,
    h: 0,
    look: -1,
  };
  const falls: Block[] = slides.map((s) => ({
    x: (s.x0 + s.x1) / 2,
    z: (s.z0 + s.z1) / 2,
    w: s.x1 - s.x0,
    d: 3,
    lo: -60,
    h: -59,
    look: -1,
  }));
  return { blocks, rooms, ladders, caches, lamps, motors, stage, falls };
}
// The room a point lies in, if any.
export const roomAt = (rooms: Room[], x: number, z: number, y: number) =>
  rooms.find((r) => inside(r, x, z) && y > r.lo - 1 && y < r.hi + 1);
