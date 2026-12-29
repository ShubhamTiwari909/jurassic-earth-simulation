import { pain, type Level } from "./prefs";
import { crawler, harm, meets, zoneAt, type Blow } from "./blow";
import {
  layers,
  sight,
  solids,
  stepUp,
  type Block,
  type Ladder,
  type Link,
  type Zip,
} from "./heights";
import {
  bed,
  boatBays,
  crossing,
  deck,
  east,
  flow,
  onBridge,
  panels,
  quay,
  river,
  shore,
  roadway,
  span,
  tide,
} from "./shore";
import { grass, wilds } from "./wilds";
import { below, solidBlocks } from "./below";
import { dice, rules, seedOf, valid as dated } from "./daily";
import { hound } from "./hound";
import { growth } from "./perks";
import { crater, live, type Kind } from "./live";
import { rift } from "./rift";
import { loudness, senses, throwables } from "./senses";
import {
  garage as spot,
  compound,
  door,
  inYard,
  yard,
  refuge,
  tuned,
} from "./haven";
import { depths, dig, flood, overPit, pits } from "./depths";
import { climbs, isOpen, kerb, towerHeight, towers } from "./climbs";
import { forecast } from "./weather";
import { drive, motion, bounds, models } from "./driving";
// Seconds the span takes to come down.
export const winding = 40;
// Seconds a cloud of spores lasts.
export const sporeLife = 5;
// The quarantine district uses a one-metre flow field shared by every pursuer.
export const edge = 336;
const width = edge + east + 1,
  cells = width * (edge * 2 + 1);
type Point = { x: number; z: number };
export type Ruin = Block;
// `mag` rounds load in `load` seconds, or `load` a shell for the Scattergun.
// `spread` is the scatter of hip fire in radians and `kick` the climb.
export const weapons = [
  {
    name: "Pistol",
    damage: 42,
    interval: 0.26,
    pellets: 1,
    color: 0xcdd4c9,
    mag: 12,
    load: 1.25,
    spread: 0.012,
    kick: 0.018,
  },
  {
    name: "Carbine",
    damage: 32,
    interval: 0.105,
    pellets: 1,
    color: 0x72d5d1,
    mag: 30,
    load: 1.9,
    spread: 0.022,
    kick: 0.009,
  },
  {
    name: "Scattergun",
    damage: 25,
    interval: 0.75,
    pellets: 8,
    color: 0xffab52,
    mag: 6,
    load: 0.45,
    spread: 0.14,
    kick: 0.05,
  },
  {
    name: "Marksman",
    damage: 190,
    interval: 0.86,
    pellets: 1,
    color: 0xa4c771,
    mag: 5,
    load: 2.3,
    spread: 0.05,
    kick: 0.055,
  },
  {
    name: "SMG",
    damage: 22,
    interval: 0.065,
    pellets: 1,
    color: 0xbc93ff,
    mag: 40,
    load: 1.6,
    spread: 0.034,
    kick: 0.007,
  },
  {
    name: "Heavy repeater",
    damage: 65,
    interval: 0.16,
    pellets: 1,
    color: 0xff6659,
    mag: 100,
    load: 3.6,
    spread: 0.036,
    kick: 0.013,
  },
  {
    name: "Grenade",
    damage: 320,
    interval: 0.85,
    pellets: 0,
    color: 0xb3ca58,
    mag: 0,
    load: 0,
    spread: 0,
    kick: 0,
  },
  {
    name: "Rocket launcher",
    damage: 480,
    interval: 1.2,
    pellets: 0,
    color: 0xff822f,
    mag: 0,
    load: 0,
    spread: 0,
    kick: 0.05,
  },
  {
    // A cone of fire. `mag` counts bursts of fuel.
    name: "Flamethrower",
    damage: 9,
    interval: 0.07,
    pellets: 0,
    color: 0xff7a2c,
    mag: 110,
    load: 3.4,
    spread: 0,
    kick: 0.001,
  },
  {
    name: "Crossbow",
    damage: 210,
    interval: 0.4,
    pellets: 1,
    color: 0xd9c08a,
    mag: 1,
    load: 1.35,
    spread: 0.004,
    kick: 0.006,
  },
];
// Quiet weapons for close quarters. Crates number them after the guns.
export const blades = [
  {
    name: "Nailed bat",
    damage: 85,
    time: 0.6,
    reach: 2,
    arc: 0.95,
    targets: 2,
  },
  {
    name: "Machete",
    damage: 110,
    time: 0.46,
    reach: 1.9,
    arc: 0.8,
    targets: 2,
  },
  {
    name: "Fire axe",
    damage: 240,
    time: 0.95,
    reach: 2.15,
    arc: 1.05,
    targets: 3,
  },
];
export const itemName = (gun: number) =>
  (weapons[gun] ?? blades[gun - weapons.length]).name;
// Where a shot met a wall, floor or road.
export type Impact = {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  block?: Block;
};
export const grenade = 6,
  rocket = 7,
  shotgun = 2,
  flamer = 8,
  crossbow = 9;
// Thrown and fired from a stock that runs out, unlike everything else.
export const stocked = (gun: number) => gun === grenade || gun === rocket;
// What can be built, with its price. A wall has a key of its own.
export const builds = [
  { name: "Trap", cost: 3 },
  { name: "Nails", cost: 2 },
  { name: "Turret", cost: 9 },
] as const;
// Parts for a car, bought at the safe house one after another.
export const fittings = [
  { name: "a ram", cost: 6 },
  { name: "spikes", cost: 6 },
  { name: "a roof gun", cost: 12 },
] as const;
export type Strain = {
  name: string;
  speed: number;
  hp: number;
  height: number;
  coat: number;
  // Half the width a bullet can hit, damage of a bite, and to builds a second.
  wide?: number;
  bite?: number;
  smash?: number;
  // Armour over one part of the body. It takes this much damage, then breaks.
  guard?: { zone: "head" | "body"; hp: number };
};
export const strains: Strain[] = [
  { name: "Drifter", speed: 0.86, hp: 80, height: 1.82, coat: 0x495e66 },
  { name: "Warden", speed: 0.52, hp: 180, height: 2.25, coat: 0x85362a },
  { name: "Hazmat", speed: 1.13, hp: 64, height: 1.72, coat: 0xd5a63a },
  { name: "Siren", speed: 0.92, height: 1.94, hp: 100, coat: 0xd64fa1 },
  { name: "Pouncer", speed: 1.35, height: 1.61, hp: 72, coat: 0x38d8ce },
  { name: "Blister", speed: 0.76, height: 2.01, hp: 124, coat: 0xb6dd35 },
  {
    name: "Brute",
    speed: 0.8,
    height: 2.35,
    hp: 460,
    coat: 0x6b5a4a,
    wide: 0.6,
    bite: 30,
    smash: 45,
  },
  {
    name: "Riot officer",
    speed: 0.7,
    height: 1.92,
    hp: 110,
    coat: 0x1f2c44,
    guard: { zone: "body", hp: 240 },
  },
  {
    name: "Miner",
    speed: 0.95,
    height: 1.76,
    hp: 95,
    coat: 0xc46a1c,
    guard: { zone: "head", hp: 180 },
  },
];
const index = (x: number, z: number) =>
  Math.round(x) + edge + (Math.round(z) + edge) * width;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function district() {
  const ruins: Ruin[] = [];
  for (let i = -6; i < 6; i++)
    for (let j = -6; j < 6; j++) {
      const x = i * 56 + 28,
        z = j * 56 + 28;
      if ((i + j + 12) % 5 === 1) continue; // plazas
      if (i % 3 === 0 && j % 3 === 0) {
        for (const sign of [-1, 1]) {
          ruins.push(
            { x: x + sign * 18, z, w: 1, d: 37, h: 6 },
            { x: x + sign * 7, z, w: 2.5, d: 14, h: 2.7 },
          );
          for (const face of [-1, 1])
            ruins.push({
              x: x + sign * 10,
              z: z + face * 18,
              w: 16,
              d: 1,
              h: 6,
            });
        }
        continue;
      }
      // Buildings with rooms are made of many smaller blocks.
      if (isOpen(i, j)) continue;
      ruins.push({ x, z, w: 38, d: 38, h: towerHeight(i, j) });
    }
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const x = i * 56,
        z = j * 56;
      ruins.push(
        { x: x + 5, z: z - 14, w: 2, d: 5, h: 1.5 },
        { x: x - 16, z: z - 4, w: 6, d: 1, h: 1.2 },
      );
    }
  return ruins;
}
// `legs` counts damage to the legs. Enough of it leaves a crawler.
export type Infected = Point & {
  kind: number;
  hp: number;
  legs?: number;
  crawl?: boolean;
  // Drowned, and still in the river.
  wet?: boolean;
  // Overgrown with fungus. Bursts into a cloud of spores.
  spore?: boolean;
  // Has not noticed the player yet.
  calm?: boolean;
  // Damage the armour has taken.
  dent?: number;
  // Height of the feet, and the speed of a fall.
  y?: number;
  vy?: number;
  // The ladder being climbed, or the way out of a wall being scaled.
  rung?: number;
  up?: number;
  grip?: { nx: number; nz: number; top: number };
};
// Dead Streets uses the defaults. Other arenas replace the map and the pack.
export type Arena = {
  walls: Ruin[];
  strains: Strain[];
  size: (wave: number) => number;
  // Special kinds start at 3. This many of them appear.
  specials: number;
  // Three rotating bosses, then the seventh-night one.
  bosses: string[];
  vehicles: boolean;
  scrap: boolean;
};
export const waveSize = (wave: number) => Math.min(600, 240 + (wave - 1) * 60);
export function daylight(seconds: number) {
  const day = 1 + Math.floor(seconds / 120),
    phase = seconds % 120;
  return {
    day,
    night: phase >= 72,
    blood: phase >= 72 && day % 7 === 0,
    light: Math.min(1, phase / 8, Math.max(0, (76 - phase) / 12)),
    phase,
  };
}
// World-clock seconds that place the sun for a phase of the two-minute day.
export function sunClock(phase: number) {
  const marks = [
    [0, -3],
    [9, 24],
    [63, 154],
    [76, 185],
    [120, 357],
  ];
  const i = Math.max(
    1,
    marks.findIndex(([at]) => phase <= at),
  );
  const [a, x] = marks[i - 1],
    [b, y] = marks[i];
  return ((x + ((y - x) * (phase - a)) / (b - a)) / 180 - 1 / 6) * 600;
}
const defaultStrains = strains,
  defaultSize = waveSize;
// What can be brought into a new run.
export type Gear = {
  scrap?: boolean;
  gun?: number;
  dog?: boolean;
  car?: boolean;
  perk?: boolean;
};
export function outbreak(
  chance = Math.random,
  cue: (event: string, gun: number) => void = () => {},
  arena?: Arena,
  // Every hit that lands, and every kill with the blow that caused it.
  onStrike?: (target: Infected, blow: Blow) => void,
  onDefeat?: (target: Infected, blow: Blow) => void,
  onImpact?: (hit: Impact) => void,
) {
  const strains = arena?.strains ?? defaultStrains,
    crowdSize = arena?.size ?? defaultSize,
    specials = arena?.specials ?? 6;
  // The Survivor run has fewer zombies that are harder to face.
  let tough = false,
    grade: Level = "normal";
  // The daily run rolls its own dice, so it starts the same for everyone.
  let daily = "",
    seeded: ReturnType<typeof dice> | undefined;
  const random = () => (seeded ?? chance)();
  const waveSize = (wave: number) =>
    tough ? Math.min(200, 60 + (wave - 1) * 15) : crowdSize(wave);
  const walls = arena?.walls ?? district(),
    player = {
      elapsed: 8,
      moons: 0,
      scrap: 6,
      x: 0,
      z: 0,
      y: 0,
      blade: 0,
      hp: 100,
      gun: 0,
      kills: 0,
      wave: 1,
      flares: 2,
      bottles: 3,
      // Which of `throwables` is ready.
      hand: 0,
      // Which of `builds` is ready.
      build: 0,
    };
  const rise = growth(!arena, () => random(), cue);
  // How this run went, for contracts and the report at the end. `paid` is
  // how many tags it has earned so far.
  const feats = {
    head: 0,
    blade: 0,
    car: 0,
    blast: 0,
    quiet: 0,
    boss: 0,
    built: 0,
    event: 0,
    rex: 0,
    paid: 0,
  };
  // Sparks that jump between zombies.
  const arcs: {
    from: Point & { y: number };
    to: Point & { y: number };
    life: number;
  }[] = [];
  // Buildings, ladders and roofs. Other arenas stay on the ground.
  const tall = arena ? [] : towers(),
    { blocks, ladders, zips, caches } = climbs(tall),
    over = arena ? undefined : crossing(),
    wild = arena ? undefined : wilds(),
    site = arena ? undefined : depths(),
    fort = arena ? undefined : compound(),
    paved = new Set(tall.map((b) => b.x + "," + b.z));
  const limit = arena ? edge : east;
  const within = (x: number, z: number) =>
    x > 1 - edge && x < limit - 1 && Math.abs(z) < edge - 1;
  const lot = (v: number) => Math.round((v - 28) / 56) * 56 + 28;
  // Pavements around the towers stand a little above the road.
  function street(x: number, z: number) {
    if (arena || x >= shore) return 0;
    if (river(x)) return bed(x);
    const bx = lot(x),
      bz = lot(z);
    if (!paved.has(bx + "," + bz)) return 0;
    const inside = 20.5 - Math.max(Math.abs(x - bx), Math.abs(z - bz));
    return kerb * Math.min(1, Math.max(0, inside / 0.25 + 0.5));
  }
  if (over) {
    blocks.push(...over.blocks, ...over.leaf);
    ladders.push(...over.ladders);
    zips.push(...over.zips);
    for (const [list, more] of [
      [blocks, wild!.blocks],
      [ladders, wild!.ladders],
      [zips, wild!.zips],
      [blocks, solidBlocks(site!)],
      [ladders, site!.ladders],
      [blocks, fort!.blocks],
      [ladders, fort!.ladders],
    ] as [unknown[], unknown[]][])
      list.push(...more);
    // The ramp takes the place of whatever stood in that street.
    for (let i = walls.length - 1; i >= 0; i--)
      if (walls[i].x > 280 && Math.abs(walls[i].z) < 9) walls.splice(i, 1);
  }
  // The ground is open over stairs and shafts, and is no floor from below.
  const ground = (x: number, z: number, y: number) =>
    site && (overPit(x, z) || (y < -1 && !river(x))) ? -60 : street(x, z);
  const world = solids(ground);
  for (const b of [...walls, ...blocks]) world.add(b);
  const everything = [...walls, ...blocks];
  const blocked = new Uint8Array(cells);
  if (over)
    for (let x = Math.ceil(quay) - 1; x < shore; x++)
      for (let z = -edge; bed(x) < -0.8 && z <= edge; z++)
        blocked[index(x, z)] = 1;
  for (const b of walls)
    for (let x = Math.floor(b.x - b.w / 2); x <= Math.ceil(b.x + b.w / 2); x++)
      for (
        let z = Math.floor(b.z - b.d / 2);
        z <= Math.ceil(b.z + b.d / 2);
        z++
      )
        blocked[index(x, z)] = 1;
  for (const b of blocks)
    if ((b.lo ?? 0) < 1.7)
      for (let x = Math.floor(b.x - b.w / 2); x <= b.x + b.w / 2 + 1; x++)
        for (let z = Math.floor(b.z - b.d / 2); z <= b.z + b.d / 2 + 1; z++)
          if (!world.fits(x, z, 0, 1.7, 0.32)) blocked[index(x, z)] = 1;
  // Only the first step down an incline still counts as the street.
  if (site)
    for (const p of pits)
      for (let x = Math.ceil(p.x0); x <= p.x1; x++)
        for (let z = Math.ceil(p.z0); z <= p.z1; z++)
          if (world.floor(x, z, 0) < -0.9) blocked[index(x, z)] = 1;
  const routes = layers(
    world,
    blocks.filter((b) => b.deck),
    ladders,
    { cells, index, open: (k) => !blocked[k] },
  );
  // Cells with nothing to climb, enter or fall from nearby.
  const plain = new Uint8Array(cells).fill(1);
  for (const b of blocks.filter((b) => b.h > dig))
    for (let x = Math.floor(b.x - b.w / 2) - 1; x <= b.x + b.w / 2 + 1; x++)
      for (let z = Math.floor(b.z - b.d / 2) - 1; z <= b.z + b.d / 2 + 1; z++)
        plain[index(x, z)] = 0;
  // The far beach slopes, and the lifting span comes and goes.
  if (over)
    for (let x = quay; x < shore + 1; x++)
      for (let z = -edge; z <= edge; z++) plain[index(x, z)] = 0;
  // 1 marks the lifting span, 2 and up the galleries that can fall in.
  const gate = new Uint8Array(routes.count);
  for (let i = 0; over && i < routes.count; i++) {
    const x = routes.x(cells + i);
    if (routes.height(cells + i) < -3) {
      const z = routes.z(cells + i);
      site!.falls.forEach((b, k) => {
        if (Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2 + 0.3)
          gate[i] = k + 2;
      });
    }
    if (
      x > span.from - 0.5 &&
      x < span.to + 0.5 &&
      Math.abs(routes.height(cells + i) - deck) < 0.1
    )
      gate[i] = 1;
  }
  const shut = (i: number) =>
    gate[i] === 1 ? !lift.down : gate[i] > 1 && deep!.fallen[gate[i] - 2];
  const leaf = (over?.leaf ?? []).map((b) => ({ b, lo: b.lo!, h: b.h }));
  // `winch` counts down while the span comes down, `fuse` to the blast.
  const lift = { down: false, winch: 0, fuse: 0 };
  // The winch runs only while the player stays close to it.
  const attended = () =>
    Math.abs(player.x - (span.from + span.to) / 2) < 45 &&
    Math.abs(player.z) < 30;
  function winch(dt: number) {
    if (!over) return;
    if (lift.winch > 0 && attended()) {
      const before = lift.winch;
      lift.winch = Math.max(0, lift.winch - dt);
      if (Math.floor(before / 2) !== Math.floor(lift.winch / 2))
        cue("winch", 0);
      if (Math.floor(before / 10) !== Math.floor(lift.winch / 10)) {
        // The noise carries.
        rally = Math.max(rally, 4);
        wits?.noise({ ...player }, 60);
        cue("horde", 0);
      }
      if (!lift.winch) {
        lower(true);
        cue("gate", 0);
      }
    }
    if (lift.fuse > 0) {
      const before = lift.fuse;
      lift.fuse -= dt;
      if (Math.ceil(before) !== Math.ceil(lift.fuse)) cue("tick", 0);
      if (lift.fuse > 0) return;
      lift.fuse = 0;
      const mid = (span.from + span.to) / 2;
      for (const x of [mid - 9, mid, mid + 9])
        detonate({
          x,
          y: deck + 0.6,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          life: 0,
          gun: rocket,
        });
      lower(false);
      const on = (q: { x: number; y?: number; z: number }) =>
        q.x > span.from && q.x < span.to && Math.abs(q.z) < 8 && (q.y ?? 0) > 4;
      for (const e of enemies) if (on(e)) e.vy = 0;
      for (const a of cars)
        if (a !== car && on(a)) Object.assign(a, { y: -3.2, hull: 0 });
      for (let i = defenses.length - 1; i >= 0; i--)
        if (on({ ...defenses[i], y: defenses[i].h })) defenses.splice(i, 1);
    }
  }
  function lower(down: boolean) {
    lift.down = down;
    // A raised span is moved out of the way of everything.
    for (const { b, lo, h } of leaf)
      Object.assign(b, down ? { lo, h } : { lo: -60, h: -59 });
    goal = -1;
  }
  let goal = -1;
  if (over) lower(false);
  const deep = site
    ? below(site, player, world, {
        cue,
        alarm(seconds) {
          rally = Math.max(rally, seconds);
          exposed = Math.max(exposed, seconds);
          wits?.noise({ ...player }, 70);
          cue("horde", 0);
        },
        burst(a, radius) {
          blasts.push({ ...a, radius, life: 0.36 });
          cue("blast", 0);
          for (const e of enemies) {
            const d = Math.hypot(distance(e, a), a.y - 1 - (e.y ?? 0));
            if (e.hp > 0 && d < radius)
              damage(e, 200, push("blast", e, a, 1 - d / radius));
          }
          if (Math.hypot(distance(player, a), player.y + 1 - a.y) < radius)
            wound(34);
        },
        ram(a, speed) {
          for (const e of enemies)
            if (
              e.hp > 0 &&
              distance(e, a) < 1.7 &&
              Math.abs((e.y ?? 0) - a.y) < 1.5
            )
              damage(
                e,
                boss?.enemy === e ? 60 : 240,
                push("car", e, player, speed),
              );
        },
        changed: () => (goal = -1),
        hurt: wound,
      })
    : undefined;
  function wound(hp: number) {
    player.hp = Math.max(0, player.hp - hp);
    if (hp < 10) return;
    hurt = 0.95;
    cue("hurt", 0);
  }
  let reached = 0;
  const next = new Int32Array(cells + routes.count).fill(-1),
    queue = new Int32Array(cells + routes.count),
    via: (Link | undefined)[] = [];
  const defenses: (Ruin & {
    trap: boolean;
    hp: number;
    // The gate of the safe house, not something the player built.
    gate?: boolean;
    kind?: "nails" | "turret";
    // Rounds left in a turret, and where it points.
    rounds?: number;
    aim?: number;
  })[] = [];
  function place(yaw: number, special: boolean) {
    const { name, cost } = special
        ? builds[arena ? 0 : player.build]
        : { name: "Wall", cost: 2 },
      nails = name === "Nails",
      turret = name === "Turret",
      trap = special && !turret;
    const x = Math.round(player.x - 3 * Math.sin(yaw)),
      z = Math.round(player.z - 3 * Math.cos(yaw));
    const horizontal = Math.abs(Math.cos(yaw)) > 0.707;
    const lo = Math.abs(player.y) > 0.6 ? player.y : 0;
    const b = {
      x,
      z,
      lo,
      w: turret ? 0.9 : nails || !trap ? (horizontal ? 4 : 0.6) : 2,
      d: turret ? 0.9 : nails || !trap ? (horizontal ? 0.6 : 4) : 2,
      h: lo + (trap ? 0.2 : 1.25),
      trap,
      hp: turret ? 140 : 100,
      ...(nails && {
        kind: "nails" as const,
        w: horizontal ? 3.2 : 1.6,
        d: horizontal ? 1.6 : 3.2,
      }),
      ...(turret && {
        kind: "turret" as const,
        rounds: 160 + 80 * rise.has("tech"),
        aim: yaw,
      }),
    };
    if (
      car ||
      player.scrap < cost ||
      defenses.filter((q) => !q.gate).length >= 24 ||
      !within(x + 4, z + 4) ||
      !within(x - 4, z - 4) ||
      (player.y < 2 && over && river(x)) ||
      !level(b) ||
      [
        ...(lo ? [] : walls),
        ...defenses.filter((q) => Math.abs((q.lo ?? 0) - lo) < 1.5),
        ...cars
          .filter((c) => Math.abs(c.y - lo) < 1.5)
          .map((c) => bounds(c, c.model)),
        ...crates.filter((c) => Math.abs((c.y ?? 0) - lo) < 1.5),
        ...enemies.filter((e) => e.hp > 0 && Math.abs((e.y ?? 0) - lo) < 1.5),
      ].some(
        (q) =>
          Math.abs(q.x - x) < b.w / 2 + ("w" in q ? q.w / 2 : 0.65) &&
          Math.abs(q.z - z) < b.d / 2 + ("d" in q ? q.d / 2 : 0.65),
      )
    )
      return false;
    player.scrap -= cost;
    feats.built++;
    defenses.push(b);
    cue("pickup", 0);
    return true;
  }
  // A build needs an even floor and room above it along its whole length.
  function level(b: Block) {
    for (const f of [-0.8, 0, 0.8]) {
      const x = b.x + (b.w > 1 ? f * (b.w / 2) : 0),
        z = b.z + (b.d > 1 ? f * (b.d / 2) : 0),
        y = b.lo ?? 0;
      if (
        Math.abs(world.floor(x, z, y) - y) > 0.3 ||
        !world.fits(x, z, y, 1.2, 0.15)
      )
        return false;
    }
    return true;
  }
  const clear = (x: number, z: number) =>
    within(x, z) &&
    !blocked[index(x, z)] &&
    !defenses.some(
      (b) =>
        !b.trap &&
        !b.lo &&
        Math.abs(x - b.x) < b.w / 2 + 0.42 &&
        Math.abs(z - b.z) < b.d / 2 + 0.42,
    );
  // Room for a body at any height, builds included.
  const free = (x: number, z: number, y: number, tall = 1.6, r = 0.25) =>
    within(x, z) &&
    world.fits(x, z, y, tall, r) &&
    !defenses.some(
      (b) =>
        !b.trap &&
        b.h > y + stepUp &&
        (b.lo ?? 0) < y + tall &&
        Math.abs(x - b.x) < b.w / 2 + r + 0.05 &&
        Math.abs(z - b.z) < b.d / 2 + r + 0.05,
    );
  function move(p: Point & { y?: number }, dx: number, dz: number) {
    const y = p.y ?? 0,
      ok =
        y > 0.6 || y < -0.3
          ? (x: number, z: number) => free(x, z, y)
          : // Beside a wall the street grid is too coarse to finish a chase.
            distance(p, player) < 2.4 && player.y < 1.6
            ? (x: number, z: number) => clear(x, z) || free(x, z, y)
            : clear;
    if (ok(p.x + dx, p.z)) p.x += dx;
    if (ok(p.x, p.z + dz)) p.z += dz;
  }
  const layer = cells;
  // Search outwards from the player. Each node learns its next step, and the
  // link it must use when that step is a ladder or a drop.
  function paths() {
    let target = routes.nearest(trace.x, trace.z, trace.y);
    // Zombies wait on the bank for a swimmer.
    if (over && trace.y < 0 && river(trace.x))
      target = routes.nearest(
        trace.x < (quay + shore) / 2 ? quay - 3 : shore - 3,
        trace.z,
        0,
      );
    if (target < 0) target = index(trace.x, trace.z);
    if (goal === target) return;
    goal = target;
    // Clear only what the last search reached.
    for (let i = 0; i < reached; i++) next[queue[i]] = -1;
    via.length = 0;
    queue[0] = next[goal] = goal;
    const gx = Math.round(trace.x),
      gz = Math.round(trace.z);
    let end = 1;
    const reach = (n: number, k: number) => {
      next[n] = k;
      queue[end++] = n;
    };
    for (let i = 0; i < end; i++) {
      const k = queue[i];
      if (k < layer) {
        const x = (k % width) - edge,
          z = Math.floor(k / width) - edge;
        if (Math.abs(x - gx) <= 103 && Math.abs(z - gz) <= 104)
          for (const n of [k - 1, k + 1, k - width, k + width])
            if (
              next[n] === -1 &&
              !blocked[n] &&
              n % width !== 0 &&
              n % width !== width - 1
            )
              reach(n, k);
      } else
        for (let side = 0; side < 4; side++) {
          const n = routes.beside[(k - layer) * 4 + side];
          if (n >= 0 && next[n] === -1 && !shut(n - layer)) reach(n, k);
        }
      if (!routes.joined[k]) continue;
      for (const link of routes.into.get(k)!) {
        if (next[link.from] !== -1 || link.ladder?.down) continue;
        reach(link.from, k);
        if (link.ladder || link.drop) via[link.from] = link;
      }
    }
    reached = end;
  }
  // Supplies on the streets, one spot for each block and three at the start.
  const first = Math.floor(random() * 3);
  const scatter = (i: number, offset: number) => {
    const n = i - 3;
    const x = i < 3 ? (i - 1) * 4 : ((n % 11) - 5) * 56;
    const z = i === 1 ? -6 : i < 3 ? -4 : (Math.floor(n / 11) - 5) * 56 + 20;
    return {
      x: x + (random() - 0.5) * (i < 3 ? 1.6 : 12),
      z: z + (random() - 0.5) * (i < 3 ? 2 : 29),
      gun:
        i < 3
          ? 1 + ((i + offset) % 3)
          : i % 4 === 0
            ? -1
            : 1 + Math.floor(random() * rocket),
      refill: 0,
      used: false,
      y: 0,
    };
  };
  const strewn = 124,
    crates = Array.from({ length: strewn }, (_, i) => scatter(i, first));
  for (const [gun, x, z] of [
    [4, -4, 4],
    [5, 4, 4],
    [grenade, -6, 0],
    [rocket, 6, 0],
  ])
    crates.push({ gun, x, z, y: 0, used: false, refill: 0 });
  const depots = walls
    .filter((b) => b.d === 37 && (b.x - 46) % 56 === 0)
    .map((b) => ({ x: b.x - 18, z: b.z }));
  // Supply camps ring the clearing where there are no depots.
  if (arena?.scrap)
    for (let i = 0; i < 9; i++)
      crates.push({
        x: Math.round(Math.sin(i * 0.7) * (i ? 44 + i * 13 : 8)),
        z: Math.round(Math.cos(i * 0.7) * (i ? 44 + i * 13 : 8)),
        y: 0,
        gun: -2,
        used: false,
        refill: 0,
      });
  for (const { x, z } of depots)
    for (const [dx, gun] of [
      [0, -2],
      [-12, rocket],
      [12, grenade],
    ])
      crates.push({ x: x + dx, z, y: 0, gun, used: false, refill: 0 });
  // Older saves know only the crates on the streets.
  const streetCrates = crates.length;
  if (over)
    for (const c of crates) if (c.x > 283 && Math.abs(c.z) < 9) c.x = 281;
  for (const c of caches) crates.push({ ...c, used: false, refill: 0 });
  // One blade waits on the ground floor of each open building.
  for (const [i, b] of tall.filter((b) => b.open).entries())
    for (let k = 0; k < 300; k++) {
      const x = b.x + Math.sin(k * 2.4) * (4 + k * 0.05),
        z = b.z + Math.cos(k * 2.4) * (4 + k * 0.05),
        y = world.floor(x, z, 0.3);
      if (
        y > 0.6 ||
        !world.fits(x, z, y, 1.7, 0.7) ||
        crates.some((c) => Math.abs(c.y - y) < 2 && distance(c, { x, z }) < 2.5)
      )
        continue;
      crates.push({
        gun: weapons.length + 1 + (i % 2),
        x,
        z,
        y,
        used: false,
        refill: 0,
      });
      break;
    }
  for (const c of [
    ...(over?.caches ?? []),
    ...(wild?.caches ?? []),
    ...(site?.caches ?? []),
    // One of each near the start and one far away.
    ...(fort
      ? [
          { gun: crossbow, x: yard.x - 9, y: 0, z: yard.z - 3 },
          { gun: flamer, x: 84, y: 0, z: -84 },
          { gun: crossbow, x: 640, y: 0, z: 36 },
          { gun: flamer, x: 262, y: 0, z: 22 },
        ]
      : []),
  ])
    crates.push({ ...c, used: false, refill: 0 });
  const ammo = weapons.map(() => 0),
    // Rounds left in each gun.
    mags = weapons.map((a) => a.mag);
  let primary = 0;
  // Other maps have their own obstacles. Move supplies to open ground.
  if (arena)
    for (const c of crates) {
      const open = (x: number, z: number) =>
        [-1, 0, 1].every((a) => [-1, 0, 1].every((b) => clear(x + a, z + b)));
      const { x, z } = c;
      for (let i = 0; i < 200 && !open(c.x, c.z); i++) {
        c.x = x + Math.sin(i * 2.4) * i * 0.12;
        c.z = z + Math.cos(i * 2.4) * i * 0.12;
      }
    }
  function cycle() {
    if (body.swim) return;
    const available = [primary, grenade, rocket].filter(
      (i) => !stocked(i) || ammo[i] > 0,
    );
    player.gun =
      available[(available.indexOf(player.gun) + 1) % available.length];
  }
  // Open street that is not inside the safe house.
  const vacant = (x: number, z: number) =>
    clear(x, z) && !(fort && inYard(x, z, 1));
  // A dark place underground, out of the player's sight.
  function lair() {
    const { rooms } = site!;
    for (let tries = 0; tries < 60; tries++) {
      const r = rooms[Math.floor(random() * rooms.length)],
        x = r.x0 + 0.6 + random() * (r.x1 - r.x0 - 1.2),
        z = r.z0 + 0.6 + random() * (r.z1 - r.z0 - 1.2),
        d = Math.hypot(x - player.x, z - player.z),
        y = world.floor(x, z, r.lo + 0.1);
      if (d < 20 || d > 80 || y < r.lo - 0.5 || !free(x, z, y, 1.7, 0.35))
        continue;
      if (d < 45 && !shielded({ x, y: y + 1.4, z }, player)) continue;
      return { x, y, z };
    }
  }
  // Some of the horde waits underground wherever the player goes.
  let gather = 0;
  function lurk(dt: number) {
    if (!site || player.y > -3 || (gather -= dt) > 0) return;
    gather = 1.2;
    let count = 0,
      far: Infected | undefined;
    for (const e of enemies) {
      if (e.hp <= 0 || e === boss?.enemy) continue;
      if ((e.y ?? 0) < -3 && distance(e, player) < 85) count++;
      else if ((e.y ?? 0) > -0.7 && e.rung === undefined && !e.grip) far = e;
    }
    const at = far && count < 9 + player.wave * 2 && lair();
    if (!at) return;
    const kind = local(far!.kind);
    if (kind !== far!.kind) Object.assign(far!, { kind, hp: strains[kind].hp });
    Object.assign(far!, at, {
      wet: undefined,
      vy: undefined,
      calm: random() < 0.5 || undefined,
    });
  }
  // `calm` ones wander until something gives the player away.
  function spawn(i: number, wave: number, calm = false): Infected {
    const e = appear(i, wave);
    if (calm && over && !e.wet && i % 6) e.calm = true;
    if (tough) e.hp = Math.round(e.hp * 1.3);
    return e;
  }
  // Officers patrol the metro and miners stayed in the mine.
  function local(kind: number) {
    if (kind > 2) return kind;
    const u = random();
    return player.x > shore ? (u < 0.4 ? 8 : kind) : u < 0.2 ? 7 : kind;
  }
  function appear(i: number, wave: number): Infected {
    const kind = i > 3 && i % 13 === 0 ? 3 + (i % specials) : i % 3;
    if (wave === 1 && i === 0)
      return { x: 0, z: -10, kind, hp: strains[kind].hp };
    const den = player.y < -3 && lair();
    if (den) {
      const deeper = local(kind);
      return { ...den, kind: deeper, hp: strains[deeper].hp };
    }
    for (let tries = 0; ; tries++) {
      const a = random() * Math.PI * 2,
        r = tries < 100 ? 13 + random() * 48 : 12;
      const x = player.x + Math.sin(a) * r,
        z = player.z + Math.cos(a) * r;
      if (vacant(x, z)) {
        // Most of those across the river carry the fungus.
        if (over && x > shore && random() < 0.7)
          return {
            x,
            z,
            kind,
            spore: true,
            hp: Math.round(strains[kind].hp * 1.4),
          };
        return { x, z, kind, hp: strains[kind].hp };
      }
      if (over && onBridge(x, z) && Math.abs(z) < 6) {
        const y = roadway(x),
          n = routes.nodeAt(x, z, y);
        if (n >= layer && !shut(n - layer) && free(x, z, y))
          return { x, z, y, kind, hp: strains[kind].hp };
      }
      if (tries > 100 && over && river(x) && bed(x) < -2.5)
        return { x, z, y: -3, wet: true, kind, hp: strains[kind].hp };
      if (tries === 120) return { x: 0, z: -10, kind, hp: strains[kind].hp };
    }
  }
  const enemies = Array.from({ length: waveSize(1) }, (_, i) =>
    spawn(i, 1, true),
  );
  // Only a run that has not begun can change its type.
  function choose(harder: boolean, date = "") {
    if (arena || player.elapsed > 8) return;
    if (harder === tough && date === daily) return equip();
    tough = harder;
    daily = date;
    seeded = date ? dice(seedOf(date)) : undefined;
    Object.assign(player, { gun: 0, scrap: 6 });
    primary = 0;
    if (date) {
      const day = rules(date);
      tough = day.tough;
      player.scrap = day.scrap;
      primary = player.gun = day.gun;
      // The same supplies wait in the same places.
      for (let i = 0; i < strewn; i++)
        Object.assign(crates[i], arrange(scatter(i, day.gun % 3)));
    }
    enemies.splice(
      0,
      enemies.length,
      ...Array.from({ length: waveSize(1) }, (_, i) => spawn(i, 1, true)),
    );
    equip();
  }
  // What the player brought from the locker. Daily runs are the same for all.
  let gear: Gear = {};
  const kennel = { x: 0, y: 0, z: 0, set: false };
  function outfit(next: Gear) {
    if (arena || player.elapsed > 8) return;
    gear = next;
    equip();
  }
  function equip() {
    const own = daily ? {} : gear;
    if (!daily) {
      player.scrap = 6 + (own.scrap ? 6 : 0);
      primary = player.gun = own.gun ?? 0;
    }
    cars[0].fit = own.car ? 3 : undefined;
    rise.grant(!!own.perk);
    if (!pal) return;
    const { dog } = pal;
    if (!kennel.set) Object.assign(kennel, dog, { set: true });
    dog.tame = !!own.dog;
    dog.mode = own.dog ? "follow" : "stay";
    dog.x = own.dog ? player.x + 1.4 : kennel.x;
    dog.z = own.dog ? player.z + 1.2 : kennel.z;
    dog.y = own.dog ? player.y : kennel.y;
  }
  function finale(yaw: number) {
    const variant = (player.wave - 1) % 3;
    const kind = [1, 2, 0][variant];
    const max = 900 + 200 * player.wave;
    const title = (arena?.bosses ?? ["Iron Maw", "Spore Queen", "Ravager"])[
      variant
    ];
    const rank = Math.floor((player.wave - 1) / 3);
    const prefix = ["", "Ashen ", "Feral ", "Hollow ", "Blighted "][rank % 5];
    const name = prefix + title + " · " + player.wave;
    const enemy = spawn(kind, 2);
    // Search around the player's view for a clear approach.
    for (let i = 0; i < 24 && player.y < 2 && player.y > -3; i++) {
      const angle = yaw + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 12;
      const dx = -Math.sin(angle),
        dz = -Math.cos(angle);
      let r = 1;
      for (; r <= 16; r++)
        if (!vacant(player.x + dx * r, player.z + dz * r)) break;
      if (r <= 16) continue;
      enemy.x = player.x + dx * 16;
      enemy.z = player.z + dz * 16;
      enemy.y = 0;
      enemy.wet = undefined;
      break;
    }
    enemy.hp = max;
    enemies.splice(0, enemies.length, enemy);
    hordeStart = Infinity;
    cue("boss", player.gun);
    return {
      enemy,
      max,
      name,
      variant,
      rammed: false,
      summoned: false,
      age: 0,
      warning: "",
      speed: 2,
    };
  }
  // Distance that counts height, for bites and blasts.
  const apart = (e: Infected) =>
    Math.hypot(distance(e, player), (e.y ?? 0) - player.y);
  let boss: ReturnType<typeof finale> | undefined;
  function attack(b: ReturnType<typeof finale>, dt: number) {
    const phase = b.age % (7 + 0.6 * Math.sin(player.wave - 1) ** 2);
    b.age += dt;
    b.warning = "";
    if (!b.summoned && b.enemy.hp < b.max * 0.5 && b.age > 2) {
      b.summoned = true;
      cue("horde", player.gun);
      for (let i = 0; i < 4; i++) {
        const a = spawn(i, 2);
        a.kind = 4;
        a.hp = 72;
        enemies.push(a);
      }
    }

    if (b.variant === 0) {
      b.speed = phase < 4 ? 2 : phase < 5 ? 0 : phase < 6.6 ? 7 : 1;
      if (phase >= 4 && phase < 6.6) b.warning = "Charge";
    } else if (b.variant === 1) {
      b.speed = phase < 5 ? 2.8 : 0;
      if (phase >= 5 && phase < 6.5) b.warning = "Leave the 9 m blast zone";
      if (phase < 6.5 && phase + dt >= 6.5) {
        cue("blast", player.gun);
        blasts.push({
          ...b.enemy,
          y: (b.enemy.y ?? 0) + 1,
          radius: 9,
          life: 0.36,
        });
        if (
          apart(b.enemy) < 9 &&
          hurt <= 0 &&
          !shielded({ ...b.enemy, y: (b.enemy.y ?? 0) + 1 }, player)
        ) {
          player.hp = Math.max(0, player.hp - 28);
          hurt = 0.95;
          cue("hurt", player.gun);
        }
      }
    } else {
      b.speed = 2 + 4 * (1 - b.enemy.hp / b.max);
      if (b.enemy.hp < b.max / 2) b.warning = "Frenzy";
    }
  }
  const targetHeight = (e: Infected) =>
    e.crawl
      ? crawler.height
      : strains[e.kind].height * (boss?.enemy === e ? 2.2 : 1);
  let waveAge = 0,
    hordeStart = Infinity;
  // Reinforcements arrive together on a clear street, even if the player
  // avoids fighting. Keep the same rotating strain order as normal waves.
  function reinforce() {
    hordeStart = enemies.length;
    const count = tough
      ? Math.min(9, 3 + player.wave)
      : Math.min(15, 6 + player.wave * 2);
    if (player.y < -3) {
      cue("horde", player.gun);
      for (let i = 0; i < count; i++) {
        const e = spawn(enemies.length % 3, 2);
        enemies.push({ ...e, hp: Math.ceil(e.hp * 1.6) });
      }
      return;
    }
    const start = random() * Math.PI * 2;
    for (let j = 0; j < 24; j++) {
      const a = start + (j * Math.PI) / 12;
      const x = Math.round(player.x + Math.sin(a) * 17),
        z = Math.round(player.z + Math.cos(a) * 17);
      if (!vacant(x, z)) continue;
      const spots = [];
      for (let r = 0; r <= 4; r++)
        for (let i = -r; i <= r; i++)
          for (let k = -r; k <= r; k++) {
            if (
              Math.max(Math.abs(i), Math.abs(k)) !== r ||
              !vacant(x + i, z + k)
            )
              continue;
            spots.push({ x: x + i, z: z + k });
          }
      if (spots.length < count) continue;
      cue("horde", player.gun);
      for (const spot of spots.slice(0, count)) {
        const kind = enemies.length % 3;
        enemies.push({ ...spot, kind, hp: Math.ceil(strains[kind].hp * 1.6) });
      }
      return;
    }
    hordeStart = Infinity;
  }
  let rally = 0;
  let loading = 0,
    loadingGun = 0,
    aiming = false,
    swing = 0,
    landed = true;
  let cooldown = 0,
    hurt = 0,
    flash = 0,
    hit = 0,
    marked = false;
  const nearby = () =>
    crates.find(
      (c) =>
        !c.used &&
        distance(player, c) < 2.35 &&
        Math.abs(c.y - player.y) < 1.8 &&
        (c.gun < 0
          ? c.gun < -1 || player.hp < 100
          : c.gun >= weapons.length || stocked(c.gun) || c.gun !== player.gun),
    );
  type Car = Point & {
    y: number;
    yaw: number;
    model: number;
    fuel: number;
    hull: number;
    // Which of `fittings` it has, one bit each.
    fit?: number;
  };
  const garage = arena?.vehicles ?? true;
  const cars: Car[] = (garage ? [0, 56, -56, 112, -112, 168, -168] : []).map(
    (x, i) => ({
      x: x - 5,
      z: 9,
      y: 0,
      yaw: 0,
      model: i % 2,
      fuel: 100,
      hull: 100,
    }),
  );
  // Preserve the original indices so a saved driver stays in the same car.
  const legacyCount = cars.length;
  for (let x = -edge; garage && x <= edge; x += 56) {
    for (let z = -edge; z <= edge; z += 56) {
      if (z === 0 && x !== 0 && Math.abs(x) <= 168) continue;
      const west = x === -edge,
        north = z === -edge;
      cars.push({
        x: x + (west ? 4 : -4),
        z: z + (north ? 10 : west ? -7 : -10),
        y: 0,
        yaw: north ? Math.PI : 0,
        model: Math.abs((x + z) / 56) % 2,
        fuel: 100,
        hull: 100,
      });
    }
  }
  if (over && garage)
    for (const [x, z, y, yaw] of [
      [376, 2.6, deck, -Math.PI / 2],
      [646, 22, 0, 0],
      [668, -16, 0, Math.PI / 2],
    ])
      cars.push({ x, z, y, yaw, model: 1, fuel: 100, hull: 100 });
  const boats = over ? boatBays.map((b) => ({ ...b, v: 0 })) : [];
  let boat: (typeof boats)[number] | undefined;
  const helm = { gas: 0, turn: 0 };
  // Keep randomized supply drops away from the original southern bays.
  const bays = cars.slice(0, legacyCount).map((a) => a.x);
  function arrange<A extends Point>(c: A) {
    if (c.z >= 5.5 && c.z < 14 && bays.some((x) => Math.abs(x - c.x) < 3))
      c.z = 16;
    if (over && c.x > 283 && Math.abs(c.z) < 9) c.x = 281;
    return c;
  }
  crates.forEach(arrange);
  // Shoots the closest zombie in reach of a turret, a guard or a car.
  function snipe(from: Point & { y: number }, reach: number, amount: number) {
    let target: Infected | undefined,
      best = reach;
    for (const e of enemies) {
      const d = distance(e, from);
      if (
        e.hp > 0 &&
        d < best &&
        Math.abs((e.y ?? 0) - from.y) < 9 &&
        !shielded(from, e)
      ) {
        best = d;
        target = e;
      }
    }
    if (!target) return;
    damage(
      target,
      amount,
      { ...push("blast", target, from, 0.2), cause: "bullet" },
      true,
      false,
    );
    return target;
  }
  const fitted = (a: Car, i: number) => !!((a.fit ?? 0) & (1 << i));
  const parkedBy = (at: Point) =>
    cars
      .filter((a) => a !== car && a.hull > 0 && distance(a, at) < 17)
      .sort((a, b) => distance(a, at) - distance(b, at))[0] as Car | undefined;
  let dents = 0,
    roof = 0,
    roofYaw = 0;
  // Seconds until each turret may fire again.
  const cooled = new Map<object, number>();
  function guns(dt: number) {
    for (const b of defenses) {
      if (b.kind !== "turret") continue;
      const wait = (cooled.get(b) ?? 0) - dt;
      cooled.set(b, wait);
      if (wait > 0) continue;
      const lo = b.lo ?? 0,
        hit = snipe(
          { x: b.x, y: lo + 1.3, z: b.z },
          22,
          27 * (1 + 0.5 * rise.has("tech")),
        );
      cooled.set(b, hit ? 0.3 : 0.25);
      if (!hit) continue;
      b.aim = Math.atan2(b.x - hit.x, b.z - hit.z);
      cue("turret", 0);
      if ((b.rounds = (b.rounds ?? 0) - 1) <= 0) {
        b.hp = 0;
        cue("lost", 0);
      }
    }
    roof -= dt;
    if (car && fitted(car, 2) && car.hull && roof <= 0) {
      const hit = snipe({ x: car.x, y: car.y + 2.1, z: car.z }, 30, 34);
      if (hit) roofYaw = Math.atan2(car.x - hit.x, car.z - hit.z);
      roof = hit ? 0.16 : 0.3;
      if (hit) cue("turret", 0);
    }
  }
  // Seconds each burning zombie has left.
  const burning = new Map<Infected, number>();
  // Who had not noticed the player when the last shot was fired.
  const dozing = new Set<Infected>();
  let blaze = 0;
  function burn(dt: number) {
    if (!burning.size || (blaze -= dt) > 0) return;
    blaze = 0.25;
    for (const [e, left] of burning) {
      if (left <= 0 || e.hp <= 0 || e.wet) {
        burning.delete(e);
        continue;
      }
      burning.set(e, left - 0.25);
      singe(e, 7);
    }
  }
  // Fire goes round armour and does not stagger.
  function singe(e: Infected, amount: number) {
    const blow = push("blast", e, player, 0.12);
    damage(e, amount, blow, false, false);
    if (e.hp <= 0) tell(e, blow);
  }
  function scorch(yaw: number, pitch: number) {
    flash = 0.06;
    const long = 9,
      fx = -Math.sin(yaw),
      fz = -Math.cos(yaw),
      eye = { x: player.x, y: eyes(), z: player.z };
    for (const e of enemies) {
      const d = distance(e, player);
      if (
        e.hp <= 0 ||
        d > long ||
        Math.abs((e.y ?? 0) + 1 - eye.y - Math.tan(pitch) * d) > 1.6 ||
        (d > 0.8 &&
          ((e.x - player.x) * fx + (e.z - player.z) * fz) / d < 0.93) ||
        shielded(eye, e)
      )
        continue;
      burning.set(e, 3);
      singe(e, weapons[flamer].damage);
    }
    if (fauna && fauna.near({ x: player.x + fx * 4, z: player.z + fz * 4 }) < 3)
      sting(weapons[flamer].damage);
    // Spores burn off and gas goes up.
    for (const c of clouds)
      if (
        distance(c, player) < long &&
        (c.x - player.x) * fx + (c.z - player.z) * fz > 0
      )
        c.life = 0;
    if (player.y < -3)
      for (const t of [3, 6])
        deep?.spark(
          {
            x: player.x + fx * t,
            y: eye.y + Math.tan(pitch) * t,
            z: player.z + fz * t,
          },
          1.5,
        );
  }
  const gateway = () => defenses.find((b) => b.gate);
  const home = fort
    ? refuge(player, world, {
        cue,
        alarm(seconds) {
          rally = Math.max(rally, seconds);
          wits?.noise({ ...player }, 90);
          cue("horde", 0);
        },
        close: (a, r) =>
          enemies.filter(
            (e) =>
              e.hp > 0 && distance(e, a) < r && Math.abs((e.y ?? 0) - a.y) < 3,
          ).length,
        powered: () => deep!.power[1],
        gate: gateway,
        shut(hp) {
          defenses.push({
            x: door.x,
            z: door.z,
            w: 0.5,
            d: door.w,
            lo: 0,
            h: 3,
            trap: false,
            gate: true,
            hp,
          });
        },
        open() {
          defenses.splice(defenses.indexOf(gateway()!), 1);
          cue("gate", 0);
        },
        gunName: (gun) => weapons[gun].name,
        take(gun) {
          primary = player.gun = gun;
          mags[gun] = kit(gun).mag;
          loading = 0;
          cue("pickup", gun);
        },
        supply(offer) {
          if (offer === 0) player.flares += 3;
          else if (offer === 1) player.hp = Math.min(100, player.hp + 60);
          else ammo[offer === 2 ? grenade : rocket] += offer === 2 ? 3 : 2;
        },
        garage() {
          const near = parkedBy(spot);
          if (!near) return;
          const next = fittings.findIndex((_, i) => !fitted(near, i));
          return next < 0
            ? {}
            : {
                ...fittings[next],
                fit() {
                  near.fit = (near.fit ?? 0) | (1 << next);
                  near.hull = 100;
                },
              };
        },
        holds: (gun) => !stocked(gun),
        service(dt) {
          for (const a of cars)
            if (inYard(a.x, a.z, 12)) {
              a.fuel = Math.min(100, a.fuel + 4 * dt);
              a.hull = Math.min(100, a.hull + 4 * dt);
            }
        },
        snipe: (from) => !!snipe(from, 34, 38),
        swarm(at) {
          // Walkers further off are drawn to the noise of the engine.
          let n = 0;
          for (const e of enemies) {
            if (n >= 16) break;
            if (e.hp <= 0 || e === boss?.enemy || distance(e, at) < 34)
              continue;
            for (let k = 0; k < 8; k++) {
              const a = random() * Math.PI * 2,
                r = 26 + random() * 9,
                x = at.x + Math.sin(a) * r,
                z = at.z + Math.cos(a) * r;
              if (!vacant(x, z)) continue;
              Object.assign(e, {
                x,
                z,
                y: 0,
                wet: undefined,
                vy: undefined,
                calm: undefined,
              });
              for (const key of ["rung", "up", "grip"] as const) delete e[key];
              n++;
              break;
            }
          }
        },
      })
    : undefined;
  let car: (typeof cars)[number] | undefined;
  const engine = motion();
  const parked = () =>
    cars.find(
      (a) => distance(a, player) < 3.5 && Math.abs(player.y - a.y) < 1.6,
    );
  // Use the same rotated footprint for doors, walking and standing on top.
  function onCar(a: (typeof cars)[number], x: number, z: number, r: number) {
    const dx = x - a.x,
      dz = z - a.z;
    if (Math.abs(dx) > 4 || Math.abs(dz) > 4) return -99;
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw),
      { w, d } = models[a.model],
      along = Math.abs(dx * s + dz * c);
    if (Math.abs(dx * c - dz * s) >= w / 2 + r || along >= d / 2 + r)
      return -99;
    return a.y + (along < d * 0.27 ? 1.36 : 0.9);
  }
  const walkable = (x: number, z: number, y = 0, tall = 1.7, r = 0.28) =>
    free(x, z, y, tall, r) &&
    !cars.some((a) => {
      if (a === car) return false;
      const top = onCar(a, x, z, r);
      return top > y + stepUp && a.y < y + tall;
    });
  // The surface under the player: ground, floors, builds and cars.
  function footing(x: number, z: number, y: number) {
    let best = world.floor(x, z, y);
    for (const b of defenses)
      if (
        !b.trap &&
        b.h <= y + stepUp &&
        b.h > best &&
        Math.abs(x - b.x) < b.w / 2 + 0.18 &&
        Math.abs(z - b.z) < b.d / 2 + 0.18
      )
        best = b.h;
    if (world.floor(x, z, y) < y - 0.3 || body.vault || y > 0.3)
      for (const a of cars) {
        const top = onCar(a, x, z, 0.12);
        if (top <= y + stepUp && top > best) best = top;
      }
    return best;
  }
  const body = {
    vy: 0,
    crouch: false,
    swim: false,
    ladder: undefined as Ladder | undefined,
    zip: undefined as Zip | undefined,
    vault: undefined as
      | { x: number; y: number; z: number; tx: number; ty: number; tz: number }
      | undefined,
    // Progress along a zip line or vault from 0 to 1.
    t: 0,
    // The height a fall started from.
    from: 0,
    grounded: true,
  };
  // Feet of a swimmer whose eyes are just above the water.
  const float = () => tide(player.elapsed) - 1.35;
  function swim(dt: number, dx: number, dz: number) {
    const y = float(),
      under = world.floor(player.x, player.z, Math.min(player.y, y));
    if (player.y > y + 0.15 || under > y) return false;
    if (!body.swim) {
      cue("splash", 0);
      body.swim = true;
      body.crouch = false;
      loading = 0;
      // Only the pistol works in the water.
      player.gun = 0;
    }
    const mx = dx * 0.5 * dt,
      mz = (dz * 0.5 + flow(player.x)) * dt;
    if (walkable(player.x + mx, player.z, y, 1.3)) player.x += mx;
    if (
      Math.abs(player.z + mz) < edge - 2 &&
      walkable(player.x, player.z + mz, y, 1.3)
    )
      player.z += mz;
    player.y += (y - player.y) * Math.min(1, dt * 5);
    Object.assign(body, { vy: 0, grounded: true, from: player.y });
    return true;
  }
  // Boats steer from the stern and drift with the current.
  function sail(dt: number) {
    for (const b of boats) {
      const mine = b === boat,
        gas = mine ? helm.gas : 0;
      if (!mine && Math.abs(b.v) < 0.05 && b.x < quay + 6) continue;
      b.v += (gas * (gas < 0 ? 2.5 : 5) - b.v * 0.42) * dt;
      b.yaw +=
        (mine ? helm.turn : 0) *
        dt *
        1.15 *
        Math.max(-1, Math.min(1, b.v / 3.5));
      const x = b.x - Math.sin(b.yaw) * b.v * dt,
        z =
          b.z - Math.cos(b.yaw) * b.v * dt + (mine ? flow(b.x) * 0.6 * dt : 0);
      if (afloat(x, z, b.yaw)) Object.assign(b, { x, z });
      else {
        if (mine && Math.abs(b.v) > 3) cue("hit", 0);
        b.v *= -0.3;
      }
    }
    if (boat) {
      player.x = boat.x;
      player.z = boat.z;
      player.y = tide(player.elapsed) + 0.1;
      body.from = player.y;
    }
  }
  function afloat(x: number, z: number, yaw: number) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      y = tide(player.elapsed);
    return [
      [0, -2.4],
      [0, 2.2],
      [0.9, 0],
      [-0.9, 0],
    ].every(([a, b]) => {
      const px = x + a * c + b * s,
        pz = z - a * s + b * c;
      return (
        river(px) &&
        Math.abs(pz) < edge - 3 &&
        bed(px) < -1.7 &&
        world.fits(px, pz, y - 0.6, 2, 0.1)
      );
    });
  }
  // Dry land or a floor within a long step of the boat, or the water.
  function ashore() {
    if (!boat) return;
    for (let k = 0; k < 32; k++) {
      const a = k * 0.785,
        d = 1.6 + Math.floor(k / 8) * 0.8,
        x = boat.x + Math.cos(a) * d,
        z = boat.z + Math.sin(a) * d,
        y = world.floor(x, z, 0.4);
      if (y < -1 || !walkable(x, z, y)) continue;
      Object.assign(player, { x, z, y });
      break;
    }
    boat.v = 0;
    boat = undefined;
    body.from = player.y;
    body.grounded = false;
  }
  const stature = () => (body.crouch ? 1.05 : 1.7),
    eyes = () => player.y + (fauna?.riding ? 2.15 : body.crouch ? 0.95 : 1.55);
  // Fall from a ladder. Right below a landing there is no room for the head,
  // so the fall begins where the player fits, in front of the ladder if need be.
  function letGo(l: Ladder) {
    body.ladder = undefined;
    body.grounded = false;
    fall: for (let y = player.y; y > l.lo; y -= 0.1)
      for (const { x, z } of [player, l.foot])
        if (walkable(x, z, y, stature())) {
          Object.assign(player, { x, y, z });
          break fall;
        }
    body.from = player.y;
  }
  function hop(dx: number, dz: number, yaw: number) {
    if (body.ladder) return letGo(body.ladder);
    if (body.zip || body.vault || !body.grounded || car || boat) return;
    if (deep?.cart.aboard) return deep.action()!.run();
    // Out of the water, arms reach the quay.
    const lift = body.swim ? 2.6 : 1.3;
    // Climb onto anything up to chest height straight ahead.
    const speed = Math.hypot(dx, dz),
      ux = speed > 0.1 ? dx / speed : -Math.sin(yaw),
      uz = speed > 0.1 ? dz / speed : -Math.cos(yaw);
    for (const ahead of [0.55, 0.8, 1.05]) {
      const x = player.x + ux * ahead,
        z = player.z + uz * ahead,
        top = footing(x, z, player.y + lift);
      if (top < player.y + 0.45 || !walkable(x, z, top, 1.05, 0.2)) continue;
      const deep = ahead + 0.25,
        fx = player.x + ux * deep,
        fz = player.z + uz * deep,
        further = footing(fx, fz, top) > top - 0.1 && walkable(fx, fz, top);
      body.vault = {
        x: player.x,
        y: player.y,
        z: player.z,
        tx: further ? fx : x,
        ty: top,
        tz: further ? fz : z,
      };
      body.t = 0;
      if (!walkable(x, z, top)) body.crouch = true;
      body.swim = false;
      cue("vault", 0);
      return;
    }
    if (body.swim) return;
    body.vy = fauna?.riding ? 8.4 : 5.6;
    body.grounded = false;
    body.from = player.y;
    cue("jump", 0);
  }
  function crouch(on = !body.crouch) {
    if (on || walkable(player.x, player.z, player.y)) body.crouch = on;
  }
  function land(y: number) {
    const drop = body.from - y;
    player.y = y;
    body.vy = 0;
    body.grounded = true;
    if (drop > 1.5) cue("land", 0);
    if (drop <= 4.6) return;
    player.hp = Math.max(0, player.hp - Math.round((drop - 4.6) * 9));
    hurt = 0.95;
    cue("hurt", 0);
  }
  function walk(dt: number, dx: number, dz: number, yaw: number) {
    if (body.vault) {
      const v = body.vault;
      body.t = Math.min(1, body.t + dt / 0.42);
      const up = Math.min(1, body.t * 1.6),
        over = Math.max(0, body.t * 1.8 - 0.8);
      player.y = v.y + (v.ty - v.y) * up * (2 - up);
      player.x = v.x + (v.tx - v.x) * over;
      player.z = v.z + (v.tz - v.z) * over;
      if (body.t === 1) {
        body.vault = undefined;
        body.from = player.y;
      }
      return;
    }
    if (body.zip) {
      const { from, to } = body.zip,
        long = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      body.t = Math.min(
        1,
        body.t + (dt * (5 + 9 * Math.min(1, body.t * 4))) / long,
      );
      const t = body.t;
      player.x = from.x + (to.x - from.x) * t;
      player.z = from.z + (to.z - from.z) * t;
      // The cable sags a little under the weight.
      player.y = from.y + (to.y - from.y) * t + (0.9 - 1.6 * t) * (1 - t);
      if (t === 1) {
        body.zip = undefined;
        body.from = player.y;
        land(footing(player.x, player.z, player.y + 0.3));
      }
      return;
    }
    if (body.ladder) {
      const l = body.ladder,
        push = -(dx * Math.sin(yaw) + dz * Math.cos(yaw));
      player.x = l.x - l.nx * 0.25;
      player.z = l.z - l.nz * 0.25;
      player.y += Math.max(-1, Math.min(1, push / 3)) * 2.7 * dt;
      if (l.down) letGo(l);
      else if (player.y >= l.hi || player.y <= l.lo) {
        const at = player.y >= l.hi ? l.head : l.foot;
        body.ladder = undefined;
        body.from = at.y;
        Object.assign(player, { x: at.x, y: at.y, z: at.z });
        land(footing(at.x, at.z, at.y));
      }
      return;
    }
    if (boat || deep?.cart.aboard) return;
    if (over && river(player.x) && swim(dt, dx, dz)) return;
    if (body.swim) {
      // Back on firm ground, with the gun that was put away.
      body.swim = false;
      if (player.gun === 0) player.gun = primary;
    }
    const height = stature(),
      // Knee-deep water in the metro drags at the legs.
      slow =
        (fauna?.riding ? 2.1 : body.crouch ? 0.5 : 1) *
        (player.y < flood - 0.1 && player.x < quay ? 0.68 : 1);
    const mx = dx * dt * slow,
      mz = dz * dt * slow;
    // A player caught inside something may always walk out of it.
    // One whose shoulder only touches an edge must not walk further in.
    const stuck = !walkable(player.x, player.z, player.y, height),
      buried = stuck && !walkable(player.x, player.z, player.y, height, 0.05),
      open = (x: number, z: number) =>
        buried || walkable(x, z, player.y, height, stuck ? 0.05 : undefined);
    if (open(player.x + mx, player.z))
      player.x = Math.max(1 - edge, Math.min(limit - 1, player.x + mx));
    if (open(player.x, player.z + mz))
      player.z = Math.max(1 - edge, Math.min(edge - 1, player.z + mz));
    const under = footing(player.x, player.z, player.y);
    if (body.grounded) {
      if (under >= player.y - 0.45) {
        player.y = under;
        body.from = under;
        return;
      }
      body.grounded = false;
      body.vy = 0;
      body.from = player.y;
    }
    body.vy -= 15.5 * dt;
    const y = player.y + body.vy * dt;
    body.from = Math.max(body.from, y);
    if (
      body.vy > 0 &&
      world.ceiling(player.x, player.z, player.y + 1) < y + height
    )
      body.vy = 0;
    else if (body.vy <= 0 && y <= under) land(under);
    else player.y = y;
  }
  const near3 = (a: { x: number; y: number; z: number }, r: number) =>
    distance(a, player) < r && Math.abs(a.y - player.y) < 1.2;
  // What the action button offers for moving between heights.
  function ascent(): { label: string; run: () => void } | undefined {
    if (body.ladder) return { label: "Let go", run: () => hop(0, 0, 0) };
    if (body.zip || body.vault || car) return;
    const job =
      deep?.action() ??
      home?.action() ??
      (fauna?.riding ? undefined : (fauna?.action() ?? pal?.action()));
    if (job) return job;
    if (boat) return { label: "Leave boat", run: ashore };
    const near = boats.find(
      (b) => distance(b, player) < 6.5 && player.y < 1 && player.y > -5,
    );
    if (near)
      return {
        label: "Take boat",
        run: () => {
          boat = near;
          body.swim = body.crouch = false;
          player.gun = primary;
          body.vy = 0;
          body.grounded = true;
        },
      };
    if (over && panels.some((a) => near3(a, 2.2))) {
      if (lift.winch > 0 || lift.fuse > 0) return;
      if (!lift.down)
        return {
          label: "Lower the bridge",
          run: () => {
            lift.winch = winding;
            rally = Math.max(rally, 6);
            cue("horde", 0);
          },
        };
      if (player.scrap >= 6)
        return {
          label: "Blow up the span · 6 scrap",
          run: () => {
            player.scrap -= 6;
            lift.fuse = 8;
            cue("tick", 0);
          },
        };
    }
    for (const [i, l] of ladders.entries()) {
      const low = near3(l.foot, 1.5) || near3({ x: l.x, y: l.lo, z: l.z }, 1.5),
        high = near3(l.head, 1.5);
      if (!low && !high) continue;
      if (l.down)
        return {
          label: "Set ladder up",
          run: () => {
            l.down = false;
            goal = -1;
            cue("ladder", 0);
          },
        };
      if (
        high &&
        l.loose &&
        enemies.some(
          (e) =>
            e.hp > 0 &&
            (e.rung === i ||
              (distance(e, l.foot) < 5 && Math.abs((e.y ?? 0) - l.lo) < 1.5)),
        )
      )
        return {
          label: "Kick ladder away",
          run: () => {
            l.down = true;
            goal = -1;
            cue("ladder", 0);
          },
        };
      return {
        label: low ? "Climb up" : "Climb down",
        run: () => {
          body.ladder = l;
          body.crouch = false;
          body.vy = 0;
          player.y = low ? l.lo + 0.05 : l.hi - 0.05;
          cue("ladder", 0);
        },
      };
    }
    const zip = zips.find((a) => near3(a.from, 1.9));
    if (zip)
      return {
        label: "Ride zip line",
        run: () => {
          body.zip = zip;
          body.t = 0;
          body.crouch = false;
          cue("zip", 0);
        },
      };
    // Getting off comes last, so that everything else stays in reach.
    return fauna?.riding ? fauna.action() : undefined;
  }
  function exitPoint(a: (typeof cars)[number]) {
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw);
    for (const [side, end] of [
      [2, 0],
      [-2, 0],
      [2, 1],
      [-2, 1],
      [2, -1],
      [-2, -1],
      [0, 3.1],
      [0, -3.1],
    ]) {
      const x = a.x + side * c + end * s,
        z = a.z - side * s + end * c;
      const y = world.floor(x, z, a.y);
      if (
        Math.abs(y - a.y) < 0.8 &&
        walkable(x, z, y) &&
        (y > 0.6 || clear(x, z))
      )
        return { x, z, y };
    }
  }
  function motorAction() {
    if (car)
      return Math.abs(engine.speed) > 0.5
        ? "Brake to exit"
        : exitPoint(car)
          ? "Exit car"
          : "Exit blocked";
    if (body.ladder || !nearby()) {
      const climb = ascent();
      if (climb) return climb.label;
    }
    if (!nearby() && parked()) return "Drive car";
  }
  function steer(
    dt: number,
    gas: number,
    turn: number,
    brake: boolean,
    boost = false,
  ) {
    if (!car) return;
    const speed = Math.abs(engine.speed),
      { x, z } = car;
    drive(
      car,
      car.model,
      engine,
      car.fuel && car.hull ? gas : 0,
      turn,
      brake || !car.fuel || !car.hull,
      forecast("zombie", player.elapsed, x, z).wet,
      dt,
      [
        ...world.around(player.x, player.z, 12).filter(
          (b) =>
            // The deck ahead is higher than a car still on its ramp.
            !b.ramp &&
            !(b.deck && car!.y > 0.3) &&
            (b.lo ?? 0) < car!.y + 1.6 &&
            b.h > car!.y + 0.6,
        ),
        ...defenses.filter(
          (b) => !b.trap && (b.lo ?? 0) < car!.y + 1.6 && b.h > car!.y + 0.4,
        ),
        ...cars
          .filter(
            (a) =>
              a !== car &&
              Math.abs(a.y - car!.y) < 2 &&
              Math.abs(a.x - player.x) < 12 &&
              Math.abs(a.z - player.z) < 12,
          )
          .map((a) => bounds(a, a.model)),
      ],
      arena ? true : limit - 2,
      false,
      boost,
    );
    car.fuel = Math.max(
      0,
      car.fuel -
        Math.hypot(car.x - x, car.z - z) *
          (0.055 + Math.min(1, Math.abs(gas)) * 0.015),
    );
    if (engine.impact > 4) {
      car.hull = Math.max(
        0,
        car.hull -
          Math.min(25, Math.round(engine.impact * (fitted(car, 0) ? 1 : 2))),
      );
      cue("hurt", 0);
    }
    // Follow the road up ramps, and drop off any edge.
    const road = world.floor(car.x, car.z, car.y + 0.4, 0.1);
    car.y = road > car.y - 0.5 ? road : Math.max(road, car.y - 9 * dt);
    if (!arena) {
      car.x = Math.max(4 - edge, Math.min(limit - 4, car.x));
      car.z = Math.max(4 - edge, Math.min(edge - 4, car.z));
    }
    Object.assign(player, { x: car.x, y: car.y, z: car.z });
    if (over && river(car.x) && car.y < tide(player.elapsed) - 0.7) {
      // The car sinks and the driver swims out.
      Object.assign(car, { hull: 0, y: bed(car.x) });
      car = undefined;
      Object.assign(body, { vy: 0, from: player.y, grounded: false });
      cue("splash", 0);
    }
  }
  function use() {
    if (car) {
      if (Math.abs(engine.speed) > 0.5) return;
      const spot = exitPoint(car);
      if (spot) {
        Object.assign(player, spot);
        body.from = spot.y;
        body.grounded = true;
        car = undefined;
      }
      return;
    }
    const climb = body.ladder || !nearby() ? ascent() : undefined;
    if (climb) return climb.run();
    if (!nearby() && parked()) {
      car = parked();
      body.crouch = false;
      Object.assign(engine, motion());
      return;
    }

    const c = nearby();
    if (!c) return;
    cue("pickup", player.gun);
    if (c.gun === -3) {
      player.flares += 3;
      c.used = true;
      c.refill = 120;
    } else if (c.gun === -2) {
      player.scrap += 8;
      player.bottles = Math.min(8, player.bottles + 2);
      player.hp = Math.min(100, player.hp + 25);
      if (cars.length) {
        const a = cars.reduce((a, b) =>
          distance(a, c) < distance(b, c) ? a : b,
        );
        a.fuel = 100;
        a.hull = 100;
      }
      c.used = true;
      c.refill = 90;
    } else if (c.gun === -1) {
      player.hp = Math.min(100, player.hp + 40);
      c.used = true;
    } else if (c.gun >= weapons.length)
      [player.blade, c.gun] = [
        c.gun - weapons.length,
        player.blade + weapons.length,
      ];
    else if (stocked(c.gun)) {
      player.gun = c.gun;
      ammo[c.gun] += 5;
      c.used = true;
      c.refill = 15;
    } else {
      [primary, c.gun] = [c.gun, primary];
      mags[primary] = weapons[primary].mag;
      player.gun = primary;
    }
  }
  type Projectile = Point & {
    y: number;
    vx: number;
    vy: number;
    vz: number;
    gun: number;
    life: number;
  };
  const shots: Projectile[] = [];
  const blasts: (Point & { y: number; radius: number; life: number })[] = [];
  function damage(
    e: Infected,
    amount: number,
    blow: Blow,
    told = true,
    // Whether the player's own shot landed, for the mark on the sight.
    mine = true,
  ) {
    const { guard } = strains[e.kind];
    if (
      guard &&
      e !== boss?.enemy &&
      (e.dent ?? 0) < guard.hp &&
      blow.cause !== "blast" &&
      blow.cause !== "car" &&
      (blow.zone === "head") === (guard.zone === "head")
    ) {
      // Most of it goes into the armour.
      e.dent = (e.dent ?? 0) + amount;
      cue(e.dent < guard.hp ? "ping" : "thud", 2);
      amount = Math.round(amount * 0.15);
    }
    const unaware = (e.calm || dozing.has(e)) && mine;
    if (mine) wits?.rouse(e, 0.2);
    e.hp -= amount;
    if (mine) {
      if (hit <= 0) cue("hit", player.gun);
      hit = 0.14;
      marked = blow.zone === "head";
    }
    if (e.hp <= 0) {
      player.kills++;
      const head = mine && blow.zone === "head";
      if (head) feats.head++;
      if (unaware) feats.quiet++;
      if (e === boss?.enemy) feats.boss++;
      if (blow.cause === "blade") feats.blade++;
      if (blow.cause === "car") feats.car++;
      if (blow.cause === "blast") feats.blast++;
      rise.kill(
        e === boss?.enemy
          ? 250
          : (mine ? 10 : 6) + (head ? 5 : 0) + (guard ? 10 : 0),
      );
      if (head && rise.has("wire")) shock(e);
      if (rise.has("medic") && player.kills % 10 === 0)
        player.hp = Math.min(100, player.hp + 8 * rise.has("medic"));
      // The fallen carry a little that is of use.
      if (
        home &&
        player.kills % Math.max(1, (tough ? 2 : 5) - rise.has("scrap")) === 0
      )
        player.scrap++;
    }
    if (told) tell(e, blow);
  }
  const tell = (e: Infected, blow: Blow) => {
    if (e.hp <= 0 && e.spore) release(e);
    if (e.hp <= 0) onDefeat?.(e, blow);
    else onStrike?.(e, blow);
  };
  // A push away from a point, for blasts and the front of a car.
  function push(
    cause: "blast" | "car",
    e: Infected,
    from: Point,
    power: number,
  ): Blow {
    const d = Math.max(0.01, distance(e, from));
    return {
      cause,
      zone: "body",
      x: e.x,
      y: (e.y ?? 0) + 1,
      z: e.z,
      dx: (e.x - from.x) / d,
      dz: (e.z - from.z) / d,
      side: 0,
      power,
    };
  }
  function shielded(a: Point & { y: number }, e: Point & { y?: number }) {
    const top = (e.y ?? 0) + 1,
      d = Math.hypot(distance(e, a), a.y - top);
    for (let i = 0.25; i < d; i += 0.4) {
      const f = i / d;
      if (
        world.inside(
          a.x + (e.x - a.x) * f,
          a.y + (top - a.y) * f,
          a.z + (e.z - a.z) * f,
        )
      )
        return true;
    }
    return false;
  }
  function detonate(a: Projectile) {
    const radius = (a.gun === grenade ? 8 : 10) * 1.2 ** rise.has("blast");
    blasts.push({ x: a.x, y: a.y, z: a.z, radius, life: 0.36 });
    cue("blast", a.gun);
    wits?.noise(a, 75);
    if (a.y < -3) deep?.spark(a, radius * 0.6);
    for (const e of enemies) {
      const d = Math.hypot(distance(e, a), a.y - 1 - (e.y ?? 0));
      if (e.hp <= 0 || d >= radius) continue;
      if (!shielded(a, e))
        damage(
          e,
          Math.ceil(weapons[a.gun].damage * (1 - (0.75 * d) / radius)),
          push("blast", e, a, 1 - d / radius),
        );
    }
    if (fauna && fauna.near(a) < radius)
      sting(
        weapons[a.gun].damage *
          (1 - (0.75 * Math.max(0, fauna.near(a))) / radius),
      );
  }
  function projectiles(dt: number) {
    for (let i = blasts.length - 1; i >= 0; i--)
      if ((blasts[i].life -= dt) <= 0) blasts.splice(i, 1);
    for (let i = shots.length - 1; i >= 0; i--) {
      const a = shots[i],
        lob = a.gun === grenade;
      // Substep fast shots so they cannot skip a thin barricade.
      const steps = Math.ceil(dt * 160);
      for (let n = 0; n < steps; n++) {
        const t = dt / steps;
        if (lob) a.vy -= 15 * t;
        const x = a.x + a.vx * t,
          y = a.y + a.vy * t,
          z = a.z + a.vz * t;
        a.life -= t;
        const open = !!site && (overPit(x, z) || (a.y < -0.5 && !river(x))),
          low = open ? -50 : 0.1;
        if (y < low || world.inside(x, y, z)) {
          if (!lob) a.life = 0;
          else if (y < low || !world.inside(x, a.y, z)) {
            // Bounce on the ground, a floor or the underside of one.
            a.vy = (a.vy < 0 ? 0.34 : -0.34) * Math.abs(a.vy);
            a.vx *= 0.68;
            a.vz *= 0.68;
            if (y < low) a.y = low;
          } else {
            a.vx *= -0.35;
            a.vz *= -0.35;
          }
        } else Object.assign(a, { x, y, z });
        if (
          !lob &&
          ((fauna && a.y < 5 && fauna.near(a) < 0.7) ||
            enemies.some(
              (e) =>
                e.hp > 0 &&
                distance(e, a) < (boss?.enemy === e ? 1.15 : 0.62) &&
                a.y > (e.y ?? 0) - 0.2 &&
                a.y < (e.y ?? 0) + targetHeight(e),
            ))
        )
          a.life = 0;
        if (a.life <= 0) {
          detonate(a);
          shots.splice(i, 1);
          break;
        }
      }
    }
  }
  // Clip the aim ray against full building and wreck bounds before resolving hits.
  // A gun with the work done on it at the bench.
  const kit = (i: number) => {
    const gun = weapons[i],
      level = home?.tune[i] ?? 0,
      hands = rise.has("hands"),
      pockets = gun.mag > 1 ? rise.has("pockets") : 0;
    if (!level && !hands && !pockets) return gun;
    const t = tuned(level);
    return {
      ...gun,
      damage: Math.round(gun.damage * t.damage),
      mag: Math.round(gun.mag * t.mag * (1 + 0.3 * pockets)),
      load: gun.load * t.load * 0.8 ** hands,
    };
  };
  function reload() {
    const gun = kit(player.gun);
    if (loading > 0 || swing > 0 || mags[player.gun] >= gun.mag) return;
    loading = gun.load;
    loadingGun = player.gun;
    cue("reload", player.gun);
  }
  function loaded(dt: number) {
    if (loading <= 0) {
      if (weapons[player.gun].mag && !mags[player.gun] && cooldown <= 0)
        reload();
      return;
    }
    if (loadingGun !== player.gun || car) {
      loading = 0;
      return;
    }
    if ((loading -= dt) > 0) return;
    const gun = kit(player.gun);
    if (player.gun !== shotgun) mags[player.gun] = gun.mag;
    else if (++mags[player.gun] < gun.mag) {
      loading += gun.load;
      cue("shell", player.gun);
    }
    if (loading <= 0) cue("loaded", player.gun);
  }
  // Swing the blade. It lands a third of the way through.
  function strike() {
    if (swing > 0 || car || body.swim || body.ladder || body.zip || body.vault)
      return;
    loading = 0;
    swing = blades[player.blade].time;
    landed = false;
    cue("swing", player.blade);
  }
  function swung(dt: number, yaw: number, pitch: number) {
    if (swing <= 0) return;
    const blade = blades[player.blade];
    swing -= dt;
    if (landed || swing > blade.time * 0.62) return;
    landed = true;
    const fx = -Math.sin(yaw),
      fz = -Math.cos(yaw);
    const near = enemies
      .filter((e) => {
        const d = distance(e, player),
          big = boss?.enemy === e ? 0.8 : 0;
        return (
          e.hp > 0 &&
          d < blade.reach + big &&
          Math.abs((e.y ?? 0) - player.y) < 1.5 &&
          (d < 0.5 ||
            ((e.x - player.x) * fx + (e.z - player.z) * fz) / d >
              Math.cos(blade.arc)) &&
          !shielded({ ...player, y: eyes() }, e)
        );
      })
      .sort((a, b) => distance(a, player) - distance(b, player))
      .slice(0, blade.targets);
    if (
      fauna &&
      fauna.near({
        x: player.x - Math.sin(yaw) * 1.5,
        z: player.z - Math.cos(yaw) * 1.5,
      }) < 1
    )
      sting(blade.damage);
    for (const e of near) {
      const d = Math.max(0.3, distance(e, player)),
        dx = (e.x - player.x) / d,
        dz = (e.z - player.z) / d,
        high = !e.crawl && pitch > -0.25;
      damage(e, blade.damage, {
        cause: player.blade ? "blade" : "blunt",
        zone: high ? "head" : "body",
        x: e.x - dx * 0.2,
        y: (e.y ?? 0) + (e.crawl ? 0.4 : high ? 1.62 : 1.15),
        z: e.z - dz * 0.2,
        dx,
        dz,
        side: 0.1,
        power: 2,
      });
      if (e.hp > 0 && boss?.enemy !== e) {
        move(e, dx * 0.55, dz * 0.55);
        settle(e);
      }
    }
    if (near.length) {
      cue("thud", player.blade);
      wits?.noise({ ...player }, 7);
    }
  }
  // A shot at a parked car sets off its alarm.
  function trip(
    dx: number,
    dz: number,
    slope: number,
    eye: number,
    far: number,
  ) {
    for (const a of cars) {
      const x = a.x - player.x,
        z = a.z - player.z,
        t = x * dx + z * dz,
        h = eye + slope * t - a.y;
      if (
        a === car ||
        !a.hull ||
        t < 2 ||
        t > far + 1.6 ||
        Math.abs(x * dz - z * dx) > 1.2 ||
        h < 0 ||
        h > 1.7
      )
        continue;
      alarms.set(a, 15);
      wits?.decoy({ x: a.x, y: a.y, z: a.z }, "alarm", 48, 15);
      return;
    }
  }
  const hush = () => (rise.has("quiet") ? 0.7 : 1);
  let hits = 0;
  // A shock that jumps to the two closest zombies.
  function shock(from: Infected) {
    const at = { x: from.x, y: (from.y ?? 0) + 1.2, z: from.z };
    const near = enemies
      .filter(
        (e) =>
          e.hp > 0 &&
          distance(e, from) < 7 &&
          Math.abs((e.y ?? 0) - (from.y ?? 0)) < 2,
      )
      .sort((a, b) => distance(a, from) - distance(b, from))
      .slice(0, 2);
    for (const e of near) {
      arcs.push({
        from: at,
        to: { x: e.x, y: (e.y ?? 0) + 1.2, z: e.z },
        life: 0.35,
      });
      singe(e, 70 * rise.has("wire"));
    }
    if (near.length) cue("zap", 0);
  }
  // The dog goes for whatever is awake and close to it.
  let snap = 0;
  function bite(dt: number) {
    if (!pal?.dog.tame || pal.dog.hidden || !rise.has("dog")) return;
    if ((snap -= dt) > 0) return;
    snap = 0.4;
    const { dog } = pal,
      prey = enemies.find(
        (e) =>
          e.hp > 0 &&
          !e.calm &&
          distance(e, dog) < 3.6 &&
          Math.abs((e.y ?? 0) - dog.y) < 1.5,
      );
    if (!prey) return;
    snap = 1.1;
    dog.alert = Math.max(dog.alert, 0.4);
    singe(prey, 55 * rise.has("dog"));
    cue("thud", 1);
  }
  function shoot(yaw: number, pitch: number) {
    const gun = kit(player.gun);
    if (cooldown > 0 || swing > 0 || (body.swim && player.gun)) return;
    if (gun.mag) {
      if (!mags[player.gun]) return reload();
      if (loading > 0 && player.gun !== shotgun) return;
      loading = 0;
      mags[player.gun]--;
    }
    cue("shot", player.gun);
    // The noise wakes them before the bullet counts.
    for (const e of enemies) if (e.calm) dozing.add(e);
    wits?.noise({ ...player }, loudness[player.gun] * hush());
    cooldown = gun.interval * (rise.worth > 2 ? 0.83 ** rise.has("rush") : 1);
    if (player.gun === flamer) return scorch(yaw, pitch);
    if (stocked(player.gun)) {
      const lob = player.gun === grenade,
        speed = lob ? 15 : 48;
      const horizontal = Math.cos(pitch) * speed;
      shots.push({
        x: player.x,
        y: eyes(),
        z: player.z,
        vx: -Math.sin(yaw) * horizontal,
        vz: -Math.cos(yaw) * horizontal,
        vy: Math.sin(pitch) * speed + (lob ? 6 : 0),
        life: lob ? 1.45 : 3,
        gun: player.gun,
      });
      if (--ammo[player.gun] === 0) player.gun = primary;
      return;
    }
    flash = 0.082;
    const eye = eyes();
    // Pellets that meet the same body count as one blow.
    const struck = new Map<Infected, Blow>();
    for (let i = 0; i < gun.pellets; i++) {
      // Aiming steadies single shots and narrows a pattern a little.
      const wide =
        gun.spread * (gun.pellets > 1 ? (aiming ? 0.7 : 1) : aiming ? 0.06 : 1);
      const a = yaw + (random() - 0.5) * wide;
      const slope = Math.tan(pitch + (random() - 0.5) * wide * 0.8);
      const dx = -Math.sin(a) || 1e-10,
        dz = -Math.cos(a) || 1e-10;
      const met: { block?: Block } = {};
      let nearest = sight(
        everything,
        player.x,
        eye,
        player.z,
        dx,
        dz,
        slope,
        145,
        met,
      );
      // The road ends a shot too.
      const low = ground(player.x + dx * 3, player.z + dz * 3, player.y),
        road = slope < 0 ? (eye - low) / -slope : Infinity;
      if (road < nearest) {
        nearest = road;
        met.block = undefined;
      }
      deep?.streak({ x: player.x, y: eye, z: player.z }, dx, dz, nearest);
      const beast = fauna?.hit(
        { x: player.x, y: eye, z: player.z },
        dx,
        dz,
        slope,
        nearest,
      );
      if (beast) nearest = beast.t;
      let victim,
        side = 0,
        depth = 0;
      for (const e of enemies) {
        const x = e.x - player.x,
          z = e.z - player.z,
          middle = x * dx + z * dz,
          base = e.y ?? 0,
          t = e.crawl ? (meets(eye - base, slope, middle) ?? -1) : middle,
          h = eye - base + slope * t;
        if (
          e.hp > 0 &&
          t > 0 &&
          t < nearest &&
          Math.abs(x * dz - z * dx) <
            (boss?.enemy === e
              ? 1
              : !e.crawl
                ? (strains[e.kind].wide ?? (e.kind === 1 ? 0.56 : 0.39))
                : 0.39) &&
          h > 0 &&
          (e.crawl || h < targetHeight(e))
        ) {
          nearest = t;
          victim = e;
          depth = t - middle + crawler.front;
          side = x * dz - z * dx;
        }
      }
      if (!victim && beast) {
        sting(
          gun.damage *
            harm[beast.zone] *
            (beast.zone === "head" ? 0.7 + 0.3 * rise.has("hunter") : 1),
          beast.zone === "head",
        );
        continue;
      }
      if (!victim && i === 0) trip(dx, dz, slope, eye, nearest);
      if (!victim) {
        if (nearest < 145)
          onImpact?.({
            x: player.x + dx * nearest,
            y: eye + slope * nearest,
            z: player.z + dz * nearest,
            dx,
            dy: slope,
            dz,
            block: met.block,
          });
        continue;
      }
      const big = boss?.enemy === victim,
        base = victim.y ?? 0,
        y = eye - base + slope * nearest,
        // Raptors have other shapes. Bosses shrug off half of a headshot.
        zone = arena
          ? "body"
          : zoneAt(
              victim.crawl ? depth : y / targetHeight(victim),
              side / (big ? 2.2 : 1),
              victim.crawl,
            ),
        worth = Math.round(
          gun.damage *
            (big && zone === "head" ? 1.5 : harm[zone]) *
            (zone === "head" ? 1 + 0.3 * rise.has("hunter") : 1),
        );
      const last = struck.get(victim),
        blow: Blow = {
          cause: gun.pellets > 1 ? "pellets" : "bullet",
          zone: last?.zone === "head" ? "head" : zone,
          x: player.x + dx * nearest,
          y: base + y,
          z: player.z + dz * nearest,
          dx,
          dz,
          side,
          power: (last?.power ?? 0) + 1,
        };
      struck.set(victim, blow);
      damage(victim, worth, blow, false);
      if (rise.has("fire") && ++hits % 5 === 0) burning.set(victim, 3);
      if (zone === "leg" && !big && !victim.crawl) {
        victim.legs = (victim.legs ?? 0) + worth;
        if (victim.hp > 0 && victim.legs >= strains[victim.kind].hp * 0.45)
          victim.crawl = true;
      }
    }
    struck.forEach((blow, e) => tell(e, blow));
  }
  // Link each live actor to its one-metre cell for local separation.
  const heads = new Int32Array(cells).fill(-1),
    filled: number[] = [],
    links = new Int32Array(waveSize(10) + 215);
  const neighbors = [
    -width - 1,
    -width,
    -width + 1,
    -1,
    0,
    1,
    width - 1,
    width,
    width + 1,
  ];
  const pal = fort
    ? hound(player, world, {
        cue,
        enemies,
        crates,
        away: () => !!(car || boat || body.swim || body.ladder || body.zip),
      })
    : undefined;
  // Supply drops, fog and other surprises. Only the city has them.
  const show = over
    ? live(player, {
        enemies,
        random: () => random(),
        cue,
        boss: () => boss?.enemy,
        open: (x, z) =>
          clear(x, z) &&
          free(x, z, 0, 30, 0.9) &&
          walkable(x, z) &&
          reachable(x, z),
        outside: () => Math.abs(player.y) < 2.5 && !river(player.x),
        noise: (at, reach) => wits?.noise(at, reach),
        boom(at, reach) {
          blasts.push({ ...at, radius: reach, life: 0.4 });
          cue("blast", rocket);
          wits?.noise(at, 80);
          for (const e of enemies) {
            const d = Math.hypot(distance(e, at), at.y - 1 - (e.y ?? 0));
            if (e.hp > 0 && d < reach)
              damage(e, 420, push("blast", e, at, 1 - d / reach));
          }
          if (fauna && fauna.near(at) < reach) sting(260);
          if (Math.hypot(distance(player, at), player.y + 1 - at.y) < reach)
            wound(22);
        },
        won: reward,
        beast: {
          // The first day belongs to the zombies.
          ready: () => player.elapsed > 110,
          arrive: (at) => fauna!.arrive(at),
          leave(at) {
            fauna!.leave();
            fauna!.befriend(at);
          },
          alive: () => !!fauna!.state.rex,
        },
      })
    : undefined;
  // What comes through a rift.
  const fauna = over
    ? rift(player, {
        enemies,
        random: () => random(),
        cue,
        clear,
        open: (x, z) =>
          clear(x, z) && free(x, z, 0, 30, 0.9) && reachable(x, z),
        shielded,
        toward(at) {
          // A few steps ahead, on the street only.
          let n = routes.nearest(at.x, at.z, 0);
          for (let i = 0; i < 5 && n >= 0; i++)
            if (next[n] >= 0 && next[n] < layer) n = next[n];
          return n >= 0 && n < layer
            ? { x: (n % width) - edge, z: Math.floor(n / width) - edge }
            : undefined;
        },
        noise: (at, reach) => wits?.noise(at, reach),
        maul(e, from, amount) {
          if (e === boss?.enemy) amount = Math.min(amount, 160);
          damage(
            e,
            amount,
            { ...push("blast", e, from, 0.7), cause: "blunt" },
            true,
            false,
          );
        },
        wound,
        afoot: () =>
          !(
            car ||
            boat ||
            body.swim ||
            body.ladder ||
            body.zip ||
            body.vault
          ) && player.y > -2,
      })
    : undefined;
  // Damage to the T. rex from one source, at some place on its body.
  function sting(amount: number, head = false) {
    if (!fauna?.state.rex) return;
    fauna.injure(amount);
    if (hit <= 0) cue("hit", player.gun);
    hit = 0.14;
    marked = head;
  }
  function reward(kind: Kind) {
    feats.event++;
    cue("win", 0);
    if (kind === "drop") {
      ammo[rocket] += 4;
      ammo[grenade] += 4;
      player.scrap += 4;
      player.flares++;
      player.hp = Math.min(100, player.hp + 40);
    } else if (kind === "rift") {
      feats.rex++;
      player.scrap += 10;
      rise.kill(500);
      rise.gift();
    } else if (kind === "gold") {
      player.scrap += 6;
      rise.kill(250);
    } else if (kind === "hold") {
      player.scrap += 4;
      rise.gift();
    }
  }
  // Runs from the player and slips along walls.
  function flee(e: Infected, d: number, dt: number) {
    const a = Math.atan2(e.x - player.x, e.z - player.z);
    for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
      const x = Math.sin(a + turn),
        z = Math.cos(a + turn);
      if (!clear(e.x + x * 2.4, e.z + z * 2.4)) continue;
      // Slower than a sprint, and it waits when nobody follows.
      const pace = (d > 45 ? 0.8 : 4.4) * dt;
      return move(e, x * pace, z * pace);
    }
  }
  const reachable = (x: number, z: number) => {
    const n = routes.nearest(x, z, 0);
    return n >= 0 && next[n] >= 0;
  };
  // Parked cars with a running alarm.
  const alarms = new Map<(typeof cars)[number], number>();
  const wits = over
    ? senses(player, world, {
        cue,
        enemies,
        boss: () => boss?.enemy,
        shielded,
        eye: eyes,
        hidden: () => hidden,
        flares: () => deep!.flares,
        visible() {
          if (car) return 26;
          if (hidden) return 2.4;
          const { night } = daylight(player.elapsed),
            dim = night || player.y < -3;
          return (
            (1 - 0.5 * (show?.fog ?? 0)) *
            (body.crouch ? 8 : 19) *
            (dim ? (headlamp ? 1.15 : 0.65) : 1) *
            hush()
          );
        },
        steps() {
          if (car) return Math.abs(engine.speed) > 2 ? 32 : 14;
          const pace = Math.hypot(player.x - before.x, player.z - before.z);
          Object.assign(before, { x: player.x, z: player.z });
          // Checked every 0.3 s: a run is heard further than a walk.
          return (
            (pace > 1.45 ? 13 : pace > 0.5 && !body.crouch ? 6 : 0) * hush()
          );
        },
      })
    : undefined;
  const before = { x: player.x, z: player.z };
  // The roof under the player, if they stand on one.
  const perch = () =>
    player.y > 6
      ? tall.find(
          (b) =>
            player.y > b.h - 0.5 &&
            Math.abs(player.x - b.x) < 20 &&
            Math.abs(player.z - b.z) < 20,
        )
      : undefined;
  // Where the horde believes the player is. It is wrong only while the player
  // crouches in tall grass, keeps quiet and stays clear of everyone.
  const trace = { x: player.x, y: player.y, z: player.z };
  let hidden = false,
    headlamp = true,
    exposed = 0;
  function notice(dt: number) {
    exposed -= dt;
    const cover =
      !!over &&
      body.crouch &&
      !car &&
      (player.y < -3
        ? // In the dark, with the headlamp off.
          !headlamp && !river(player.x) && !deep!.lit()
        : player.y < 0.6 && player.y > -0.6 && grass(player.x, player.z) > 0);
    if (!cover) exposed = Math.max(exposed, 0.6);
    if (flash > 0 || swing > 0 || hurt > 0.6) exposed = Math.max(exposed, 3);
    if (cover && exposed <= 0)
      for (const e of enemies)
        if (
          e.hp > 0 &&
          distance(e, player) <
            (boss?.enemy === e ? 9 : e.kind === 4 ? 5.5 : hidden ? 3 : 6)
        ) {
          exposed = 4;
          break;
        }
    hidden = cover && exposed <= 0;
    if (!hidden)
      Object.assign(trace, { x: player.x, y: player.y, z: player.z });
    // A burning flare draws whoever lost sight of the player.
    else if (deep?.flares.length) {
      const { x, y, z } = deep.flares[deep.flares.length - 1];
      Object.assign(trace, { x, y, z });
    }
  }
  // Spores hang in the air for a while and hurt whoever breathes them.
  const clouds: { x: number; y: number; z: number; life: number }[] = [];
  let cough = 0;
  function release(e: Infected) {
    clouds.push({ x: e.x, y: e.y ?? 0, z: e.z, life: sporeLife });
    if (clouds.length > 12) clouds.shift();
  }
  function spores(dt: number) {
    cough -= dt;
    for (const c of clouds) c.life -= dt;
    while (clouds.length && clouds[0].life <= 0) clouds.shift();
    if (
      cough > 0 ||
      !clouds.some(
        (c) => distance(c, player) < 2.6 && Math.abs(c.y - player.y) < 2,
      )
    )
      return;
    cough = 0.6;
    player.hp = Math.max(0, player.hp - 4);
    cue("cough", 0);
  }
  // The drowned drift low in the water, then rise and climb out.
  let stir = 0;
  function dredge(dt: number) {
    if (!over || player.y > 4) return;
    if (player.x < quay - 16 || player.x > shore + 16) return;
    if ((stir -= dt) > 0) return;
    stir = 3;
    if (enemies.filter((e) => e.hp > 0 && e.wet).length >= 5 + player.wave)
      return;
    const e = enemies.find(
      (e) =>
        e.hp > 0 &&
        !e.wet &&
        e !== boss?.enemy &&
        e.rung === undefined &&
        !e.grip &&
        distance(e, player) > 38,
    );
    if (!e) return;
    for (let i = 0; i < 12; i++) {
      const a = random() * Math.PI * 2,
        d = 11 + random() * 12,
        x = player.x + Math.cos(a) * d,
        z = player.z + Math.sin(a) * d;
      if (bed(x) > -2.6 || !within(x, z) || !world.fits(x, z, -3, 1.6, 0.4))
        continue;
      Object.assign(e, {
        x,
        z,
        y: -3.4,
        wet: true,
        vy: undefined,
        calm: undefined,
      });
      return;
    }
  }
  function wade(e: Infected, d: number, dt: number) {
    const surface = tide(player.elapsed),
      ground = bed(e.x),
      // Only the head shows until the player is close.
      aim = Math.max(ground, surface - (d > 13 ? 1.72 : 1.35)),
      rate = strains[e.kind].speed * (e.kind === 4 ? 1.2 : 0.95) * dt;
    e.y = (e.y ?? aim) + (aim - (e.y ?? aim)) * Math.min(1, dt * 1.6);
    if (ground > -0.8) {
      e.wet = undefined;
      e.y = ground;
      return;
    }
    // With the player on the bridge they make for the nearer bank instead.
    const high = player.y > 4,
      left = e.x < (quay + shore) / 2,
      goalX = high ? (left ? quay - 1 : shore + 1) : player.x,
      goalZ = high ? e.z : player.z,
      far = Math.max(0.3, Math.hypot(goalX - e.x, goalZ - e.z));
    const x = e.x + ((goalX - e.x) / far) * rate,
      z = e.z + ((goalZ - e.z) / far) * rate;
    if (x < quay + 0.7 && goalX < quay + 1) {
      e.x = quay + 0.4;
      e.grip = { nx: -1, nz: 0, top: 0 };
      e.wet = undefined;
      return;
    }
    if (world.fits(x, e.z, e.y, 1.6, 0.25)) e.x = x;
    if (world.fits(e.x, z, e.y, 1.6, 0.25)) e.z = z;
  }
  // Falling, ladders and scaled walls. True while one of these is under way.
  function rising(e: Infected, i: number, dt: number) {
    const y = e.y ?? 0;
    if (e.vy !== undefined) {
      const under = world.floor(e.x, e.z, y);
      e.vy -= 15.5 * dt;
      e.y = y + e.vy * dt;
      if (over && bed(e.x) < -1.6 && e.y < tide(player.elapsed) - 1) {
        // Water breaks the fall.
        const near = 1 - distance(e, player) / 40;
        if (near > 0) cue("plunge", near);
        e.vy = undefined;
        e.wet = true;
        return true;
      }
      if (e.y > under) return true;
      const speed = -e.vy;
      e.y = under;
      e.vy = undefined;
      if (speed < 12.5 || boss?.enemy === e) return true;
      // A long fall breaks legs or worse.
      e.hp -= Math.round((speed - 12.5) * 14);
      if (e.hp > 0) e.crawl = true;
      else
        onDefeat?.(e, {
          cause: "car",
          zone: "leg",
          x: e.x,
          y: e.y,
          z: e.z,
          dx: 0,
          dz: 1,
          side: 0,
          power: 2,
        });
      return true;
    }
    if (e.rung !== undefined) {
      const l = ladders[e.rung],
        up = e.up ?? 1;
      if (!l || l.down) {
        e.rung = undefined;
        e.vy = 0;
        return true;
      }
      // Wait for the climber ahead.
      for (const [k, other] of enemies.entries())
        if (
          k !== i &&
          other.rung === e.rung &&
          other.hp > 0 &&
          ((other.y ?? 0) - y) * up > 0 &&
          ((other.y ?? 0) - y) * up < 1.5
        )
          return true;
      if (
        body.ladder === l &&
        (player.y - y) * up > -0.3 &&
        (player.y - y) * up < 1.9
      ) {
        // Grab at the player from below.
        if (hurt <= 0) {
          player.hp = Math.max(0, player.hp - 8);
          hurt = 0.95;
          cue("hurt", player.gun);
        }
        return true;
      }
      const pace =
        (e.kind === 4 ? 2 : e.crawl ? 0.5 : 0.95) *
        (daylight(player.elapsed).night ? 1.25 : 1);
      e.y = y + up * pace * dt;
      const end = up > 0 ? l.head : l.foot;
      if (up > 0 ? e.y >= l.hi : e.y <= l.lo) {
        Object.assign(e, { x: end.x, z: end.z, y: end.y });
        e.rung = e.up = undefined;
      }
      return true;
    }
    if (e.grip) {
      e.y = y + (boss?.enemy === e ? 4 : 3.1) * dt;
      if (e.y >= e.grip.top) {
        e.y = e.grip.top;
        e.x += e.grip.nx * 1.5;
        e.z += e.grip.nz * 1.5;
        e.grip = undefined;
      }
      return true;
    }
    return false;
  }
  // Take one step along the route, or straight at a player within reach.
  function pursue(e: Infected, d: number, rate: number) {
    const y = e.y ?? 0,
      gap = player.y - y;
    const toward = (x: number, z: number) => {
      const dx = x - e.x,
        dz = z - e.z,
        s = rate / Math.max(0.01, Math.hypot(dx, dz));
      move(e, dx * Math.min(1, s), dz * Math.min(1, s));
      settle(e);
    };
    if (hidden && d > 4) {
      // Nobody there. Search around the last place.
      const near = Math.hypot(trace.x - e.x, trace.z - e.z);
      if (near < 7) {
        const a = player.elapsed * 0.35 + e.kind * 2.1 + ((e.x * 7) % 3);
        move(e, Math.sin(a) * rate * 0.45, Math.cos(a) * rate * 0.45);
        settle(e);
        return;
      }
    }
    // Pouncers and bosses go straight up the wall below a player on a roof.
    const roof =
      gap > 2.5 && (e.kind === 4 || boss?.enemy === e) && !e.crawl
        ? perch()
        : undefined;
    if (roof) {
      const west = roof.x - 19.6 - e.x,
        east = e.x - roof.x - 19.6,
        north = roof.z - 19.6 - e.z,
        south = e.z - roof.z - 19.6,
        out = Math.max(west, east, north, south);
      if (out > -0.6 && out < 1.4) {
        e.grip = {
          nx: out === west ? 1 : out === east ? -1 : 0,
          nz: out === north ? 1 : out === south ? -1 : 0,
          top: roof.h + 0.29,
        };
        return;
      }
      if (out >= 1.4 && d < 45 && y < 1) {
        const x = Math.max(roof.x - 19, Math.min(roof.x + 19, e.x)),
          z = Math.max(roof.z - 19, Math.min(roof.z + 19, e.z)),
          { x: ox, z: oz } = e;
        toward(x, z);
        if (Math.hypot(e.x - ox, e.z - oz) > rate * 0.3) return;
      }
    }
    if (d < 2 && Math.abs(gap) < 1.6) return toward(player.x, player.z);
    const cell = index(e.x, e.z);
    let n =
      Math.abs(y) < 0.6 && plain[cell] ? cell : routes.nodeAt(e.x, e.z, y);
    if (n >= 0 && next[n] < 0) n = -1;
    if (n < 0) n = routes.nearest(e.x, e.z, y);
    const link = n >= 0 ? via[n] : undefined;
    if (link?.ladder) {
      const l = link.ladder,
        up = next[n] === link.to && routes.height(link.to) > routes.height(n),
        at = up ? l.foot : l.head;
      if (Math.hypot(at.x - e.x, at.z - e.z) > 0.7) return toward(at.x, at.z);
      const rung = ladders.indexOf(l);
      if (
        enemies.some(
          (o) =>
            o !== e &&
            o.hp > 0 &&
            o.rung === rung &&
            Math.abs((o.y ?? 0) - y) < 1.5,
        )
      )
        return;
      Object.assign(e, {
        rung,
        up: up ? 1 : -1,
        x: l.x - l.nx * 0.2,
        z: l.z - l.nz * 0.2,
        y: up ? l.lo : l.hi,
      });
      return;
    }
    const step = n >= 0 ? next[n] : -1;
    if (step < 0 || step === n) return toward(trace.x, trace.z);
    if (step < layer)
      toward((step % width) - edge, Math.floor(step / width) - edge);
    else toward(routes.x(step), routes.z(step));
  }
  // Follow the ground after a sideways step, or start to fall.
  function settle(e: Infected) {
    const y = e.y ?? 0;
    if (Math.abs(y) < 0.6 && plain[index(e.x, e.z)]) {
      e.y = street(e.x, e.z);
      return;
    }
    const under = world.floor(e.x, e.z, y, 0.1);
    if (under > y - 0.65) e.y = under;
    else e.vy = 0;
  }
  function step(
    dt: number,
    dx: number,
    dz: number,
    fire: boolean,
    yaw: number,
    pitch: number,
  ) {
    if (!player.hp) return;
    const before = daylight(player.elapsed);
    player.elapsed += dt;
    const sky = daylight(player.elapsed);
    if (sky.blood && !before.blood) {
      cue("horde", player.gun);
      if (!boss)
        for (let i = 0; i < (tough ? 45 : 180) && enemies.length < 780; i++)
          enemies.push(spawn(enemies.length, 2));
    }
    if (sky.blood && before.phase < 96 && sky.phase >= 96) {
      if (!boss) {
        const survivors = enemies.filter((e) => e.hp > 0);
        boss = finale(yaw);
        enemies.push(...survivors);
      }
      boss.name = arena?.bosses[3] ?? "Crimson Titan";
      boss.max += 1200;
      boss.enemy.hp += 1200;
      cue("boss", player.gun);
    }
    if (before.blood && !sky.blood) {
      player.moons++;
      ammo[rocket] += 5;
      player.hp = 100;
      cue("victory", player.gun);
    }
    const had = player.hp;
    dozing.clear();
    rise.update(dt);
    for (let i = arcs.length - 1; i >= 0; i--)
      if ((arcs[i].life -= dt) <= 0) arcs.splice(i, 1);
    bite(dt);
    const steady =
      (aiming && !car ? 0.55 : 1) * (1 + 0.08 * rise.has("runner"));
    if (!car) walk(dt, dx * steady, dz * steady, yaw);
    loaded(dt);
    swung(dt, yaw, pitch);
    rally -= dt;
    cooldown -= dt;
    hurt -= dt;
    flash -= dt;
    hit -= dt;
    for (const c of crates)
      if (c.used && c.refill > 0 && (c.refill -= dt) <= 0) c.used = false;
    projectiles(dt);
    notice(dt);
    wits?.update(dt);
    show?.update(dt);
    fauna?.update(dt, yaw);
    if (car && fauna && fauna.near(car) < 1.4 && Math.abs(engine.speed) > 6) {
      sting(Math.abs(engine.speed) * 22);
      engine.speed *= -0.25;
      car.hull = Math.max(0, car.hull - 22);
      cue("thud", 0);
    }
    rise.double = !!show?.fog;
    for (const [a, left] of alarms)
      if (left <= dt || a === car) alarms.delete(a);
      else alarms.set(a, left - dt);
    spores(dt);
    winch(dt);
    sail(dt);
    dredge(dt);
    lurk(dt);
    deep?.update(dt);
    home?.update(dt);
    guns(dt);
    burn(dt);
    pal?.update(dt, yaw);
    if (fire && !car && !body.ladder && !body.vault) shoot(yaw, pitch);
    waveAge += dt;
    if (
      !boss &&
      hordeStart === Infinity &&
      (waveAge >= 18 || enemies.filter((e) => e.hp <= 0).length >= 3)
    )
      reinforce();
    if (!enemies.some((e) => e.hp > 0)) {
      if (!boss) boss = finale(yaw);
      else {
        boss = undefined;
        cue("victory", player.gun);
        player.wave++;
        waveAge = 0;
        hordeStart = Infinity;
        enemies.splice(
          0,
          enemies.length,
          ...Array.from({ length: waveSize(player.wave) }, (_, i) =>
            spawn(i, player.wave, true),
          ),
        );
      }
    }
    if (boss && boss.enemy.hp > 0) attack(boss, dt);
    paths();
    for (const k of filled) heads[k] = -1;
    filled.length = 0;
    enemies.forEach((e, i) => {
      if (e.hp <= 0) return;
      const k = index(e.x, e.z);
      e.y ??= 0;
      links[i] = heads[k];
      heads[k] = i;
      filled.push(k);
    });
    for (const [i, e] of enemies.entries()) {
      if (e.hp <= 0) continue;
      const d = distance(e, player),
        gap = player.y - (e.y ?? 0);
      if (rising(e, i, dt)) continue;
      if (e.wet && d > 1.2) {
        if (d > 70) e.wet = undefined;
        wade(e, d, dt);
        if (d <= 98) continue;
      }
      let snagged = false;
      for (const b of defenses) {
        if (
          b.hp <= 0 ||
          Math.abs((b.lo ?? 0) - (e.y ?? 0)) > 1.4 ||
          Math.abs(e.x - b.x) > b.w / 2 + 0.75 ||
          Math.abs(e.z - b.z) > b.d / 2 + 0.75
        )
          continue;
        if (b.kind === "nails") {
          // Boards hold feet and tear legs, and wear out under them.
          if (
            Math.abs(e.x - b.x) < b.w / 2 + 0.2 &&
            Math.abs(e.z - b.z) < b.d / 2 + 0.2
          ) {
            snagged = true;
            b.hp -= 5 * dt;
            e.legs = (e.legs ?? 0) + 14 * dt;
            if (
              boss?.enemy !== e &&
              !e.crawl &&
              e.legs > strains[e.kind].hp * 0.45
            ) {
              e.crawl = true;
              cue("thud", 0);
            }
          }
          continue;
        }
        if (b.trap) {
          b.hp = 0;
          detonate({
            ...b,
            y: (b.lo ?? 0) + 0.4,
            vx: 0,
            vy: 0,
            vz: 0,
            life: 0,
            gun: grenade,
          });
        } else
          b.hp -= dt * (boss?.enemy === e ? 55 : (strains[e.kind].smash ?? 7));
      }
      if (e.hp <= 0) continue;
      if (e.kind === 3 && d < 11 && rally <= -6) {
        rally = 4;
        wits?.noise({ ...e, y: e.y ?? 0 }, 30);
        cue("horde", 0);
      }
      if (e.kind === 5 && d < 2.6 && Math.abs(gap) < 2.2) {
        e.hp = 0;
        onDefeat?.(e, push("blast", e, player, 0.35));
        blasts.push({ ...e, y: (e.y ?? 0) + 1, radius: 4, life: 0.36 });
        cue("blast", 0);
        if (hurt <= 0) {
          player.hp = Math.max(0, player.hp - 18);
          hurt = 1;
        }
        continue;
      }
      // Require separation before another impact, even across save/reload.
      if (boss?.enemy === e && d > 3) boss.rammed = false;
      if (car && d < 2.4 && Math.abs(gap) < 1.6) {
        if (Math.abs(engine.speed) > 4 && car.hull > 0) {
          if (boss?.enemy === e) {
            if (boss.rammed) continue;
            boss.rammed = true;
            damage(
              e,
              Math.min(150, Math.round(Math.abs(engine.speed) * 6)) *
                (fitted(car, 0) ? 2 : 1),
              push("car", e, car, Math.abs(engine.speed)),
            );
            engine.speed *= 0.55;
          } else damage(e, 240, push("car", e, car, Math.abs(engine.speed)));
          // A ram takes two of three blows.
          const ram = fitted(car, 0);
          if (!ram || ++dents % 3 === 0) car.hull = Math.max(0, car.hull - 1);
          engine.speed *= ram ? 0.988 : 0.97;
        } else if (hurt <= 0) {
          if (fitted(car, 1)) damage(e, 70, push("car", e, car, 1));
          if (car.hull)
            car.hull = Math.max(0, car.hull - (fitted(car, 1) ? 2 : 6));
          else player.hp = Math.max(0, player.hp - 12);
          hurt = 0.95;
          cue("hurt", 0);
        }
        continue;
      }
      const big = boss?.enemy === e;
      if (
        d < (big ? 2 : 1.2) &&
        gap < (big ? 3.6 : e.crawl ? 0.9 : 1.75) &&
        gap > -1.7
      ) {
        wits?.rouse(e, 0);
        if (hurt <= 0) {
          player.hp = Math.max(
            0,
            player.hp -
              Math.round(
                (boss?.enemy === e
                  ? 32
                  : e.crawl
                    ? 8
                    : (strains[e.kind].bite ?? (e.kind === 1 ? 22 : 12))) *
                  (tough ? 1.6 : 1),
              ),
          );
          cue("hurt", player.gun);
          hurt = 0.95;
        }
        continue;
      }
      if (d > 98) {
        const replacement = spawn(i, 2, true);
        Object.assign(e, {
          x: replacement.x,
          z: replacement.z,
          y: replacement.y ?? 0,
          wet: replacement.wet,
          spore: replacement.spore,
          calm: replacement.calm,
        });
        continue;
      }
      const rate =
        (big
          ? boss!.speed
          : strains[e.kind].speed *
            (e.kind === 4 && d < 7 ? 2.4 : rally > 0 && d < 16 ? 1.55 : 1) *
            (sky.blood ? 1.8 : sky.night ? 1.32 : 1) *
            (tough ? 1.12 : 1) *
            (e.crawl ? 0.45 : 1)) *
        (snagged ? 0.3 : 1) *
        dt;
      if (e === show?.state.prey) {
        flee(e, d, dt);
        continue;
      }
      if (wits && !big) {
        if (wits.startled.has(e)) continue;
        const lure = wits.heed.get(e);
        if (lure && lure.life > 0 && (e.calm || d > 3.5)) {
          const far = distance(e, lure);
          if (far > 1.6) {
            const s = (e.calm ? rate * 0.8 : rate) / far;
            move(e, (lure.x - e.x) * s, (lure.z - e.z) * s);
            settle(e);
          }
          continue;
        }
        if (e.calm) {
          const { a, going } = wits.drift(e, i, player.elapsed),
            s = rate * 0.4;
          if (going && Math.abs(e.y ?? 0) < 0.6 && plain[index(e.x, e.z)])
            move(e, Math.sin(a) * s, Math.cos(a) * s);
          continue;
        }
      }
      pursue(e, d, rate);
      const cell = index(e.x, e.z);
      for (const offset of neighbors)
        for (let j = heads[cell + offset]; j >= 0; j = links[j]) {
          const other = enemies[j];
          if (
            other === e ||
            other.hp <= 0 ||
            Math.abs((other.y ?? 0) - (e.y ?? 0)) > 1
          )
            continue;
          const r = distance(e, other);
          if (r < 0.88)
            move(e, (e.x - other.x) * dt * 2, (e.z - other.z) * dt * 2);
        }
    }
    for (let i = defenses.length - 1; i >= 0; i--)
      if (defenses[i].hp <= 0) {
        if (defenses[i].gate) {
          home!.state.broken = true;
          cue("blast", 0);
        }
        defenses.splice(i, 1);
      }
    endure(had);
  }
  // Perks that soften blows look at what the whole step cost.
  function endure(had: number) {
    // The daily run is the same for everyone.
    if (had > player.hp && !daily)
      player.hp = Math.max(0, had - (had - player.hp) * pain(grade));
    if (had > player.hp) player.hp += fauna?.shelter(had - player.hp) ?? 0;
    const lost = had - player.hp;
    if (lost > 0 && rise.has("skin"))
      player.hp = Math.min(
        had,
        player.hp + Math.round(lost * 0.15 * rise.has("skin")),
      );
    if (!player.hp && rise.has("wind") && rise.state.spared !== player.wave) {
      rise.state.spared = player.wave;
      player.hp = 40;
      hurt = 2.2;
      cue("wind", 0);
    }
  }
  function snapshot(yaw: number, pitch: number) {
    return JSON.stringify({
      version: 3,
      player,
      enemies,
      crates,
      ammo,
      mags,
      primary,
      defenses,
      cars,
      active: car ? cars.indexOf(car) : -1,
      boats,
      aboard: boat ? boats.indexOf(boat) : -1,
      lift,
      deep: deep?.save(),
      headlamp,
      home: home?.save(),
      tough,
      daily,
      seed: seeded?.state(),
      dog: pal?.save(),
      rise: rise.save(),
      feats,
      show: show?.save(),
      wild: fauna?.save(),
      boss,
      waveAge,
      hordeStart,
      rally,
      yaw,
      pitch,
    });
  }
  function resume(raw: string | null) {
    if (!raw) return;
    try {
      const a = JSON.parse(raw);
      // Two guns came later. Blades are numbered after the guns.
      if (Array.isArray(a.ammo) && a.ammo.length === 8) {
        a.ammo.push(0, 0);
        if (Array.isArray(a.mags))
          a.mags.push(weapons[flamer].mag, weapons[crossbow].mag);
        for (const c of a.crates) if (c.gun >= 8) c.gun += 2;
      }
      const valid = (q: Point) =>
        Number.isFinite(q.x) &&
        Number.isFinite(q.z) &&
        q.x >= -edge &&
        q.x <= limit &&
        Math.abs(q.z) <= edge;
      const finite = (q: object) => Object.values(q).every(Number.isFinite);
      if (
        ![1, 2, 3].includes(a.version) ||
        !valid(a.player) ||
        (a.version > 2 && !Number.isFinite(a.player.y)) ||
        !finite(a.player) ||
        a.player.hp <= 0 ||
        (a.player.hand !== undefined && !throwables[a.player.hand]) ||
        (a.player.build !== undefined && !builds[a.player.build]) ||
        !weapons[a.player.gun] ||
        !blades[a.player.blade ?? 0] ||
        (a.mags !== undefined &&
          (!Array.isArray(a.mags) ||
            a.mags.length !== weapons.length ||
            !a.mags.every(Number.isFinite))) ||
        !Number.isInteger(a.primary) ||
        a.primary < 0 ||
        !weapons[a.primary] ||
        stocked(a.primary) ||
        !Number.isFinite(a.yaw) ||
        !Number.isFinite(a.pitch) ||
        !Number.isFinite(a.waveAge) ||
        !Number.isFinite(a.rally) ||
        !Array.isArray(a.enemies) ||
        !a.enemies.length ||
        a.enemies.length > 815 ||
        !a.enemies.every(
          (e: (typeof enemies)[number]) =>
            valid(e) &&
            strains[e.kind] &&
            Number.isFinite(e.hp) &&
            (e.legs === undefined || Number.isFinite(e.legs)) &&
            (e.crawl === undefined || typeof e.crawl === "boolean") &&
            (e.wet === undefined || typeof e.wet === "boolean") &&
            (e.spore === undefined || typeof e.spore === "boolean") &&
            (e.calm === undefined || typeof e.calm === "boolean") &&
            (e.dent === undefined || Number.isFinite(e.dent)) &&
            (e.y === undefined || Number.isFinite(e.y)),
        ) ||
        !Array.isArray(a.cars) ||
        (a.version === 1
          ? a.cars.length !== legacyCount
          : a.cars.length < legacyCount || a.cars.length > cars.length) ||
        !Number.isInteger(a.active) ||
        a.active < -1 ||
        a.active >= a.cars.length ||
        !a.cars.every(
          (c: (typeof cars)[number], i: number) =>
            valid(c) &&
            finite(c) &&
            [undefined, 0, 1, 2, 3, 4, 5, 6, 7].includes(c.fit) &&
            (i < legacyCount
              ? c.model === cars[i].model
              : c.model === 0 || c.model === 1),
        ) ||
        (a.boats !== undefined &&
          (!Array.isArray(a.boats) ||
            a.boats.length !== boats.length ||
            !a.boats.every((b: Point) => valid(b) && finite(b)) ||
            !Number.isInteger(a.aboard) ||
            typeof a.lift?.down !== "boolean" ||
            !Number.isFinite(a.lift.winch))) ||
        !Array.isArray(a.crates) ||
        a.crates.length < streetCrates ||
        a.crates.length > crates.length ||
        !a.crates.every(
          (c: (typeof crates)[number]) =>
            valid(c) &&
            Number.isInteger(c.gun) &&
            c.gun >= -3 &&
            c.gun < weapons.length + blades.length,
        ) ||
        !Array.isArray(a.defenses) ||
        a.defenses.length > 25 ||
        !a.defenses.every(
          (b: (typeof defenses)[number]) =>
            valid(b) &&
            [undefined, "nails", "turret"].includes(b.kind) &&
            (b.kind !== "turret" ||
              (Number.isFinite(b.rounds) && Number.isFinite(b.aim))),
        ) ||
        !Array.isArray(a.ammo) ||
        a.ammo.length !== weapons.length ||
        !a.ammo.every(Number.isFinite) ||
        (a.boss &&
          (![0, 1, 2].includes(a.boss.variant) || !Number.isFinite(a.boss.max)))
      )
        return;
      Object.assign(
        player,
        { y: 0, blade: 0, flares: 2, bottles: 3, hand: 0, build: 0 },
        a.player,
      );
      tough = a.tough === true;
      daily = dated(a.daily) ? a.daily : "";
      seeded = daily ? dice(Number(a.seed) || 0) : undefined;
      pal?.load(a.dog);
      rise.load(a.rise);
      for (const k of Object.keys(feats) as (keyof typeof feats)[])
        if (Number.isFinite(a.feats?.[k])) feats[k] = a.feats[k];
      cooled.clear();
      burning.clear();
      wits?.clear();
      deep?.load(a.deep);
      headlamp = a.headlamp !== false;
      home?.load(a.home);
      Object.assign(body, { from: player.y, grounded: true, vy: 0 });
      Object.assign(trace, { x: player.x, y: player.y, z: player.z });
      // Climbers left halfway start again from the ground or drop.
      for (const e of a.enemies)
        for (const key of ["rung", "up", "grip", "vy"]) delete e[key];
      // Newer versions only ever add crates at the end.
      a.crates = a.crates
        .map((c: object) => ({ y: 0, ...c }))
        .concat(crates.slice(a.crates.length));
      primary = a.primary;
      ammo.splice(0, ammo.length, ...a.ammo);
      weapons.forEach((w, i) => (mags[i] = a.mags?.[i] ?? w.mag));
      enemies.splice(0, enemies.length, ...a.enemies);
      crates.splice(0, crates.length, ...a.crates);
      defenses.splice(0, defenses.length, ...a.defenses);
      if (a.version === 1) {
        // Skip occupied bays on upgrade. Never move the player or their builds.
        const occupied = [
          ...defenses,
          ...a.cars.map((c: (typeof cars)[number]) => bounds(c, c.model)),
          ...crates.map((c) => ({ ...c, w: 1, d: 1 })),
          { ...player, w: 1, d: 1 },
        ];
        for (const bay of cars.slice(legacyCount)) {
          if (
            !occupied.some(
              (q) =>
                Math.abs(q.x - bay.x) < q.w / 2 + 1.5 &&
                Math.abs(q.z - bay.z) < q.d / 2 + 3,
            )
          )
            a.cars.push(bay);
        }
      }
      a.cars = a.cars.map((c: object) => ({ y: 0, ...c }));
      // The bridge and the far shore came with three more.
      if (over && a.version > 1 && !a.boats) a.cars.push(...cars.slice(-3));
      cars.splice(0, cars.length, ...a.cars);
      if (a.boats) {
        a.boats.forEach((b: object, i: number) => Object.assign(boats[i], b));
        boat = boats[a.aboard];
        lift.winch = Number(a.lift.winch) || 0;
        lower(a.lift.down === true);
      }
      car = cars[a.active];
      // Buildings gained doors and stairs since older saves.
      const tight = !walkable(player.x, player.z, player.y);
      // Somebody who crouched under a low ceiling stays there.
      if (
        !car &&
        !boat &&
        tight &&
        walkable(player.x, player.z, player.y, 1.05)
      )
        body.crouch = true;
      else if (!car && !boat && tight)
        for (let i = 0; i < 400; i++) {
          const x = player.x + Math.sin(i * 2.4) * i * 0.06,
            z = player.z + Math.cos(i * 2.4) * i * 0.06;
          if (!clear(x, z) || !walkable(x, z)) continue;
          Object.assign(player, { x, z, y: 0 });
          break;
        }
      boss = a.boss ? { ...a.boss, enemy: enemies[0] } : undefined;
      waveAge = a.waveAge;
      show?.load(a.show);
      fauna?.load(a.wild);
      if (show?.state.now !== "rift") fauna?.leave();
      hordeStart = a.hordeStart ?? Infinity;
      rally = a.rally;
      return { yaw: Number(a.yaw), pitch: Number(a.pitch) };
    } catch {
      return;
    }
  }
  return {
    // Whether the visitor stands at the end of the map.
    get border() {
      const room = car ? 7 : 3.5;
      return (
        player.y > -3 &&
        (player.x < room - edge ||
          player.x > limit - room ||
          Math.abs(player.z) > edge - room)
      );
    },
    snapshot,
    resume,
    defenses,
    place,
    depots,
    cars,
    steer,
    engine,
    motorAction,
    get car() {
      return car;
    },
    walls,
    ammo,
    cycle,
    shots,
    blasts,
    player,
    enemies,
    crates,
    nearby,
    use,
    step,
    clear,
    hop,
    crouch,
    body,
    wild,
    clouds,
    deep,
    home,
    kit,
    ground,
    get headlamp() {
      return headlamp;
    },
    lamp: () => (headlamp = !headlamp),
    // Throws whatever is in the other hand.
    flare(yaw: number, pitch: number) {
      if (!deep || !wits || car || body.ladder) return false;
      return player.hand
        ? wits.toss(player.hand === 1 ? "bottle" : "radio", yaw, pitch)
        : deep.toss(yaw, pitch, eyes());
    },
    swap: () => (player.hand = (player.hand + 1) % throwables.length),
    wits,
    alarms,
    choose,
    pal,
    burning,
    show,
    fauna,
    outfit,
    feats,
    rise,
    arcs,
    fitted,
    // Where the gun on the roof points.
    get roof() {
      return roofYaw;
    },
    plan: () => (player.build = (player.build + 1) % builds.length),
    get daily() {
      return daily;
    },
    set level(l: Level) {
      grade = l;
    },
    get tough() {
      return tough;
    },
    trace,
    // The horde has lost the player.
    get hidden() {
      return hidden;
    },
    boats,
    lift,
    leaf: over?.leaf ?? [],
    helm(gas: number, turn: number) {
      Object.assign(helm, { gas, turn });
    },
    get boat() {
      return boat;
    },
    // Whether the winch is running.
    get winding() {
      return lift.winch > 0 && attended();
    },
    get water() {
      return over ? tide(player.elapsed) : -Infinity;
    },
    blocks,
    ladders,
    zips,
    towers: tall,
    street,
    world,
    // Whether zombies can walk between a spot and the player.
    reachable(x: number, z: number, y: number) {
      Object.assign(trace, { x: player.x, y: player.y, z: player.z });
      paths();
      const n = routes.nearest(x, z, y);
      return n >= 0 && next[n] >= 0;
    },
    get eye() {
      return eyes();
    },
    get rally() {
      return rally;
    },
    get boss() {
      return boss;
    },
    get hordeStart() {
      return hordeStart;
    },
    effects: () => ({ hurt, hit, flash, marked }),
    reload,
    strike,
    mags,
    aim(on: boolean) {
      aiming = on && !car && !body.ladder && !body.zip && !body.vault;
      return aiming;
    },
    // Shares of a reload and a swing done so far, or nothing.
    get loading() {
      return loading > 0 ? 1 - loading / kit(loadingGun).load : undefined;
    },
    get swing() {
      return swing > 0 ? 1 - swing / blades[player.blade].time : undefined;
    },
  };
}
