import { crawler, harm, meets, zoneAt, type Blow } from "./blow";
import { forecast } from "./weather";
import { drive, motion, bounds, models } from "./driving";
// The quarantine district uses a one-metre flow field shared by every pursuer.
export const edge = 336;
const width = edge * 2 + 1;
type Point = { x: number; z: number };
export type Ruin = Point & { w: number; d: number; h: number };
export const weapons = [
  { name: "Pistol", damage: 42, interval: 0.26, pellets: 1, color: 0xcdd4c9 },
  { name: "Carbine", damage: 32, interval: 0.105, pellets: 1, color: 0x72d5d1 },
  {
    name: "Scattergun",
    damage: 25,
    interval: 0.75,
    pellets: 8,
    color: 0xffab52,
  },
  {
    name: "Marksman",
    damage: 190,
    interval: 0.86,
    pellets: 1,
    color: 0xa4c771,
  },
  { name: "SMG", damage: 22, interval: 0.065, pellets: 1, color: 0xbc93ff },
  {
    name: "Heavy repeater",
    damage: 65,
    interval: 0.16,
    pellets: 1,
    color: 0xff6659,
  },
  { name: "Grenade", damage: 320, interval: 0.85, pellets: 0, color: 0xb3ca58 },
  {
    name: "Rocket launcher",
    damage: 480,
    interval: 1.2,
    pellets: 0,
    color: 0xff822f,
  },
];
export const grenade = 6,
  rocket = 7;
export const lengths = [0.3, 0.56, 0.68, 0.8, 0.44, 0.72, 0.08, 0.81];
export const strains = [
  { name: "Drifter", speed: 0.86, hp: 80, height: 1.82, coat: 0x495e66 },
  { name: "Warden", speed: 0.52, hp: 180, height: 2.25, coat: 0x85362a },
  { name: "Hazmat", speed: 1.13, hp: 64, height: 1.72, coat: 0xd5a63a },
  { name: "Siren", speed: 0.92, height: 1.94, hp: 100, coat: 0xd64fa1 },
  { name: "Pouncer", speed: 1.35, height: 1.61, hp: 72, coat: 0x38d8ce },
  { name: "Blister", speed: 0.76, height: 2.01, hp: 124, coat: 0xb6dd35 },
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
      ruins.push({
        x,
        z,
        w: 38,
        d: 38,
        h: 12 + 4 * ((i * 7 + j * 3 + 120) % 12),
      });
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
};
export type Strain = (typeof strains)[number];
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
export function outbreak(
  random = Math.random,
  cue: (event: string, gun: number) => void = () => {},
  arena?: Arena,
  // Every hit that lands, and every kill with the blow that caused it.
  onStrike?: (target: Infected, blow: Blow) => void,
  onDefeat?: (target: Infected, blow: Blow) => void,
) {
  const strains = arena?.strains ?? defaultStrains,
    waveSize = arena?.size ?? defaultSize,
    specials = arena?.specials ?? 3;
  const walls = arena?.walls ?? district(),
    player = {
      elapsed: 8,
      moons: 0,
      scrap: 6,
      x: 0,
      z: 0,
      hp: 100,
      gun: 0,
      kills: 0,
      wave: 1,
    };
  const blocked = new Uint8Array(width * width),
    next = new Int32Array(width * width),
    queue = new Int32Array(width * width);
  for (const b of walls)
    for (let x = Math.floor(b.x - b.w / 2); x <= Math.ceil(b.x + b.w / 2); x++)
      for (
        let z = Math.floor(b.z - b.d / 2);
        z <= Math.ceil(b.z + b.d / 2);
        z++
      )
        blocked[index(x, z)] = 1;
  const defenses: (Ruin & { trap: boolean; hp: number })[] = [];
  function place(yaw: number, trap: boolean) {
    const cost = trap ? 3 : 2;
    const x = Math.round(player.x - 3 * Math.sin(yaw)),
      z = Math.round(player.z - 3 * Math.cos(yaw));
    const horizontal = Math.abs(Math.cos(yaw)) > 0.707;
    const b = {
      x,
      z,
      w: trap ? 2 : horizontal ? 4 : 0.6,
      d: trap ? 2 : horizontal ? 0.6 : 4,
      h: trap ? 0.2 : 1.25,
      trap,
      hp: 100,
    };
    if (
      car ||
      player.scrap < cost ||
      defenses.length >= 24 ||
      Math.max(Math.abs(x), Math.abs(z)) > 332 ||
      [
        ...walls,
        ...defenses,
        ...cars.map((c) => bounds(c, c.model)),
        ...crates,
        ...enemies.filter((e) => e.hp > 0),
      ].some(
        (q) =>
          Math.abs(q.x - x) < b.w / 2 + ("w" in q ? q.w / 2 : 0.65) &&
          Math.abs(q.z - z) < b.d / 2 + ("d" in q ? q.d / 2 : 0.65),
      )
    )
      return false;
    player.scrap -= cost;
    defenses.push(b);
    cue("pickup", 0);
    return true;
  }
  const clear = (x: number, z: number) =>
    Math.max(Math.abs(x), Math.abs(z)) < edge - 1 &&
    !blocked[index(x, z)] &&
    !defenses.some(
      (b) =>
        !b.trap &&
        Math.abs(x - b.x) < b.w / 2 + 0.42 &&
        Math.abs(z - b.z) < b.d / 2 + 0.42,
    );
  function move(p: Point, dx: number, dz: number) {
    if (clear(p.x + dx, p.z)) p.x += dx;
    if (clear(p.x, p.z + dz)) p.z += dz;
  }
  let goal = -1;
  function paths() {
    const target = index(player.x, player.z);
    if (goal === target) return;
    goal = target;
    next.fill(-1);
    queue[0] = next[goal] = goal;
    let end = 1;
    for (let i = 0; i < end; i++) {
      const k = queue[i];
      for (const n of [k - 1, k + 1, k - width, k + width]) {
        if (
          Math.abs((n % width) - (goal % width)) > 103 ||
          Math.abs(n - goal) > width * 104 ||
          next[n] !== -1 ||
          blocked[n] ||
          n % width === 0 ||
          n % width === width - 1
        )
          continue;
        next[n] = k;
        queue[end++] = n;
      }
    }
  }
  const offset = Math.floor(random() * 3);
  const crates = Array.from({ length: 124 }, (_, i) => {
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
            : 1 + Math.floor(random() * (weapons.length - 1)),
      refill: 0,
      used: false,
    };
  });
  for (const [gun, x, z] of [
    [4, -4, 4],
    [5, 4, 4],
    [grenade, -6, 0],
    [rocket, 6, 0],
  ])
    crates.push({ gun, x, z, used: false, refill: 0 });
  const depots = walls
    .filter((b) => b.d === 37 && (b.x - 46) % 56 === 0)
    .map((b) => ({ x: b.x - 18, z: b.z }));
  // Supply camps ring the clearing where there are no depots.
  if (arena?.scrap)
    for (let i = 0; i < 9; i++)
      crates.push({
        x: Math.round(Math.sin(i * 0.7) * (i ? 44 + i * 13 : 8)),
        z: Math.round(Math.cos(i * 0.7) * (i ? 44 + i * 13 : 8)),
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
      crates.push({ x: x + dx, z, gun, used: false, refill: 0 });
  const ammo = weapons.map(() => 0);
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
    const available = [primary, grenade, rocket].filter(
      (i) => i < grenade || ammo[i] > 0,
    );
    player.gun =
      available[(available.indexOf(player.gun) + 1) % available.length];
  }
  function spawn(i: number, wave: number): Infected {
    const kind = i > 3 && i % 13 === 0 ? 3 + (i % specials) : i % 3;
    if (wave === 1 && i === 0)
      return { x: 0, z: -10, kind, hp: strains[kind].hp };
    for (let tries = 0; ; tries++) {
      const a = random() * Math.PI * 2,
        r = tries < 100 ? 13 + random() * 48 : 12;
      const x = player.x + Math.sin(a) * r,
        z = player.z + Math.cos(a) * r;
      if (clear(x, z)) return { x, z, kind, hp: strains[kind].hp };
      if (tries === 120) return { x: 0, z: -10, kind, hp: strains[kind].hp };
    }
  }
  const enemies = Array.from({ length: waveSize(1) }, (_, i) => spawn(i, 1));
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
    for (let i = 0; i < 24; i++) {
      const angle = yaw + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 12;
      const dx = -Math.sin(angle),
        dz = -Math.cos(angle);
      let r = 1;
      for (; r <= 16; r++)
        if (!clear(player.x + dx * r, player.z + dz * r)) break;
      if (r <= 16) continue;
      enemy.x = player.x + dx * 16;
      enemy.z = player.z + dz * 16;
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
        blasts.push({ ...b.enemy, y: 1, radius: 9, life: 0.36 });
        if (
          distance(player, b.enemy) < 9 &&
          hurt <= 0 &&
          !shielded({ ...b.enemy, y: 1 }, player)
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
    const count = Math.min(15, 6 + player.wave * 2);
    const start = random() * Math.PI * 2;
    for (let j = 0; j < 24; j++) {
      const a = start + (j * Math.PI) / 12;
      const x = Math.round(player.x + Math.sin(a) * 17),
        z = Math.round(player.z + Math.cos(a) * 17);
      if (!clear(x, z)) continue;
      const spots = [];
      for (let r = 0; r <= 4; r++)
        for (let i = -r; i <= r; i++)
          for (let k = -r; k <= r; k++) {
            if (
              Math.max(Math.abs(i), Math.abs(k)) !== r ||
              !clear(x + i, z + k)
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
        (c.gun < 0
          ? c.gun === -2 || player.hp < 100
          : c.gun >= grenade || c.gun !== player.gun),
    );
  const garage = arena?.vehicles ?? true;
  const cars = (garage ? [0, 56, -56, 112, -112, 168, -168] : []).map(
    (x, i) => ({
      x: x - 5,
      z: 9,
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
        yaw: north ? Math.PI : 0,
        model: Math.abs((x + z) / 56) % 2,
        fuel: 100,
        hull: 100,
      });
    }
  }
  // Keep randomized supply drops away from the original southern bays.
  for (const c of crates)
    if (
      c.z >= 5.5 &&
      c.z < 14 &&
      cars.slice(0, legacyCount).some((a) => Math.abs(a.x - c.x) < 3)
    )
      c.z = 16;
  let car: (typeof cars)[number] | undefined;
  const engine = motion();
  const parked = () => cars.find((a) => distance(a, player) < 3.5);
  // Use the same rotated footprint for both door clearance and walking.
  function walkable(x: number, z: number) {
    return (
      clear(x, z) &&
      !cars.some((a) => {
        const dx = x - a.x,
          dz = z - a.z;
        if (Math.abs(dx) > 4 || Math.abs(dz) > 4) return false;
        const c = Math.cos(a.yaw),
          s = Math.sin(a.yaw),
          { w, d } = models[a.model];
        return (
          Math.abs(dx * c - dz * s) < w / 2 + 0.28 &&
          Math.abs(dx * s + dz * c) < d / 2 + 0.28
        );
      })
    );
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
      if (walkable(x, z)) return { x, z };
    }
  }
  function motorAction() {
    if (car)
      return Math.abs(engine.speed) > 0.5
        ? "Brake to exit"
        : exitPoint(car)
          ? "Exit car"
          : "Exit blocked";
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
        ...walls,
        ...defenses.filter((b) => !b.trap),
        ...cars
          .filter(
            (a) =>
              a !== car &&
              Math.abs(a.x - player.x) < 12 &&
              Math.abs(a.z - player.z) < 12,
          )
          .map((a) => bounds(a, a.model)),
      ],
      true,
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
        car.hull - Math.min(25, Math.round(engine.impact * 2)),
      );
      cue("hurt", 0);
    }
    player.x = car.x;
    player.z = car.z;
  }
  function use() {
    if (car) {
      if (Math.abs(engine.speed) > 0.5) return;
      const spot = exitPoint(car);
      if (spot) {
        Object.assign(player, spot);
        car = undefined;
      }
      return;
    }
    if (!nearby() && parked()) {
      car = parked();
      Object.assign(engine, motion());
      return;
    }

    const c = nearby();
    if (!c) return;
    cue("pickup", player.gun);
    if (c.gun === -2) {
      player.scrap += 8;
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
    } else if (c.gun >= grenade) {
      player.gun = c.gun;
      ammo[c.gun] += 5;
      c.used = true;
      c.refill = 15;
    } else {
      [primary, c.gun] = [c.gun, primary];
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
  function damage(e: Infected, amount: number, blow: Blow, told = true) {
    e.hp -= amount;
    if (hit <= 0) cue("hit", player.gun);
    hit = 0.14;
    marked = blow.zone === "head";
    if (e.hp <= 0) player.kills++;
    if (told) tell(e, blow);
  }
  const tell = (e: Infected, blow: Blow) =>
    e.hp <= 0 ? onDefeat?.(e, blow) : onStrike?.(e, blow);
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
      y: 1,
      z: e.z,
      dx: (e.x - from.x) / d,
      dz: (e.z - from.z) / d,
      side: 0,
      power,
    };
  }
  function solid(x: number, y: number, z: number) {
    return walls.some(
      (b) =>
        b.h >= y &&
        Math.abs(b.x - x) <= b.w / 2 &&
        Math.abs(b.z - z) <= b.d / 2,
    );
  }
  function shielded(a: Point & { y: number }, e: Point) {
    const d = Math.hypot(distance(e, a), a.y - 1);
    for (let i = 0.25; i < d; i += 0.4) {
      const f = i / d;
      if (
        solid(a.x + (e.x - a.x) * f, a.y + (1 - a.y) * f, a.z + (e.z - a.z) * f)
      ) {
        return true;
      }
    }
    return false;
  }
  function detonate(a: Projectile) {
    const radius = a.gun === grenade ? 8 : 10;
    blasts.push({ x: a.x, y: a.y, z: a.z, radius, life: 0.36 });
    cue("blast", a.gun);
    for (const e of enemies) {
      const d = Math.hypot(distance(e, a), a.y - 1);
      if (e.hp <= 0 || d >= radius) continue;
      if (!shielded(a, e))
        damage(
          e,
          Math.ceil(weapons[a.gun].damage * (1 - (0.75 * d) / radius)),
          push("blast", e, a, 1 - d / radius),
        );
    }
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
        if (y < 0.1 || solid(x, y, z)) {
          if (!lob) a.life = 0;
          else if (y < 0.1) {
            a.vy = Math.abs(a.vy) * 0.34;
            a.vx *= 0.68;
            a.vz *= 0.68;
            a.y = 0.1;
          } else {
            a.vx *= -0.35;
            a.vz *= -0.35;
          }
        } else Object.assign(a, { x, y, z });
        if (
          !lob &&
          enemies.some(
            (e) =>
              e.hp > 0 &&
              distance(e, a) < (boss?.enemy === e ? 1.15 : 0.62) &&
              a.y < targetHeight(e),
          )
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
  function shoot(yaw: number, pitch: number) {
    const gun = weapons[player.gun];
    if (cooldown > 0) return;
    cue("shot", player.gun);
    cooldown = gun.interval;
    if (player.gun >= grenade) {
      const lob = player.gun === grenade,
        speed = lob ? 15 : 48;
      const horizontal = Math.cos(pitch) * speed;
      shots.push({
        x: player.x,
        y: 1.55,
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
    // Pellets that meet the same body count as one blow.
    const struck = new Map<Infected, Blow>();
    for (let i = 0; i < gun.pellets; i++) {
      const a = yaw + (i ? random() * 0.14 - 0.07 : 0);
      const slope = Math.tan(pitch + (i ? random() * 0.11 - 0.055 : 0));
      const dx = -Math.sin(a) || 1e-10,
        dz = -Math.cos(a) || 1e-10;
      let nearest = 145;
      for (const b of walls) {
        const tx = (b.x - player.x) / dx,
          tz = (b.z - player.z) / dz,
          rx = Math.abs(b.w / dx / 2),
          rz = Math.abs(b.d / dz / 2);
        const t = Math.max(tx - rx, tz - rz, 0);
        if (t <= Math.min(tx + rx, tz + rz) && 1.55 + slope * t <= b.h)
          nearest = Math.min(t, nearest);
      }
      let victim,
        side = 0,
        depth = 0;
      for (const e of enemies) {
        const x = e.x - player.x,
          z = e.z - player.z,
          middle = x * dx + z * dz,
          t = e.crawl ? (meets(1.55, slope, middle) ?? -1) : middle,
          h = 1.55 + slope * t;
        if (
          e.hp > 0 &&
          t > 0 &&
          t < nearest &&
          Math.abs(x * dz - z * dx) <
            (boss?.enemy === e ? 1 : !e.crawl && e.kind === 1 ? 0.56 : 0.39) &&
          h > 0 &&
          (e.crawl || h < targetHeight(e))
        ) {
          nearest = t;
          victim = e;
          depth = t - middle + crawler.front;
          side = x * dz - z * dx;
        }
      }
      if (!victim) continue;
      const big = boss?.enemy === victim,
        y = 1.55 + slope * nearest,
        // Raptors have other shapes. Bosses shrug off half of a headshot.
        zone = arena
          ? "body"
          : zoneAt(
              victim.crawl ? depth : y / targetHeight(victim),
              side / (big ? 2.2 : 1),
              victim.crawl,
            ),
        worth = Math.round(
          gun.damage * (big && zone === "head" ? 1.5 : harm[zone]),
        );
      const last = struck.get(victim),
        blow: Blow = {
          cause: gun.pellets > 1 ? "pellets" : "bullet",
          zone: last?.zone === "head" ? "head" : zone,
          x: player.x + dx * nearest,
          y,
          z: player.z + dz * nearest,
          dx,
          dz,
          side,
          power: (last?.power ?? 0) + 1,
        };
      struck.set(victim, blow);
      damage(victim, worth, blow, false);
      if (zone === "leg" && !big && !victim.crawl) {
        victim.legs = (victim.legs ?? 0) + worth;
        if (victim.hp > 0 && victim.legs >= strains[victim.kind].hp * 0.45)
          victim.crawl = true;
      }
    }
    struck.forEach((blow, e) => tell(e, blow));
  }
  // Link each live actor to its one-metre cell for local separation.
  const heads = new Int32Array(width * width),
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
        for (let i = 0; i < 180 && enemies.length < 780; i++)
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
    if (!car) {
      if (walkable(player.x + dx * dt, player.z)) player.x += dx * dt;
      if (walkable(player.x, player.z + dz * dt)) player.z += dz * dt;
    }
    rally -= dt;
    cooldown -= dt;
    hurt -= dt;
    flash -= dt;
    hit -= dt;
    for (const c of crates)
      if (c.used && c.refill > 0 && (c.refill -= dt) <= 0) c.used = false;
    projectiles(dt);
    if (fire && !car) shoot(yaw, pitch);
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
            spawn(i, player.wave),
          ),
        );
      }
    }
    if (boss && boss.enemy.hp > 0) attack(boss, dt);
    paths();
    heads.fill(-1);
    enemies.forEach((e, i) => {
      if (e.hp <= 0) return;
      const k = index(e.x, e.z);
      links[i] = heads[k];
      heads[k] = i;
    });
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const d = distance(e, player);
      for (const b of defenses) {
        if (
          b.hp <= 0 ||
          Math.abs(e.x - b.x) > b.w / 2 + 0.75 ||
          Math.abs(e.z - b.z) > b.d / 2 + 0.75
        )
          continue;
        if (b.trap) {
          b.hp = 0;
          detonate({
            ...b,
            y: 0.4,
            vx: 0,
            vy: 0,
            vz: 0,
            life: 0,
            gun: grenade,
          });
        } else b.hp -= dt * (boss?.enemy === e ? 55 : 7);
      }
      if (e.hp <= 0) continue;
      if (e.kind === 3 && d < 11 && rally <= -6) {
        rally = 4;
        cue("horde", 0);
      }
      if (e.kind === 5 && d < 2.6) {
        e.hp = 0;
        onDefeat?.(e, push("blast", e, player, 0.35));
        blasts.push({ ...e, y: 1, radius: 4, life: 0.36 });
        cue("blast", 0);
        if (hurt <= 0) {
          player.hp = Math.max(0, player.hp - 18);
          hurt = 1;
        }
        continue;
      }
      // Require separation before another impact, even across save/reload.
      if (boss?.enemy === e && d > 3) boss.rammed = false;
      if (car && d < 2.4) {
        if (Math.abs(engine.speed) > 4 && car.hull > 0) {
          if (boss?.enemy === e) {
            if (boss.rammed) continue;
            boss.rammed = true;
            damage(
              e,
              Math.min(150, Math.round(Math.abs(engine.speed) * 6)),
              push("car", e, car, Math.abs(engine.speed)),
            );
            engine.speed *= 0.55;
          } else damage(e, 240, push("car", e, car, Math.abs(engine.speed)));
          car.hull = Math.max(0, car.hull - 1);
          engine.speed *= 0.97;
        } else if (hurt <= 0) {
          if (car.hull) car.hull = Math.max(0, car.hull - 6);
          else player.hp = Math.max(0, player.hp - 12);
          hurt = 0.95;
          cue("hurt", 0);
        }
        continue;
      }
      if (d < (boss?.enemy === e ? 2 : 1.2)) {
        if (hurt <= 0) {
          player.hp = Math.max(
            0,
            player.hp -
              (boss?.enemy === e ? 32 : e.crawl ? 8 : e.kind === 1 ? 22 : 12),
          );
          cue("hurt", player.gun);
          hurt = 0.95;
        }
        continue;
      }
      if (d > 98) {
        const replacement = spawn(e.kind, 2);
        e.x = replacement.x;
        e.z = replacement.z;
        continue;
      }
      const n = next[index(e.x, e.z)];
      const x = (d < 2 ? player.x : (n % width) - edge) - e.x,
        z = (d < 2 ? player.z : Math.floor(n / width) - edge) - e.z;
      const s =
        ((boss?.enemy === e
          ? boss.speed
          : strains[e.kind].speed *
            (e.kind === 4 && d < 7 ? 2.4 : rally > 0 && d < 16 ? 1.55 : 1) *
            (sky.blood ? 1.8 : sky.night ? 1.32 : 1) *
            (e.crawl ? 0.45 : 1)) *
          dt) /
        Math.max(0.01, Math.hypot(x, z));
      move(e, x * s, z * s);
      const cell = index(e.x, e.z);
      for (const offset of neighbors)
        for (let j = heads[cell + offset]; j >= 0; j = links[j]) {
          const other = enemies[j];
          if (other === e || other.hp <= 0) continue;
          const r = distance(e, other);
          if (r < 0.88)
            move(e, (e.x - other.x) * dt * 2, (e.z - other.z) * dt * 2);
        }
    }
    for (let i = defenses.length - 1; i >= 0; i--)
      if (defenses[i].hp <= 0) defenses.splice(i, 1);
  }
  function snapshot(yaw: number, pitch: number) {
    return JSON.stringify({
      version: 2,
      player,
      enemies,
      crates,
      ammo,
      primary,
      defenses,
      cars,
      active: car ? cars.indexOf(car) : -1,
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
      const valid = (q: Point) =>
        Number.isFinite(q.x) &&
        Number.isFinite(q.z) &&
        Math.max(Math.abs(q.x), Math.abs(q.z)) <= edge;
      const finite = (q: object) => Object.values(q).every(Number.isFinite);
      if (
        (a.version !== 1 && a.version !== 2) ||
        !valid(a.player) ||
        !finite(a.player) ||
        a.player.hp <= 0 ||
        !weapons[a.player.gun] ||
        !Number.isInteger(a.primary) ||
        a.primary < 0 ||
        a.primary >= grenade ||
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
            (e.crawl === undefined || typeof e.crawl === "boolean"),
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
            (i < legacyCount
              ? c.model === cars[i].model
              : c.model === 0 || c.model === 1),
        ) ||
        !Array.isArray(a.crates) ||
        a.crates.length !== crates.length ||
        !a.crates.every(
          (c: (typeof crates)[number]) =>
            valid(c) &&
            Number.isInteger(c.gun) &&
            c.gun >= -2 &&
            c.gun < weapons.length,
        ) ||
        !Array.isArray(a.defenses) ||
        a.defenses.length > 24 ||
        !a.defenses.every(valid) ||
        !Array.isArray(a.ammo) ||
        a.ammo.length !== weapons.length ||
        !a.ammo.every(Number.isFinite) ||
        (a.boss &&
          (![0, 1, 2].includes(a.boss.variant) || !Number.isFinite(a.boss.max)))
      )
        return;
      Object.assign(player, a.player);
      primary = a.primary;
      ammo.splice(0, ammo.length, ...a.ammo);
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
      cars.splice(0, cars.length, ...a.cars);
      car = cars[a.active];
      boss = a.boss ? { ...a.boss, enemy: enemies[0] } : undefined;
      waveAge = a.waveAge;
      hordeStart = a.hordeStart ?? Infinity;
      rally = a.rally;
      return { yaw: Number(a.yaw), pitch: Number(a.pitch) };
    } catch {
      return;
    }
  }
  return {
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
  };
}
