// The rules of Crosstown Heat: people, cars, guns, police and jobs.
// Nothing here draws. The view reads the lists after every step.
import {
  armoury,
  barrier,
  cases,
  fence,
  helipad,
  inBase,
  places,
  posts,
  roadPath,
  tills,
  type Spot,
} from "./crosstown";
import { capers, first, type Caper, type Step } from "./capers";
import { brief, count, heists, helpers, share, stageOf, table } from "./heists";
import { doors, plotAt, type Door } from "./plots";
import { estate as holding, holdings } from "./estate";
import { curbs, ride as booking } from "./firms";
import { counters, works } from "./rooms";
import { projector } from "./scenes";
import { drive, models, motion, obstructed } from "./driving";
import { advanceFleet, fleet, type RoadUser } from "./fleet";
import { heading } from "./maneuvers";
import { Law, patience } from "./law";
import { roof as deck, towerX, towerZ } from "./lookout";
import { cityBounds } from "./metro";
import {
  eastline,
  edge,
  hill,
  inland,
  lean,
  stops,
  verge,
  roadside as shoulder,
  parked as idle,
  spots as rural,
  fishes,
  trials,
} from "./country";
import { columns } from "./columns";
import { gossip, type Guise } from "./gossip";
import { ghosts } from "./ghost";
import { called, guest, still } from "./guest";
import { outback } from "./outback";
import { leisure, pain, type Level } from "./prefs";
import { jail as prison, ways } from "./jail";
import { close as atRock, gateBlock } from "./rock";
import { storm as tempest } from "./storm";
import { tape } from "./tape";
import { road as routes } from "./track";
import { weekly } from "./weekly";
import { Bins, Field } from "./field";
import { gangLife, type Town } from "./gang-life";
import { named, ours } from "./gangs";
import { squad as crew, vigour } from "./squad";
import { turf as turfWars } from "./turf";
import { refuge } from "./isle";
import {
  bed,
  coast,
  contacts,
  districts,
  sand,
  sea,
  shoreline,
  wet,
} from "./hoods";
import { blaze, most } from "./blaze";
import { brawl, rollTime } from "./brawl";
import { air, airborne } from "./air";
import { courses, racing } from "./course";
import { crafts, fly as glide, moorings, sail } from "./craft";
import { chase, dazzle, from as since } from "./chase";
import { clerk, dash, files, precinct } from "./badge";
import { fitting, outfits, uniform } from "./chase-map";
import {
  bat,
  drums,
  extras,
  fists,
  flamer,
  grenade,
  laser,
  minigun,
  order,
  rocket,
  silencer,
  slots,
  sticky,
  stock,
  strikes,
  twins,
  weapons,
} from "./gear";
import { bays as ranks, duties, raced, round, sprints } from "./calls";
import { happenings } from "./happenings";
import { phone as handset } from "./phone";
import { jumps, lift, ramps, sides, slices } from "./ramps";
import { rivals } from "./derby";
import { drags, drifts, meeting, meets, met } from "./meets";
import { factory, fits, shield, tune, workshop } from "./mods";
import {
  ending,
  goes,
  grade,
  medals as prizes,
  par,
  type Paths,
} from "./story";
import {
  company,
  legends,
  sights,
  strangers,
  told,
  treasures,
} from "./strangers";
import { share as portion, type Line } from "./tally";
import {
  best as peak,
  driving,
  flying,
  gym,
  practice,
  rest as breather,
  session,
  shooting,
  skills,
  stamina,
  stealth,
} from "./skills";
import type {
  Role,
  Car,
  Person,
  Drop,
  Shell,
  How,
  Fx,
  Point,
  Input,
  World,
  Screen,
  Save,
} from "./heat-types";
import type { Block } from "./types";

export type * from "./heat-types";
// Guns in the order that Q goes through them.
export { order, stock };
export const eye = 1.52;
const top = 300;
// Cars keep this far to the right of the middle of the road.
const keep = 2.3;
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const remove = <T>(list: T[], one: T) => {
  const i = list.indexOf(one);
  if (i >= 0) list.splice(i, 1);
};
const turn = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
const whole01 = (n: unknown) =>
  Number.isFinite(n) ? Math.max(0, Math.min(999, Math.floor(n as number))) : 0;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const tough: Record<Role, number> = {
  civil: 60,
  police: 85,
  army: 130,
  crew: 75,
  gang: 80,
};
// Entry point and length along a ray, or nothing.
export function slab(
  o: Point,
  d: Point,
  b: Block,
  most: number,
  grow = 0,
): number | undefined {
  let near = 0,
    end = most;
  const lo = b.base ?? 0,
    hi = lo + (b.h ?? 5.1);
  for (const [p, v, a, c] of [
    [o.x, d.x, b.x - b.w / 2 - grow, b.x + b.w / 2 + grow],
    [o.y, d.y, lo - grow, hi + grow],
    [o.z, d.z, b.z - b.d / 2 - grow, b.z + b.d / 2 + grow],
  ]) {
    if (Math.abs(v) < 1e-9) {
      if (p < a || p > c) return;
      continue;
    }
    const s = (a - p) / v,
      t = (c - p) / v;
    near = Math.max(near, Math.min(s, t));
    end = Math.min(end, Math.max(s, t));
    if (near > end) return;
  }
  return near;
}
export function heat(random = Math.random, saved?: Partial<Save>, few = false) {
  let level: Level = "normal";
  const law = new Law(),
    done = clamp(Math.floor(saved?.done ?? 0) || 0, 0, capers.length);
  const p = {
    x: places.safe.x as number,
    y: 0,
    z: places.safe.z as number,
    vy: 0,
    yaw: 0,
    pitch: 0,
    hp: 100,
    armour: clamp(Number(saved?.armour) || 0, 0, 100),
    cash: Math.max(0, Math.floor(Number(saved?.cash) || 0)),
    gun: 0,
    speed: 0,
    phase: 0,
    crouch: false,
    canopy: false,
    aiming: false,
    swim: false,
    // Seconds since the last wound.
    calm: 9,
  };
  const kit = new Set<number>(
      (saved?.kit ?? []).filter((i) => extras[i] !== undefined),
    ),
    // Rounds in a full magazine.
    room = (id: number) =>
      Math.round(weapons[id].mag * (kit.has(drums) && id !== 9 ? 1.5 : 1));
  const mag = weapons.map((_, i) => room(i)),
    reserve = weapons.map((_, i) =>
      Math.max(0, Number(saved?.reserve?.[i]) || 0),
    ),
    owned = new Set<number>([
      0,
      fists,
      ...(saved?.guns ?? []).filter((g) => order.includes(g)),
    ]);
  const cars: Car[] = [],
    people: Person[] = [],
    drops: Drop[] = [],
    shells: Shell[] = [],
    found = new Set<number>(
      (saved?.cases ?? []).filter((i) => cases[i] !== undefined),
    );
  let traffic: RoadUser[] = [],
    fx: Fx[] = [],
    time = 0,
    ids = 0,
    car: Car | undefined,
    // The car that the player left last.
    lastCar: Car | undefined,
    near: Block[] = [],
    solid: Block[] = [],
    scan = 0,
    flow = 0,
    spawn = 0,
    cool = 0,
    loading: number | undefined,
    caught = 0,
    seen = false,
    gateUp = 0,
    broken = false,
    shut: number[] = tills.map(() => 0),
    robbing: { i: number; left: number } | undefined,
    note = { text: "", until: 0 },
    banner:
      { title: string; line: string; until: number; bad?: boolean } | undefined,
    down:
      | {
          left: number;
          kind: "out" | "caught";
          stars: number;
          served?: boolean;
        }
      | undefined,
    // The breadcrumbs that a pursuer on foot follows.
    trail: Spot[] = [],
    ringing = 0,
    night = 0,
    outfit = outfits[Number(saved?.outfit)] ? Number(saved!.outfit) : 0,
    // How fast the barrels of the minigun turn, up to half a second.
    spin = 0,
    left = false;
  const say = (text: string, seconds = 5) => {
    note = { text, until: time + seconds };
  };
  const sound = (name: string, gun = 0, at: Spot = p) =>
    fx.push({ type: "sound", name, gun, x: at.x, z: at.z });
  const skill = practice(saved?.skills, (i, level) => {
    const { name, perk } = skills[i];
    dirty = true;
    sound("level");
    // The news of a job come first.
    if (banner && banner.until > time)
      return say(name + " " + level + ": " + perk, 5);
    banner = {
      title:
        name + " · level " + level + (level === peak ? ", the highest" : ""),
      line: perk,
      until: time + 5,
    };
  });
  // Seconds left of a round at the gym, and when the next one may start.
  let sweat = 0,
    fit = 0;

  // --- the ground, walls and sight ---
  // The land itself. Only the country has hills.
  const soil = (q: Spot) => (q.x > edge ? hill(q.x, q.z) : 0),
    // How high the player is above it.
    up = () => p.y - soil(p);
  const tall = (b: Block) => (b.base ?? 0) + (b.h ?? 5.1);
  function ground(x: number, z: number, y: number) {
    let h =
      y > deck - 6 &&
      Math.max(Math.abs(x - towerX), Math.abs(z - towerZ)) < 13.4
        ? deck
        : bed(x, z);
    for (const b of near)
      if (
        Math.abs(b.x - x) < b.w / 2 + 0.2 &&
        Math.abs(b.z - z) < b.d / 2 + 0.2 &&
        tall(b) <= y + 0.42
      )
        h = Math.max(h, tall(b));
    return h;
  }
  const blocked = (x: number, z: number, y: number, r = 0.32, high = 1.7) =>
    Math.abs(x) > cityBounds.x - 1 ||
    Math.abs(z) > cityBounds.z - 1 ||
    near.some(
      (b) =>
        Math.abs(b.x - x) < b.w / 2 + r &&
        Math.abs(b.z - z) < b.d / 2 + r &&
        tall(b) > y + 0.42 &&
        (b.base ?? 0) < y + high,
    );
  const box = (c: Car): Block => {
    const { w, d } = size(c),
      s = Math.abs(Math.sin(c.yaw)),
      k = Math.abs(Math.cos(c.yaw));
    return {
      x: c.x,
      z: c.z,
      w: w * k + d * s,
      d: d * k + w * s,
      h: c.craft
        ? crafts[c.craft].h
        : c.kind === "tank"
          ? 2.4
          : c.kind === "heli"
            ? 2.8
            : 1.4,
      base: c.y,
    };
  };
  function size(c: Car) {
    if (c.craft) return crafts[c.craft];
    if (c.kind === "tank") return { w: 3, d: 6 };
    if (c.kind === "heli") return { w: 2.4, d: 6 };
    return models[c.model];
  }
  // Distance from a point to the body of a car.
  function gapTo(c: Car | RoadUser, x: number, z: number) {
    const yaw = "kind" in c ? c.yaw : (c.yaw ?? heading(c)),
      { w, d } = "kind" in c ? size(c) : models[c.model],
      dx = x - c.x,
      dz = z - c.z,
      s = Math.sin(yaw),
      k = Math.cos(yaw);
    return Math.hypot(
      Math.max(0, Math.abs(dx * k - dz * s) - w / 2),
      Math.max(0, Math.abs(dx * s + dz * k) - d / 2),
    );
  }
  // Walks with sliding along walls. Tells how far it got.
  function walk(
    q: { x: number; y: number; z: number },
    dx: number,
    dz: number,
    r = 0.32,
  ) {
    const { x, z } = q,
      wide = Math.max(Math.abs(dx), Math.abs(dz)),
      n = Math.max(1, Math.ceil(wide / 0.25)),
      full = (x: number, z: number) =>
        blocked(x, z, q.y, r) ||
        // Only the player swims.
        (q !== p && wet(x, z) && ground(x, z, q.y) < sea) ||
        cars.some(
          (c) =>
            c !== car &&
            Math.abs(c.y - q.y) < 1.5 &&
            Math.abs(c.x - x) < 5 &&
            Math.abs(c.z - z) < 5 &&
            gapTo(c, x, z) < r,
        );
    // Somebody who is inside something may always walk out.
    const inside = full(x, z);
    for (let i = 0; i < n; i++) {
      if (inside || !full(q.x + dx / n, q.z)) q.x += dx / n;
      if (inside || !full(q.x, q.z + dz / n)) q.z += dz / n;
    }
    return Math.hypot(q.x - x, q.z - z);
  }
  function sight(a: Point, b: Point) {
    const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
    if (a.x > edge && b.x > edge) {
      const n = Math.ceil(Math.hypot(d.x, d.z) / 9);
      for (let i = 1; i < n; i++)
        if (
          hill(a.x + (d.x * i) / n, a.z + (d.z * i) / n) >
          a.y + (d.y * i) / n + 0.15
        )
          return false;
    }
    return !near.some(
      (q) =>
        (q as { look?: string }).look !== "fence" &&
        slab(a, d, q, 1) !== undefined,
    );
  }
  const chest = () => ({
    x: p.x,
    y: p.y + (car ? 1.1 : p.crouch ? 0.75 : 1.25),
    z: p.z,
  });

  // --- making people and cars ---
  function make(o: Partial<Car> & Spot): Car {
    const c: Car = {
      id: ++ids,
      kind: "car",
      model: 0,
      y: soil(o),
      yaw: 0,
      v: motion(),
      vx: 0,
      vy: 0,
      vz: 0,
      hp: o.craft
        ? crafts[o.craft].hp
        : o.kind === "tank"
          ? 900
          : o.kind === "heli"
            ? 320
            : 220,
      dead: false,
      crew: 0,
      turret: o.yaw ?? 0,
      path: [],
      think: 0,
      stuck: 0,
      back: 0,
      wait: 0,
      idle: 0,
      ...o,
    };
    if (c.kind === "jeep" || c.kind === "tank") c.model = 1;
    cars.push(c);
    return c;
  }
  function person(role: Role, x: number, z: number, o: Partial<Person> = {}) {
    const q: Person = {
      id: ++ids,
      role,
      x,
      y: soil({ x, z }),
      z,
      yaw: random() * 6.28,
      hp: tough[role],
      speed: 0,
      phase: random() * 6,
      state: role === "civil" ? "walk" : "fight",
      age: 0,
      cool: 0.6 + random(),
      aim: 0,
      leg: 0,
      notice: 0,
      ...o,
    };
    people.push(q);
    return q;
  }
  function garrison() {
    for (const post of posts)
      person("army", post[0].x, post[0].z, {
        state: "post",
        post,
        yaw: post[1] ? 0 : 0,
        tag: "guard",
      });
  }
  // Vehicles that always stand in the base, unless somebody took them.
  const yard: (Partial<Car> & Spot)[] = [
    { kind: "tank", tag: "tank", x: 348, z: 500, yaw: Math.PI },
    { kind: "tank", tag: "tank", x: 392, z: 500, yaw: Math.PI },
    { kind: "jeep", x: 470, z: 352, yaw: 0 },
    { kind: "jeep", x: 476, z: 352, yaw: 0 },
    { kind: "jeep", x: 424, z: 452, yaw: -Math.PI / 2 },
    { kind: "heli", tag: "heli", x: helipad.x, z: helipad.z, yaw: 0 },
    { kind: "plane", craft: "jet", x: 562, z: 565, yaw: Math.PI / 2 },
  ] as (Partial<Car> & Spot)[];
  let staffed = false,
    looted = false;
  function staff() {
    // The base fills up again after the player has been away.
    const close = p.x > 180 && p.x < 720 && p.z > 180 && p.z < 720;
    if (close && !staffed) {
      staffed = true;
      looted = false;
      broken = false;
      garrison();
      for (const y of yard)
        if (!cars.some((c) => far(c, y) < 4)) make({ ...y });
    } else if (!close && staffed && !inBase(p.x, p.z, -60)) {
      staffed = false;
      for (let i = people.length - 1; i >= 0; i--)
        if (people[i].tag === "guard") people.splice(i, 1);
      for (let i = cars.length - 1; i >= 0; i--)
        if (cars[i] !== car && inBase(cars[i].x, cars[i].z)) cars.splice(i, 1);
    }
    // A job may need the last tank or the helicopter. A lost one is replaced
    // while nobody looks.
    if (staffed)
      for (const y of yard)
        if (
          y.tag &&
          !tagged(y.tag) &&
          far(p, y) > 35 &&
          !cars.some((c) => far(c, y) < 4)
        )
          make({ ...y });
  }

  // Boats and planes wait at their places again once the player was away.
  const docked: (Car | undefined)[] = [];
  function moor() {
    moorings.forEach((m, i) => {
      const d = far(m, p),
        c = docked[i];
      if (!c && d < 240) {
        if (!cars.some((q) => far(q, m) < 4))
          docked[i] = make({
            ...m,
            kind: crafts[m.craft].kind,
            y: crafts[m.craft].kind === "boat" ? sea : 0,
          });
      } else if (c && d > 300) {
        if (c !== car && far(c, m) < 12) remove(cars, c);
        docked[i] = undefined;
      }
    });
  }

  // --- harm ---
  function harm(n: number, from: Spot) {
    if (down || p.hp <= 0) return;
    n *= pain(level);
    const kept = Math.min(p.armour, n * 0.7);
    p.armour -= kept;
    p.hp = Math.max(0, p.hp - (n - kept));
    p.calm = 0;
    fx.push({ type: "hurt", from: { x: from.x, z: from.z } });
    if (p.hp <= 0) lose("out");
  }
  function crime(points: number, at: Spot = p) {
    // The police stay out of a war, and nobody calls them to the own yard.
    if (turf.war || stage()?.own || jail.on) return;
    // Colleagues forgive bumps and stray shots at cars, not hurt people.
    if (onBeat() && points < 9) return;
    law.crime(points, at.x, at.z);
  }
  // Somebody armed on the same side who sees it happen.
  const witness = (q: Person) =>
    people.some(
      (o) =>
        o !== q &&
        !o.mate &&
        o.state !== "down" &&
        (o.role === q.role || o.role === "police") &&
        o.role !== "civil" &&
        // A quiet plan picks its moment, and only those close by see it.
        far(o, q) < (q.tag && hushed() === q.tag ? 14 : 26) &&
        Math.abs(turn(o.yaw, Math.atan2(-(q.x - o.x), -(q.z - o.z)))) < 1.3 &&
        sight(
          { x: o.x, y: o.y + 1.5, z: o.z },
          { x: q.x, y: q.y + 1.2, z: q.z },
        ),
    );
  function knock(
    q: Person,
    n: number,
    mine: boolean,
    vx = 0,
    vz = 0,
    how: How = "loud",
  ) {
    // Nobody hits the own crew, and a car shelters whoever sits in it.
    if (q.state === "down" || q.seat !== undefined || (mine && q.mate)) return;
    // Whoever waits for help in a storm is spared, except by name of the law.
    if (q.tag === "storm" && q !== gale.watchman) return;
    if (q.tag === "rock" && jail.on) {
      if (mine) jail.struck(q);
      return;
    }
    q.hp -= n;
    if (how === "silent" && witness(q)) how = "loud";
    if (mine && how !== "silent" && (how === "loud" || q.hp <= 0)) {
      if (q.role === "civil") crime(9, q);
      else if (q.role === "police") crime(q.hp <= 0 ? 26 : 12, q);
      else if (q.role === "army") alarm();
      else if (q.role === "gang") crime(q.hp <= 0 ? 7 : 2, q);
    }
    if (q.role !== "civil" && q.state === "post") q.state = "fight";
    // Friends of a guard hear a loud blow.
    if (mine && how !== "silent" && q.role === "crew" && q.tag)
      for (const o of people)
        if (o.tag === q.tag && o.state === "post" && far(o, q) < 30)
          o.state = "fight";
    const share = Math.min(1, n / tough[q.role]);
    if (mine && how === "loud" && q.role !== "civil" && !strikes[p.gun])
      skill.grow(shooting, share * 3 + (q.hp > 0 ? 0 : 2));
    if (q.hp > 0) {
      if (q.role === "civil") scare(q);
      if (mine && q.role === "gang") life.hurt(q, share);
      return;
    }
    q.state = "down";
    if (mine && q.role === "gang" && how !== "silent") {
      life.hurt(q, share);
      turf.struck(q);
    }
    if (mine && how === "silent") {
      stats.silent++;
      skill.grow(stealth, 14);
    }
    q.age = 0;
    walk(q, vx * 0.12, vz * 0.12);
    sound("thud", 0, q);
    if (q.role === "civil" || q.guest) return;
    if (mine) stats.out++;
    if (random() < 0.8)
      drops.push({
        x: q.x,
        z: q.z,
        y: q.y,
        kind: random() < 0.6 ? "ammo" : "cash",
        n: 20 + Math.floor(random() * 60),
        age: 0,
      });
  }
  function scare(q: Person, from: Spot = p) {
    if (q.role !== "civil" || q.state === "down" || q.calm) return;
    q.act = undefined;
    q.state = "flee";
    q.age = 0;
    q.yaw = Math.atan2(-(q.x - from.x), -(q.z - from.z)) + (random() - 0.5);
  }
  function wound(c: Car, n: number) {
    if (c.dead) return;
    // Stray fire must not take away the machine that a job is about.
    const wanted = job && job.c.steps.some((s) => s.take === c.tag);
    if (c !== car && c.tag && c.kind !== "car" && wanted) return;
    // The player's own car lasts longer, so that a chase is worth the name.
    c.hp -=
      n *
      (c.kind === "tank"
        ? 0.55
        : (c === car && c.kind !== "heli") || c === friend.car
          ? 0.6
          : 1) *
      (c === car && airborne(c) ? skill.less(flying, 0.08) : 1) *
      shield(c.mods);
    if (c.hp <= 0 && c.burning === undefined) {
      c.burning = airborne(c) ? 0.2 : 2.6;
      sound("flare", 0, c);
      if (c === car) say("Get out! It is going to blow.", 3);
    }
  }
  function blast(
    x: number,
    y: number,
    z: number,
    n: number,
    r: number,
    mine: boolean,
  ) {
    fx.push({ type: "blast", at: { x, y, z }, size: r });
    sound("blast", 0, { x, z });
    const fade = (d: number) => Math.max(0, 1 - d / r);
    for (const q of people.slice()) {
      const d = Math.hypot(q.x - x, q.y + 0.9 - y, q.z - z);
      if (d < r)
        knock(
          q,
          n * fade(d),
          mine,
          ((q.x - x) / (d + 0.5)) * 14,
          ((q.z - z) / (d + 0.5)) * 14,
        );
      else if (d < 45) scare(q, { x, z });
    }
    for (const b of traffic.slice())
      if (Math.hypot(b.x - x, b.z - z) < r) loosen(b);
    for (const c of cars) {
      const d = Math.hypot(c.x - x, c.y + 0.7 - y, c.z - z);
      if (d >= r + 1.5 || c.dead) continue;
      const f = Math.max(0.15, fade(d));
      // Its own shells do little to a tank.
      wound(c, n * f * (mine && c === car && c.kind === "tank" ? 0.2 : 1));
      if (c.kind === "tank" || airborne(c)) continue;
      const push = (9 * f) / Math.max(1, d);
      c.vx += (c.x - x) * push;
      c.vz += (c.z - z) * push;
      c.vy = Math.max(c.vy, 5 * f);
    }
    const d = Math.hypot(p.x - x, p.y + 0.9 - y, p.z - z);
    // Metal shields the driver, armour plates even more.
    const shield = !car ? 1 : car.kind === "tank" ? 0.06 : 0.4;
    if (d < r) harm(n * 0.42 * fade(d) * shield, { x, z });
    if (mine) crime(14, { x, z });
    const s = stage();
    if (s?.blow && far(s.blow, { x, z }) < (s.r ?? 4)) job!.blown = true;
  }
  // A car of the traffic becomes an ordinary car, with nobody in control.
  function loosen(b: RoadUser) {
    traffic = traffic.filter((q) => q !== b);
    const yaw = b.yaw ?? heading(b),
      c = make({ model: b.model, x: b.x, z: b.z, yaw });
    c.vx = -Math.sin(yaw) * b.speed;
    c.vz = -Math.cos(yaw) * b.speed;
    c.crew = 1;
    return c;
  }
  function alarm() {
    if (law.stars < 4 || ringing <= 0) {
      if (ringing <= 0) say("The alarm is on. The whole base knows.", 4);
      sound("alarm");
    }
    ringing = 14;
    law.raise(4, p.x, p.z);
    for (const q of people)
      if (q.role === "army" && q.state === "post") q.state = "fight";
  }

  // --- losing and starting again ---
  const stats = {
    out: 0,
    wrecks: 0,
    silent: 0,
    chain: 0,
    aces: 0,
    heists: 0,
    ghosts: 0,
  };
  function lose(kind: "out" | "caught") {
    if (down) return;
    down = { left: 3.2, kind, stars: law.stars };
    banner = {
      title: kind === "out" ? "Knocked out" : "Arrested",
      line: !job
        ? ""
        : job.shift
          ? "Shift over. " + earned()
          : "“" + job.c.name + "” failed. Go back to the marker to retry.",
      until: time + 4.5,
      bad: true,
    };
    sound("lost");
    if (job) {
      stumble();
      drop();
    }
    const text = banner;
    turf.fell();
    banner = text;
  }
  function revive() {
    const { kind, stars, served } = down!,
      // With four stars it is the island. Two players are never sent there.
      sent = kind === "caught" && stars > 3 && !friend.body;
    if (jail.on) unpack();
    jail.end();
    const spot = kind === "out" ? places.hospital : places.station,
      fee = sent
        ? 0
        : Math.min(
            kind === "out" || served ? 250 : 400,
            Math.floor(p.cash * 0.2),
          );
    down = undefined;
    car = undefined;
    p.cash -= fee;
    Object.assign(p, {
      x: spot.x,
      z: spot.z,
      y: 0,
      vy: 0,
      hp: 100,
      armour: 0,
      canopy: false,
      crouch: false,
      swim: false,
    });
    station.leave();
    if (kind === "caught" && !served) talk.caught();
    if (kind === "caught" && !sent && !served)
      reserve.forEach((n, i) => (reserve[i] = n >> 1));
    law.clear();
    ringing = caught = 0;
    trail = [];
    shells.length = 0;
    ring.reset();
    fire.burning.clear();
    for (let i = people.length - 1; i >= 0; i--)
      if (people[i].role === "police") people.splice(i, 1);
    for (let i = cars.length - 1; i >= 0; i--)
      if (cars[i].driver === "police" || cars[i].driver === "army")
        cars.splice(i, 1);
    life.forgive();
    scan = 0;
    dirty = true;
    if (sent) {
      stash = { guns: [...owned], gun: p.gun };
      owned.clear();
      owned.add(fists);
      p.gun = fists;
      loading = undefined;
      return jail.enter();
    }
    squad.gather();
    say(spot.name + (fee ? " · They kept " + fee + " credits" : ""), 6);
    dirty = true;
  }

  // --- the prison ---
  let stash: { guns: number[]; gun: number } | undefined;
  // Moss looks after whatever the player had.
  function unpack() {
    if (!stash) return;
    owned.clear();
    for (const g of stash.guns) owned.add(g);
    p.gun = stash.gun;
    stash = undefined;
  }
  const jail = prison({
    p,
    dark: () => night > 0.5,
    sight,
    people,
    person: (role, x, z, o) => person(role, x, z, o),
    walk,
    put(to) {
      Object.assign(p, { ...to, y: 0, vy: 0, swim: false, canopy: false });
      scan = 0;
      trail = [];
      field.reset();
    },
    free(way, to) {
      const first = way !== undefined && !broke.has(way);
      unpack();
      dirty = true;
      if (way === undefined) {
        // The rest of the time, for the price of a night in hospital.
        down = { left: 0, kind: "caught", stars: 0, served: true };
        return revive();
      }
      broke.add(way);
      if (to) {
        Object.assign(p, { ...to, y: soil(to), vy: 0, swim: false });
        scan = 0;
        trail = [];
        field.reset();
      }
      squad.gather();
      if (first) p.cash += 750;
      // The alarm of a riot is heard on the coast as well.
      if (way === 2) law.raise(2, p.x, p.z);
      sound("victory");
      banner = {
        title: "Out! " + ways[way].name,
        line:
          broke.size +
          " of 4 ways" +
          (first ? " · +750 credits" : "") +
          " · Moss kept your things",
        until: time + 7,
      };
    },
    say,
    sound: (name, at) => sound(name, 0, at),
  });
  const broke = new Set<number>(
    (saved?.breaks ?? []).filter((i) => ways[i] !== undefined),
  );

  // --- storm nights ---
  const gale = tempest(
    {
      p,
      random,
      car: () => car,
      dark: () => night > 0.5,
      busy: () => busy() || law.stars > 0 || !!film.now || p.x > edge - 60,
      sight,
      people,
      person: (role, x, z, o) => person(role, x, z, o),
      walk,
      free: (x, z) => !blocked(x, z, 0, 0.5),
      inside: () => plotAt(p.x, p.z) >= 0,
      harm,
      crime,
      pay(n) {
        p.cash += n;
        dirty = true;
      },
      say,
      shout(title, line) {
        banner = { title, line, until: time + 7 };
      },
      sound: (name, at) => sound(name, 0, at),
    },
    tills,
    saved?.storm,
  );

  // --- jobs ---
  const paths: Paths = {};
  for (const s of capers.flatMap((c) => c.steps)) {
    const id = s.choose?.id,
      n = id && saved?.paths?.[id];
    if (typeof n === "number" && s.choose!.options[n]) paths[id!] = n;
  }
  const medals = Array.from({ length: done }, (_, i) =>
    // Whoever played before there were medals has bronze, a skipped job none.
    Math.min(
      3,
      Math.floor(
        clamp((Array.isArray(saved?.medals) ? saved.medals[i] : 1) ?? 1, 0, 3),
      ) || 0,
    ),
  );
  // The story job that went wrong during a replay.
  let redo: number | undefined;
  let progress = done,
    // Where the next job goes on after a failed try or a new visit.
    kept = capers[done]?.steps[Number(saved?.step)]?.save
      ? Number(saved!.step)
      : 0,
    // Until when E takes the player straight back to a job that went wrong.
    offer = 0,
    dirty = false,
    job:
      | {
          c: Caper;
          // One of the story, or part of a heist.
          story: boolean;
          heist?: number;
          // Work for one of the player’s own firms, or a shift in a cab with
          // the rides so far, what they paid and where the last one ended.
          firm?: number;
          shift?: { n: number; sum: number; duty?: number };
          // A street race, or a favour for somebody in the street.
          race?: number;
          // A drag race or a drift meet.
          meet?: number;
          favour?: boolean;
          // A story of this odd person.
          stranger?: number;
          // One of the cases at the desk, and how often the answer was wrong.
          file?: number;
          wrong?: number;
          // Roads to close during a chase, and seconds left for a good place.
          roads?: number;
          search?: number;
          // Seconds away from the wheel during a race.
          out?: number;
          // How hot each fire still is.
          heat?: number[];
          step: number;
          left?: number;
          held: number;
          // Whether the player has been close to the car that flees.
          near?: boolean;
          // Too close behind somebody, or too far, in seconds, and the
          // condition of that car at the start.
          close?: number;
          lost?: number;
          had?: number;
          // Seconds since the start, if it began there, and which job of the
          // story is played once more.
          t: number;
          late?: boolean;
          replay?: number;
          got: Set<number>;
          // What is in the bags, whether the guards know, and how many more
          // of them came.
          loot: number;
          loud: boolean;
          more: number;
          blown: boolean;
        }
      | undefined;
  const stage = (): Step | undefined => job && job.c.steps[job.step],
    // A step of a quiet plan that still is one.
    hushed = () => (job && !job.loud ? stage()?.quiet : undefined);
  const tagged = (tag: string) => cars.find((c) => c.tag === tag && !c.dead);
  function enter() {
    const s = stage()!;
    job!.held = job!.more = 0;
    job!.blown = false;
    job!.got.clear();
    // More time for those who want it.
    job!.left = s.limit && s.limit * leisure(level);
    job!.heat = s.douse?.map(() => 1);
    if (s.scene) film.play(s.scene);
    if (s.wreck) job!.roads = onBeat() ? station.calls : 0;
    job!.search = undefined;
    hunters.reopen();
    job!.close = job!.lost = 0;
    for (const w of s.cars ?? []) {
      // Something else may have parked there.
      for (const c of cars.slice())
        if (c !== car && !c.tag && far(c, w) < 4) remove(cars, c);
      if (tagged(w.tag)) continue;
      make({
        kind: w.kind ?? "car",
        craft: w.craft,
        van: w.van,
        livery: w.livery,
        paint: w.paint,
        way: w.way && [...w.way],
        pace: w.pace,
        y: w.y ?? (w.kind === "boat" ? sea : 0),
        model: w.model ?? 0,
        x: w.x,
        z: w.z,
        yaw: w.yaw ?? 0,
        tag: w.tag,
        driver: w.flees ? "flees" : w.way ? "errand" : undefined,
        crew: w.flees || w.way ? 1 : 0,
        hold: w.waits,
        hp: w.craft
          ? crafts[w.craft].hp * 1.4
          : w.van
            ? 700
            : w.flees
              ? 190
              : w.way
                ? 500
                : 260,
      });
    }
    for (const q of s.people ?? [])
      person(q.role, q.x, q.z, {
        tag: q.tag,
        state: "post",
        post: [q, q.to],
        y: q.y ?? 0,
        elite: q.elite,
        calm: q.role === "civil" || undefined,
      });
    for (const q of people)
      if (s.cuff && q.tag === s.cuff && q.role === "civil") q.runs ??= {};
    // Off they go.
    const runs = tagged(s.trail ?? s.beat ?? s.pull ?? "");
    if (runs?.driver === "errand") {
      runs.hold = undefined;
      job!.had = runs.hp;
    }
    job!.near = undefined;
    if (s.pick)
      person("civil", s.pick.x, s.pick.z, {
        tag: s.pick.tag,
        calm: true,
        yaw: Math.atan2(-(p.x - s.pick.x), -(p.z - s.pick.z)),
      });
    if (s.stars) law.raise(s.stars, p.x, p.z);
    if (s.jam) {
      // Without radio only those close by still know where to look.
      law.ease(s.jam);
      law.unseen = patience(s.jam) * 0.4;
      for (const c of cars.slice())
        if (c !== car && /police|army/.test(c.driver ?? "") && far(c, p) > 35)
          remove(cars, c);
    }
    // The lights go out: whoever is not close by loses the player.
    if (s.dark) {
      ringing = 0;
      law.ease(1);
      for (const q of people)
        if (q.role === "army" && q.state === "fight" && far(q, p) > 12) {
          q.state = "post";
          q.post ??= [{ x: q.x, z: q.z }];
          q.notice = q.aim = 0;
        }
    }
    if (s.say) say(s.say, 7);
  }
  const fresh = (
    c: Caper,
    story: boolean,
    heist?: number,
    more: Partial<
      Pick<
        NonNullable<typeof job>,
        | "firm"
        | "shift"
        | "race"
        | "meet"
        | "favour"
        | "replay"
        | "stranger"
        | "file"
      >
    > = {},
  ) => {
    job = {
      c,
      story,
      heist,
      ...more,
      step: story ? kept : 0,
      t: 0,
      late: story && kept > 0,
      held: 0,
      got: new Set(),
      loot: 0,
      loud: false,
      more: 0,
      blown: false,
    };
    banner = {
      title: c.name,
      line:
        story && kept
          ? "Go on: " + c.steps[kept].text
          : c.from + ": " + c.brief,
      until: time + 6.5,
    };
    offer = 0;
    redo = undefined;
    sound("call");
    enter();
    // Friends help whoever has to try again.
    if (story && tries && p.armour < 50) {
      p.armour = 50;
      say(c.from + ": Take this vest. It will go better this time.", 6);
    }
  };
  const begin = () => fresh(capers[progress], true);
  // Clears what a job brought along.
  function drop() {
    if (!job) return;
    const tags = job.c.steps.flatMap((s) => [
      ...(s.cars ?? []).map((c) => c.tag),
      ...(s.people ?? []).map((q) => q.tag),
      ...(s.pick ? [s.pick.tag] : []),
      ...(s.wave ? [s.wave.tag] : []),
      ...(s.bails ? [s.bails] : []),
    ]);
    job = undefined;
    derby.end();
    meet.end();
    hunters.reopen();
    for (const c of cars) if (c.tag === "duty") c.tag = undefined;
    film.next(true);
    for (let i = people.length - 1; i >= 0; i--)
      if (tags.includes(people[i].tag ?? "")) people.splice(i, 1);
    for (let i = cars.length - 1; i >= 0; i--)
      if (tags.includes(cars[i].tag ?? "")) {
        if (cars[i] === car || cars[i] === car?.load) cars[i].tag = undefined;
        else cars.splice(i, 1);
      }
  }
  function fail(why: string) {
    if (!job) return;
    if (job.shift?.n) return clockOff();
    banner = {
      title: "Job failed",
      line:
        why +
        (job.story || job.heist !== undefined || job.firm !== undefined
          ? " Go back to the marker to retry."
          : ""),
      until: time + 5,
      bad: true,
    };
    sound("lost");
    stumble();
    drop();
  }
  // A shift ends without shame, whatever the reason.
  const earned = () => {
    const { n, sum, duty } = job!.shift!,
      unit = duty === undefined ? ["ride", "rides"] : duties[duty].unit;
    return n + " " + unit[n === 1 ? 0 : 1] + " · " + sum + " credits";
  };
  function clockOff() {
    const { n, duty } = job!.shift!;
    tallied(n, duty);
    banner = {
      title: "Shift over",
      line: earned(),
      until: time + 6,
    };
    sound("level");
    dirty = true;
    drop();
  }
  // Nobody has to stay with a job that does not work out.
  let tries = 0;
  function stumble() {
    if (job?.replay !== undefined) {
      redo = job.replay;
      offer = time + 24;
    }
    if (!job?.story) return;
    offer = time + 24;
    if (++tries === 3)
      say("Tired of this one? The menu lets you skip the job.", 7);
  }
  function advance() {
    const { c, heist, firm, shift } = job!,
      { door, alight } = c.steps[job!.step];
    if (alight && car) {
      const side = { x: Math.cos(car.yaw), z: -Math.sin(car.yaw) };
      person("civil", car.x + side.x * 1.9, car.z + side.z * 1.9, {
        dir: side,
      });
      sound("gate", 0, car);
    }
    if (door) {
      opened.add(door);
      scan = 0;
      sound("gate", 0, doors[door]);
    }
    if (shift && job!.step === c.steps.length - 1) {
      // The better the cab looks, the better the tip.
      const pay = Math.round(
          c.pay *
            clamp((car?.hp ?? 200) / 200, 0.5, 1.1) *
            (shift.duty === 2 ? station.bonus() : 1),
        ),
        next =
          shift.duty === undefined
            ? booking(p, random, ++shift.n)
            : onDuty(shift.duty, ++shift.n);
      p.cash += pay;
      shift.sum += pay;
      tallied(shift.n, shift.duty);
      week.add("call");
      if (shift.duty === 2) station.earn(1);
      sound("pickup");
      say(
        "+" +
          pay +
          " credits. " +
          (shift.duty === undefined
            ? "Somebody else needs a cab."
            : "Here comes the next call."),
        5,
      );
      dirty = true;
      job!.c = {
        ...c,
        pay: next.pay,
        steps: [...c.steps, ...next.steps],
      };
    }
    do job!.step++;
    while (stage() && !goes(stage()!, paths));
    if (stage()) {
      sound("gate");
      if (job!.race !== undefined) split();
      enter();
      if (stage()!.save && job!.story) {
        kept = job!.step;
        dirty = true;
      }
      return;
    }
    dirty = true;
    sound("win");
    if (job!.race === undefined && !job!.favour) week.add("job");
    if (heist !== undefined) return score(heist);
    if (job!.race !== undefined) return finish(job!.race);
    if (job!.stranger !== undefined) {
      odd.finish(job!.stranger);
      squad.earn(3);
      return drop();
    }
    if (job!.file !== undefined) {
      const { file, wrong = 0 } = job!;
      drop();
      return station.close(file!, wrong);
    }
    if (job!.favour) {
      p.cash += c.pay;
      squad.earn(2);
      say("“Thank you!” +" + c.pay + " credits.", 5);
      return drop();
    }
    if (firm !== undefined) {
      p.cash += c.pay;
      squad.earn(6);
      estate.finish(firm);
      banner = {
        title: "Job done",
        line: "+" + c.pay + " credits · The firm earns more from now on.",
        until: time + 7,
      };
      return drop();
    }
    const which = job!.replay ?? progress,
      medal = job!.late ? 1 : grade(job!.t, par(c, paths)),
      better = medal > (medals[which] ?? 0),
      won =
        prizes[medal] +
        " · " +
        Math.floor(job!.t / 60) +
        ":" +
        String(Math.floor(job!.t % 60)).padStart(2, "0");
    medals[which] = Math.max(medals[which] ?? 0, medal);
    if (job!.replay !== undefined) {
      const pay = Math.round(c.pay / 4);
      p.cash += pay;
      banner = {
        title: c.name + " · " + won,
        line:
          "+" +
          pay.toLocaleString("en-US") +
          " credits" +
          (better ? " · Your best so far." : "") +
          (which === capers.length - 1 ? " · " + ending(paths) : ""),
        until: time + 8,
      };
      return drop();
    }
    p.cash += c.pay;
    squad.earn(10);
    progress = Math.min(capers.length, progress + 1);
    tries = kept = offer = 0;
    banner = {
      title:
        progress === capers.length
          ? "The end · " + won
          : progress === first
            ? "The prototype is home · " + won
            : "Job done · " + won,
      line:
        "+" +
        c.pay.toLocaleString("en-US") +
        " credits" +
        (progress === capers.length
          ? " · " + ending(paths)
          : " · Next: " + capers[progress].name),
      until: time + 8,
    };
    drop();
    if (progress === invited && !scored)
      say("Moss: I have a bigger idea. Meet me at the planning table.", 8);
  }

  // --- heists ---
  // Moss trusts the player with the big ones after three jobs.
  const invited = 3,
    opened = new Set<Door>(),
    film = projector();
  let scored = clamp(Math.floor(Number(saved?.heists)) || 0, 0, count),
    // How the next one goes, and which one it is once all are done.
    plan = { quiet: true, crew: [] as number[] },
    again = 0;
  const target = () => (scored < count ? stageOf(scored).heist : again),
    // The next part at the table, while there is one.
    part = () => (scored < count ? stageOf(scored).part : 2);
  function score(i: number) {
    const h = heists[i],
      done = scored % 3 === 2 && scored < count,
      whole = job!.loot || h.loot,
      final = part() === 2,
      pay = final
        ? Math.round(share(whole, plan.crew) * (scored < count ? 1 : 0.5))
        : job!.c.pay;
    p.cash += pay;
    squad.earn(final ? 25 : 8);
    if (final) {
      stats.heists++;
      robbed = h.name;
      if (plan.quiet && !job!.loud) stats.ghosts++;
    }
    if (scored < count) scored++;
    banner = {
      title: final ? h.name + ": done" : "Ready",
      line:
        "+" +
        pay.toLocaleString("en-US") +
        " credits" +
        (final && plan.crew.length
          ? " after the crew’s share"
          : !final
            ? " · Back to the planning table."
            : "") +
        (done && scored < count
          ? " · Next: " + heists[stageOf(scored).heist].name
          : scored === count && done
            ? " · Nobody ever saw a week like this."
            : ""),
      until: time + 8,
    };
    drop();
  }
  const atTable = () =>
    !job &&
    !car &&
    !down &&
    !turf.war &&
    progress >= invited &&
    p.y < 1 &&
    far(p, table) < 3.2;
  // The rows of the plan while somebody stands at the table with it.
  function planning() {
    if (!atTable() || part() < 2 || law.stars) return;
    const h = heists[target()];
    return [
      ...(scored < count
        ? []
        : [{ name: h.name, note: "Change", on: false, line: h.line }]),
      {
        name: plan.quiet ? "Quiet" : "Loud",
        note: "Change",
        on: false,
        line: plan.quiet
          ? "The back way, from behind, without shots."
          : "In at the front. More police, more noise.",
      },
      ...helpers.map((q, i) => ({
        name: q.name + " · " + q.role,
        note: plan.crew.includes(i) ? "In" : Math.round(q.cut * 100) + " %",
        on: plan.crew.includes(i),
        line: q.line,
      })),
    ];
  }
  function choose(i: number) {
    const own =
      asked() ??
      handy.rows() ??
      tuner.rows() ??
      (planning() ? undefined : desk());
    if (own) return own[i]?.run();
    const rows = planning();
    if (!rows?.[i]) return;
    if (scored >= count && i-- === 0) again = (again + 1) % heists.length;
    else if (i === 0) plan.quiet = !plan.quiet;
    else {
      const k = i - 1;
      plan.crew = plan.crew.includes(k)
        ? plan.crew.filter((n) => n !== k)
        : [...plan.crew, k];
    }
    sound("gate");
  }
  function strike() {
    const i = target(),
      h = heists[i],
      k = part();
    if (k < 2) return fresh(h.prep[k], false, i);
    if (plan.crew.includes(2)) {
      p.armour = 100;
      for (const g of owned)
        if (g && weapons[g].mag) reserve[g] += weapons[g].mag;
    }
    fresh(
      {
        name: h.name,
        from: "Moss",
        brief: brief(plan),
        at: table,
        pay: 0,
        steps: h.steps(plan),
      },
      false,
      i,
    );
  }
  // The guards know: from here on it is loud, whatever the plan was.
  function blown() {
    if (!job || job.loud) return;
    job.loud = true;
    law.raise(3, p.x, p.z);
    sound("alarm");
    say("They know! Forget quiet and finish it.", 5);
  }

  // Where the current step sends the player.
  // A fighter gets no light beam, only a dot on the map.
  function goal(): (Spot & { r: number; plain?: boolean }) | undefined {
    const s = stage();
    if (!s) {
      if (jail.on) return jail.goal;
      const gate = road.next();
      if (gate) return { x: gate.x, z: gate.z, r: 5.5 };
      if (land.goal) return land.goal;
      if (mark && !turf.war) return { ...mark, r: 5 };
      const { order } = turf;
      if (order) return order.at && { ...order.at, r: 2.6, plain: !!turf.war };
      const next = capers[progress];
      return next
        ? { ...next.at, r: 2.6 }
        : scored < count
          ? { ...table, r: 2.6 }
          : undefined;
    }
    const r = s.r ?? 4;
    if (s.near) return { ...s.near, r };
    if (s.snap) return { ...s.snap, r, plain: true };
    if (s.choose || s.accuse) return;
    if (s.clues) {
      const left = s.clues.filter((_, i) => !job!.got.has(i));
      return left.length
        ? { ...left.reduce((a, b) => (far(b, p) < far(a, p) ? b : a)), r: 1.4 }
        : undefined;
    }
    if (s.cuff) {
      const q = people.find((q) => q.tag === s.cuff);
      return q && { x: q.x, z: q.z, r, plain: true };
    }
    if (s.pull && (!s.car || car?.tag === s.car)) {
      const c = tagged(s.pull);
      return c && { x: c.x, z: c.z, r, plain: true };
    }
    if (s.trail) {
      const c = tagged(s.trail);
      return c && { x: c.x, z: c.z, r, plain: true };
    }
    if (s.blow) return { ...s.blow, r };
    if (s.hook && car?.tag === s.car) {
      const c = tagged(s.hook);
      return c && { x: c.x, z: c.z, r };
    }
    if (s.drop) return { ...s.drop.at, r: s.drop.r };
    if (s.go) return { ...s.go, r };
    if (s.douse) {
      const left = s.douse.filter((_, i) => job!.heat![i] > 0);
      return left.length
        ? { ...left.reduce((a, b) => (far(b, p) < far(a, p) ? b : a)), r: 3 }
        : undefined;
    }
    if (s.car && car?.tag !== s.car) {
      const c = tagged(s.car);
      return c && { x: c.x, z: c.z, r };
    }
    if (s.pick) return { x: s.pick.x, z: s.pick.z, r: 9 };
    if (s.model !== undefined) {
      const list = cars.filter((c) => c.model === s.model && !c.dead);
      return {
        ...[...list, works.rank[1]].reduce((a, b) =>
          far(b, p) < far(a, p) ? b : a,
        ),
        r,
      };
    }
    if (s.bring) return { ...s.bring, r };
    if (s.take || s.wreck) {
      const list = cars.filter((c) => c.tag === (s.take ?? s.wreck) && !c.dead);
      if (!list.length) {
        const y = yard.find((y) => y.tag === s.take);
        return y && { x: y.x, z: y.z, r };
      }
      const c = list.reduce((a, b) => (far(b, p) < far(a, p) ? b : a));
      return { x: c.x, z: c.z, r };
    }
    if (s.fight) {
      const q = people.find((q) => q.tag === s.fight && q.state !== "down");
      return q && { x: q.x, z: q.z, r };
    }
    if (s.grab) {
      const left = s.grab.filter((_, i) => !job!.got.has(i));
      if (!left.length) return;
      const q = left.reduce((a, b) => (far(b, p) < far(a, p) ? b : a));
      return { ...q, r: s.r ?? 2.2 };
    }
  }
  function work(dt: number) {
    if (!job || down) return;
    const s = stage()!,
      quiet = hushed();
    if (
      quiet &&
      (law.stars > 1 ||
        people.some((q) => q.tag === quiet && q.state === "fight"))
    )
      blown();
    // A heist brings as many police as its plan says, not more.
    if (job.heist !== undefined)
      law.ease(
        job.c.steps
          .slice(0, job.step + 1)
          .reduce((n, q) => Math.max(n, q.stars ?? 0), job.loud ? 3 : 1),
      );
    if (job.left !== undefined && (job.left -= dt) <= 0)
      return fail("Time is up.");
    if (s.car && !tagged(s.car) && !(s.car === "tank" || s.car === "heli"))
      return fail("The car is a wreck.");
    if ((s.car === "tank" || s.car === "heli") && !tagged(s.car) && !staffed)
      return fail("The vehicle is a wreck.");
    if (s.take && s.take !== "tank" && s.take !== "heli" && !tagged(s.take))
      return fail("The car is a wreck.");
    if (job.meet !== undefined) {
      job.out = car ? 0 : (job.out ?? 0) + dt;
      if (job.out > 8) return fail("You left your car.");
      const end = meet.step(dt, car);
      if (end === "left") return fail("The crowd is somewhere else.");
      return end && judge(job.meet, end === "won");
    }
    job.t += dt;
    if (s.choose || s.accuse) return;
    if (s.clues) {
      if (job.got.size === s.clues.length && !film.now) advance();
      return;
    }
    if (s.cuff) {
      const q = people.find((q) => q.tag === s.cuff);
      if (!q) return fail("They got away.");
      job.lost = far(q, p) > 150 ? job.lost! + dt : 0;
      if (job.lost > 9) return fail("They got away.");
      return;
    }
    if (s.pull) {
      const c = tagged(s.pull);
      if (!c) return fail("The car is a wreck.");
      const d = far(c, p);
      job.held = car && d < 24 ? job.held + dt : Math.max(0, job.held - dt / 2);
      job.lost = d > 330 ? job.lost! + dt : 0;
      if (job.lost > 5) return fail("They are out of sight.");
      if (job.held > 5) c.there = true;
      if (c.there && Math.abs(c.v.speed) < 1.5) {
        c.driver = undefined;
        c.tag = undefined;
        c.crew = 0;
        say(
          [
            "“Was that too fast? It felt slow.” The ticket is written.",
            "“I am late for my driving test.” The ticket is written.",
            "“The pedal is new.” The ticket is written.",
          ][c.id % 3],
          4,
        );
        return advance();
      }
      return;
    }
    if (s.trail || s.beat) {
      const c = tagged((s.trail ?? s.beat)!),
        d = c ? far(c, p) : 0;
      if (!c) return fail("The car is a wreck.");
      if (s.beat && c.there)
        return fail(
          (s.beat === "kestrel" ? "Kestrel was" : "The other car was") +
            " there first.",
        );
      if (s.trail) {
        if (c.there) return advance();
        job.close = d < 15 ? job.close! + dt : Math.max(0, job.close! - dt);
        job.lost = d > 150 ? job.lost! + dt : 0;
        if (job.close > 2.2 || c.hp < job.had! - 15)
          return fail("They noticed you.");
        if (job.lost > 5) return fail("They are out of sight.");
        if (d < 22 && job.close > 0.6 && !job.near) {
          job.near = true;
          say("Too close! Fall back.", 2);
        }
        if (d > 30) job.near = undefined;
      }
    }
    if (s.snap) {
      const q = chest(),
        d = { x: s.snap.x - q.x, y: 1.3 - q.y, z: s.snap.z - q.z },
        l = Math.hypot(d.x, d.y, d.z) || 1,
        look = toward(p.yaw, p.pitch),
        on =
          p.aiming &&
          l < (s.r ?? 50) &&
          (d.x * look.x + d.y * look.y + d.z * look.z) / l > 0.985 &&
          sight(q, { ...s.snap, y: 1.3 });
      job.held = on ? job.held + dt : 0;
      if (job.held < 1.5) return;
      sound("loaded");
      return advance();
    }
    const mine = !s.car || car?.tag === s.car;
    if (
      s.go &&
      mine &&
      (job.race === undefined || (car && !derby.red)) &&
      far(p, s.go) < (s.r ?? 4) &&
      (s.deck === undefined || Math.abs(p.y - s.deck) < 1)
    )
      return advance();
    if (s.out && !inBase(p.x, p.z, -5)) return advance();
    if (s.take && car?.tag === s.take) return advance();
    if (
      s.bring &&
      mine &&
      car &&
      far(p, s.bring) < (s.r ?? 4) &&
      Math.abs(car.v.speed) < 2.5 &&
      (car.kind !== "heli" || car.y < ground(p.x, p.z, car.y + 1) + 0.6) &&
      (!s.high || car.y > 200)
    )
      return advance();
    if (s.lose && !law.stars) return advance();
    if (s.douse && job.heat!.every((n) => n <= 0)) return advance();
    if (job.race !== undefined) {
      job.out = car ? 0 : (job.out ?? 0) + dt;
      if (job.out > 12) return fail("You left the race.");
      if (derby.step(dt)) return fail("Everybody else went home.");
      if (!derby.red && !shade.id && car) shade.start("race" + job.race, car);
    }
    if (
      s.model !== undefined &&
      car?.kind === "car" &&
      !car.van &&
      !car.livery &&
      car.model === s.model
    )
      return advance();
    if (s.pick) {
      const q = people.find((q) => q.tag === s.pick!.tag);
      if (!q) return fail("Nobody waits here any more.");
      // Two wheels have no room for a passenger with luggage.
      const stop =
        car?.kind === "car" &&
        car.model !== 2 &&
        car.model !== 3 &&
        q.state !== "down" &&
        far(q, car) < 14 &&
        Math.abs(car.v.speed) < 1.5;
      q.goal = stop ? { x: car!.x, z: car!.z } : undefined;
      if (stop && gapTo(car!, q.x, q.z) < 0.9) {
        remove(people, q);
        sound("gate", 0, car!);
        return advance();
      }
    }
    // The goods of a heist must not burn or sink.
    if (s.hook || s.drop) {
      const c = tagged(s.hook ?? s.drop!.tag);
      if (!c) return fail("The van is gone.");
      if (s.hook && car?.load === c) return advance();
      if (
        s.drop &&
        !c.hung &&
        far(c, s.drop.at) < s.drop.r &&
        c.y < ground(c.x, c.z, c.y + 0.3) + 0.3
      )
        return advance();
    }
    if (s.blow) {
      if (job.blown) return advance();
      // There is always one more to try with.
      if (![sticky, grenade, rocket].some((g) => owned.has(g) && reserve[g])) {
        if (!shells.length) {
          owned.add(sticky);
          reserve[sticky] = 2;
          p.gun = sticky;
        }
      }
    }
    const { wave } = s;
    if (
      wave &&
      job.more < wave.most &&
      job.held > (job.more + 0.4) * wave.every
    ) {
      const q = wave.at[job.more++ % wave.at.length];
      person("crew", q.x, q.z, { tag: wave.tag, elite: job.more % 3 === 0 });
    }
    if (s.hold && mine && (!s.near || (!car && far(p, s.near) < (s.r ?? 4)))) {
      job.held += dt;
      if (job.held >= s.hold) return advance();
    }
    if (s.wreck) {
      const c = cars.find((c) => c.tag === s.wreck);
      // On a burst tyre nobody gets far from a patrol car.
      if (c && onBeat()) {
        job.close = c.flat && far(c, p) < 11 ? job.close! + dt : 0;
        if (job.search !== undefined) {
          if (hunters.close(c)) {
            job.search = undefined;
            say("Radio: The road ahead is closed.", 3);
          } else if ((job.search -= dt) <= 0) {
            job.search = undefined;
            job.roads!++;
            say("Radio: No good place. Try again on a straight road.", 3);
          }
        }
      }
      if (!c || c.dead || c.hp <= 60 || job.close! > 1.6) {
        if (c) {
          const side = [1.8, -1.8].find((d) => !blocked(c.x + d, c.z, 0, 0.4));
          const out =
            s.bails || !c.dead
              ? person("civil", c.x + (side ?? 1.8), c.z)
              : undefined;
          if (!c.dead) {
            c.driver = undefined;
            c.tag = undefined;
            c.crew = 0;
          }
          if (s.bails)
            Object.assign(out!, {
              tag: s.bails,
              calm: true,
              runs: { off: true },
            });
          else if (out) scare(out);
        }
        return advance();
      }
      if (c.hold && (far(c, p) < (car ? 62 : 16) || c.hp < 185)) {
        c.hold = undefined;
        sound("gate", 0, c);
        say("There it goes!", 3);
      }
      if (!c.hold && far(c, p) < 140) job.near = true;
      if (job.near && far(c, p) > 330) return fail("They got away.");
    }
    if (s.fight && !people.some((q) => q.tag === s.fight && q.state !== "down"))
      return advance();
    if (s.grab) {
      s.grab.forEach((q, i) => {
        if (job!.got.has(i) || car || far(p, q) > (s.r ?? 2.2)) return;
        job!.got.add(i);
        sound("pickup");
        job!.loot += s.worth ?? 0;
        say(
          job!.got.size +
            " of " +
            s.grab!.length +
            (s.worth
              ? " · " + job!.loot.toLocaleString("en-US") + " in the bags"
              : ""),
          3,
        );
      });
      if (job.got.size === s.grab.length) advance();
    }
  }

  // --- shooting ---
  // First thing on a line. Fences stop nothing.
  function cast(o: Point, d: Point, most: number, self?: Car) {
    let best = most,
      block: Block | undefined,
      body: Person | undefined,
      metal: Car | undefined,
      user: RoadUser | undefined;
    for (const b of near) {
      if ((b as { look?: string }).look === "fence") continue;
      const t = slab(o, d, b, best);
      if (t !== undefined && t < best) {
        best = t;
        block = b;
      }
    }
    if (o.x > edge - 200 && p.x > edge - 200) {
      // Over the hills in steps, then closer in on the spot.
      const over = (t: number) => {
          const x = o.x + d.x * t,
            z = o.z + d.z * t;
          return o.y + d.y * t - (x > edge ? hill(x, z) : 0);
        },
        reach = Math.min(best, 260);
      for (let t = 3; t < reach + 3; t += 3)
        if (over(t) < 0) {
          let a = t - 3,
            b = t;
          for (let i = 0; i < 6; i++) {
            const m = (a + b) / 2;
            if (over(m) < 0) b = m;
            else a = m;
          }
          if (b < best) {
            best = b;
            block = undefined;
          }
          break;
        }
    } else if (d.y < 0) {
      let t = -o.y / d.y;
      // West of the coast road it goes on down to the sand or the water.
      if (o.x + d.x * t < sand) {
        const low = Math.max(sea, bed(o.x + d.x * t, o.z + d.z * t));
        t = (low - o.y) / d.y;
      }
      if (t < best) {
        best = Math.max(0, t);
        block = undefined;
      }
    }
    for (const q of people) {
      if (q.state === "down" || q.mate) continue;
      const t = slab(
        o,
        d,
        { x: q.x, z: q.z, w: 0.62, d: 0.62, h: 1.8, base: q.y },
        best,
      );
      if (t !== undefined && t < best) {
        best = t;
        body = q;
        block = undefined;
      }
    }
    for (const c of cars) {
      if (c === self) continue;
      const t = slab(o, d, box(c), best);
      if (t !== undefined && t < best) {
        best = t;
        metal = c;
        body = block = undefined;
      }
    }
    for (const b of traffic) {
      const t = slab(o, d, b, best);
      if (t !== undefined && t < best) {
        best = t;
        user = b;
        metal = body = block = undefined;
      }
    }
    return {
      far: best,
      block,
      body,
      car: metal,
      user,
      open: best >= most,
      at: {
        x: o.x + d.x * best,
        y: o.y + d.y * best,
        z: o.z + d.z * best,
      },
    };
  }
  const toward = (yaw: number, pitch: number) => ({
    x: -Math.sin(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * Math.cos(pitch),
  });
  // Where the player's shots go. The view sets it from the crosshair.
  let sightLine: { from: Point; dir: Point } | undefined;
  function hush(r: number, at: Spot = p) {
    for (const q of people) if (far(q, at) < r) scare(q, at);
    // Shots inside the base are heard.
    if (r > 12 && inBase(p.x, p.z, -25)) alarm();
    // So are shots close to people who guard something.
    if (r > 12)
      for (const q of people)
        if (q.role === "crew" && q.state === "post" && far(q, p) < r * 0.7)
          q.state = "fight";
  }
  function bullet(from: Point, dir: Point, n: number, gun: number, self = car) {
    const hit = cast(from, dir, 160, self);
    fx.push({ type: "trace", from, to: hit.at, mine: true });
    if (hit.body) {
      const high = hit.at.y - hit.body.y > 1.5,
        n2 = n * (high ? 2.2 : 1),
        // A silenced shot that ends it is never heard.
        quiet = muted(gun) && n2 >= hit.body.hp && hit.body.state !== "fight";
      knock(
        hit.body,
        n2,
        true,
        dir.x * 9,
        dir.z * 9,
        quiet ? "silent" : "loud",
      );
      fx.push({ type: "spark", at: hit.at, dir, soft: true });
      sound(high ? "head" : "hit", gun, hit.at);
      hits = time;
    } else if (hit.car) {
      wound(hit.car, n * 0.5);
      // Low hits find a tyre now and then.
      if (hit.at.y < hit.car.y + 0.6 && random() < 0.4) hunters.burst(hit.car);
      fx.push({ type: "spark", at: hit.at, dir });
      sound("ping", gun, hit.at);
      if (hit.car.driver === "police") crime(8);
      hits = time;
    } else if (hit.user) {
      wound(loosen(hit.user), n * 0.5);
      crime(7);
    } else if (!hit.open)
      fx.push({ type: "spark", at: hit.at, dir, block: hit.block });
  }
  let hits = -9;
  const muted = (id: number) =>
    kit.has(silencer) && extras[0].fits.includes(id);
  // Guns that reuse the voice of another one.
  const voice = (id: number) => (id === twins ? 0 : id === minigun ? 5 : id);
  function shoot() {
    if (cool > 0 || loading !== undefined || down || p.swim) return;
    if (!car && (ring.roll || ring.grab)) return;
    const line = sightLine ?? {
      from: { ...chest(), y: p.y + eye },
      dir: toward(p.yaw, p.pitch),
    };
    // Find what the crosshair covers, then shoot there from the body.
    const seen = cast(line.from, line.dir, 180, car);
    if (car?.kind === "tank") {
      const from = {
          x: car.x - Math.sin(car.turret) * 4.4,
          y: 2.15,
          z: car.z - Math.cos(car.turret) * 4.4,
        },
        pitch = clamp(
          Math.atan2(seen.at.y - from.y, Math.max(4, far(seen.at, from))),
          -0.12,
          0.42,
        );
      launch(from, toward(car.turret, pitch), 85, "rocket", true);
      cool = 1.7;
      sound("shot", rocket);
      hush(60);
      return;
    }
    if (car?.craft === "cargo") return;
    if (car?.craft === "jet") {
      sky.strike();
      cool = 0.9;
      return;
    }
    if (car && airborne(car)) {
      const s = Math.sin(car.yaw),
        k = Math.cos(car.yaw),
        from = { x: car.x - s * 3.4, y: car.y + 0.9, z: car.z - k * 3.4 },
        d = {
          x: seen.at.x - from.x,
          y: seen.at.y - from.y,
          z: seen.at.z - from.z,
        },
        l = Math.hypot(d.x, d.y, d.z) || 1;
      bullet(from, { x: d.x / l, y: d.y / l, z: d.z / l }, 34, 5);
      cool = 0.09;
      sound("shot", 5);
      hush(45);
      return;
    }
    // Drivers use their short guns only.
    const id = armed(),
      gun = weapons[id];
    if (strikes[id]) return ring.strike(id);
    // The barrels have to turn first.
    if (id === minigun && spin < 0.45) return;
    if (id === grenade || id === rocket || id === sticky) {
      if (reserve[id] < 1) return void sound("tick");
      if (id === sticky && fire.waiting >= most)
        return void say("Set the others off first.", 2);
      reserve[id]--;
      const from = chest();
      from.y += 0.25;
      const d = {
          x: seen.at.x - from.x,
          y: seen.at.y - from.y,
          z: seen.at.z - from.z,
        },
        l = Math.hypot(d.x, d.y, d.z) || 1;
      if (id !== rocket) {
        // Bombs fly flat to what the crosshair covers, grenades in a bow.
        const bomb = id === sticky,
          v = bomb ? 17 : clamp(l * 0.75, 7, 19);
        launch(
          from,
          {
            x: d.x / l,
            y: d.y / l + (bomb ? Math.min(0.5, (5.5 * l) / v ** 2) : 0.34),
            z: d.z / l,
          },
          v,
          bomb ? "sticky" : "grenade",
          true,
        );
      } else {
        launch(
          from,
          { x: d.x / l, y: d.y / l, z: d.z / l },
          48,
          "rocket",
          true,
        );
        sound("shot", rocket);
        hush(60);
      }
      cool = gun.interval;
      fx.push({ type: "kick", gun: id });
      return;
    }
    if (mag[id] < 1) return reload(id);
    mag[id]--;
    cool = gun.interval;
    const from = chest(),
      d = {
        x: seen.at.x - from.x,
        y: seen.at.y - from.y,
        z: seen.at.z - from.z,
      },
      l = Math.hypot(d.x, d.y, d.z) || 1,
      wide =
        gun.spread *
        (p.aiming ? 0.3 : car ? 1.8 : 1) *
        (id === 2 ? 0.6 : 1) *
        skill.less(shooting, 0.08) *
        (kit.has(laser) && extras[laser].fits.includes(id) ? 0.55 : 1);
    if (id === flamer) {
      fire.flame(from, { x: d.x / l, y: d.y / l, z: d.z / l });
      sound("shot", id);
      hush(16);
      return;
    }
    for (let i = 0; i < gun.pellets; i++) {
      const dir = {
          x: d.x / l + (random() - 0.5) * 2 * wide,
          y: d.y / l + (random() - 0.5) * 2 * wide,
          z: d.z / l + (random() - 0.5) * 2 * wide,
        },
        k = Math.hypot(dir.x, dir.y, dir.z);
      bullet(
        from,
        { x: dir.x / k, y: dir.y / k, z: dir.z / k },
        gun.damage,
        id,
      );
    }
    left = !left;
    sound(muted(id) ? "hush" : "shot", voice(id));
    fx.push({ type: "kick", gun: id });
    if (muted(id)) return hush(7);
    hush(38);
    // Shooting in the street brings the police, even without a victim.
    if (
      !turf.war &&
      people.some(
        (q) => q.role !== "crew" && q.role !== "gang" && far(q, p) < 60,
      )
    )
      if (!turf.war && !onBeat()) law.noise(p.x, p.z);
  }
  function launch(
    from: Point,
    d: Point,
    v: number,
    kind: Shell["kind"],
    mine: boolean,
  ) {
    shells.push({
      ...from,
      vx: d.x * v,
      vy: d.y * v,
      vz: d.z * v,
      kind,
      fuse: kind === "grenade" ? 2.1 : 4,
      mine,
    });
  }
  function reload(id = p.gun) {
    if (loading !== undefined || !weapons[id].mag || mag[id] >= room(id))
      return;
    if (id && reserve[id] < 1) {
      sound("tick");
      say("No rounds left for the " + weapons[id].name, 2);
      cool = 0.4;
      return;
    }
    loading = (id === 2 ? 1.5 : weapons[id].load) * skill.less(shooting, 0.05);
    sound("reload", voice(id));
  }
  function fly(dt: number) {
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i],
        v = Math.hypot(s.vx, s.vy, s.vz),
        go = v * dt;
      s.fuse -= dt;
      if (s.stuck) {
        if (s.fuse <= 0) {
          shells.splice(i, 1);
          blast(s.x, s.y, s.z, 340, 7.5, s.mine);
        }
        continue;
      }
      if (s.kind !== "rocket") s.vy -= 11 * dt;
      sky.guide(s, dt);
      if (s.prey === null && !s.mine) s.fuse -= dt * 1.5;
      const d = { x: s.vx / v, y: s.vy / v, z: s.vz / v },
        hit = v > 0.01 ? cast(s, d, go, car) : undefined;
      if (hit && !hit.open) {
        if (s.kind === "rocket") s.fuse = 0;
        else if (s.kind === "sticky")
          fire.stick(s, hit.body ?? hit.car ?? hit.user);
        else if (
          (!hit.block && !hit.body && !hit.car && !hit.user) ||
          (hit.block && tall(hit.block) < s.y + 0.1)
        ) {
          s.vy = Math.abs(s.vy) * 0.34;
          s.vx *= 0.55;
          s.vz *= 0.55;
          if (s.vy < 0.6) s.vy = 0;
        } else {
          s.vx *= -0.3;
          s.vz *= -0.3;
        }
        Object.assign(s, {
          x: hit.at.x - d.x * 0.05,
          y: hit.at.y - d.y * 0.05,
          z: hit.at.z - d.z * 0.05,
        });
      } else
        Object.assign(s, {
          x: s.x + s.vx * dt,
          y: Math.max(bed(s.x, s.z) + 0.06, s.y + s.vy * dt),
          z: s.z + s.vz * dt,
        });
      if (s.fuse > 0) continue;
      shells.splice(i, 1);
      blast(
        s.x,
        s.y,
        s.z,
        s.kind !== "rocket" ? 300 : s.prey === undefined || s.mine ? 420 : 190,
        7.5,
        s.mine,
      );
    }
  }

  // --- people ---
  function streets() {
    // Walkers use the pavements left and right of each road.
    const most = few ? 7 : 12;
    if (people.filter((q) => q.role === "civil").length >= most) return;
    if (p.x > edge + 60) {
      // Only the main street of the town has a pavement.
      const x = p.x + (random() < 0.5 ? -1 : 1) * (30 + random() * 40),
        z = random() < 0.5 ? -7.4 : 7.4;
      if (
        Math.abs(x - 1545) < 105 &&
        far({ x, z }, p) < 95 &&
        !blocked(x, z, soil({ x, z }))
      )
        person("civil", x, z, { dir: { x: random() < 0.5 ? -1 : 1, z: 0 } });
      return;
    }
    const vertical = random() < 0.5,
      side = random() < 0.5 ? -1 : 1,
      axis =
        (Math.round((vertical ? p.x : p.z) / 100) + Math.floor(random() * 2)) *
          100 +
        side * 11,
      along =
        (vertical ? p.z : p.x) +
        (random() < 0.5 ? -1 : 1) * (38 + random() * 34),
      x = vertical ? axis : along,
      z = vertical ? along : axis;
    if (
      far({ x, z }, p) < 30 ||
      far({ x, z }, p) > 95 ||
      Math.abs(axis) < 20 ||
      inBase(x, z, 9) ||
      x < sand ||
      x > edge ||
      blocked(x, z, 0)
    )
      return;
    const s = random() < 0.5 ? -1 : 1;
    person("civil", x, z, {
      dir: { x: vertical ? 0 : s, z: vertical ? s : 0 },
    });
  }
  // The point a pursuer on foot should walk to.
  function hunt(q: Person): Spot {
    const y = q.y + 1.1,
      from = { x: q.x, y, z: q.z };
    if (sight(from, { ...chest(), y })) return p;
    // Guards know their building.
    const known = q.role === "crew" && field.way(q);
    if (known) return known;
    for (let i = trail.length - 1; i >= 0; i--)
      if (sight(from, { ...trail[i], y })) return trail[i];
    return law.last;
  }
  // Ways to the player on foot.
  let bins = new Bins<Block>([], p),
    parked: Block[] = [];
  const stair = (b: Block) => (b as { look?: string }).look === "step",
    // The height of the ground at a place next to one at the height `y`.
    foothold = (x: number, z: number, y: number) => {
      const list = bins.at(x, z);
      let h = bed(x, z);
      for (const b of list)
        if (
          tall(b) > h &&
          tall(b) <= y + 0.5 &&
          Math.abs(b.x - x) < b.w / 2 + 0.2 &&
          Math.abs(b.z - z) < b.d / 2 + 0.2
        )
          h = tall(b);
      if (Math.abs(h - y) > 0.55 || (h < sea && wet(x, z))) return;
      for (const b of list)
        if (
          tall(b) > h + 0.42 &&
          (b.base ?? 0) < h + 1.7 &&
          Math.abs(b.x - x) < b.w / 2 + (stair(b) ? 0 : 0.42) &&
          Math.abs(b.z - z) < b.d / 2 + (stair(b) ? 0 : 0.42)
        )
          return;
      return h;
    };
  const field = new Field(
    (x, z, y, x0, z0) => {
      const h = foothold(x, z, y);
      if (
        h !== undefined ||
        !(bins.at(x, z).some(stair) || bins.at(x0, z0).some(stair))
      )
        return h;
      // Steep stairs, one step after the other.
      let at: number | undefined = y;
      for (let i = 1; i <= 7 && at !== undefined; i++)
        at = foothold(x0 + ((x - x0) * i) / 7, z0 + ((z - z0) * i) / 7, at);
      return at;
    },
    () => {
      // Parked cars stand in the way like walls do.
      parked = cars
        .filter((c) => c !== car && !c.driver && Math.abs(c.v.speed) < 0.5)
        .map((c) => {
          const { w, d } = size(c),
            s = Math.abs(Math.sin(c.yaw)),
            k = Math.abs(Math.cos(c.yaw));
          return {
            x: c.x,
            z: c.z,
            w: w * k + d * s,
            d: w * s + d * k,
            h: 1.5,
            base: c.y,
          };
        });
      bins = new Bins([...near, ...parked], p);
    },
  );
  function crowd(dt: number) {
    field.step(dt, p);
    const quick = car && car.kind !== "heli" ? Math.abs(car.v.speed) : 0;
    // A shot can end a job, which takes several people away at once.
    for (const q of people.slice()) {
      if (
        !people.includes(q) ||
        q.guest ||
        (jail.on && q.tag === "rock") ||
        q.tag === "storm"
      )
        continue;
      const d = far(q, p);
      q.age += dt;
      q.cool -= dt;
      if (q.seat !== undefined) {
        if (car) squad.ride(q, car, dt);
        continue;
      }
      if (ring.grab?.q === q && q.state !== "down") continue;
      if (q.state === "down") {
        q.speed = 0;
        if (q.role === "civil" && q.age > 7) {
          // Civilians get up again and run.
          q.hp = tough.civil;
          q.state = "walk";
          q.age = 0;
          scare(q);
        } else if (!q.mate && (q.age > 24 || (q.age > 9 && d > 60)))
          remove(people, q);
        continue;
      }
      let want = 0,
        go: Spot | undefined;
      if (q.role === "civil") {
        if (d > 115 && !q.calm) {
          remove(people, q);
          continue;
        }
        // Jump out of the way of a car that comes closer.
        if (quick > 6 && d < 15 && car && (!q.calm || q.runs)) {
          const s = -Math.sin(car.yaw),
            k = -Math.cos(car.yaw),
            ahead = (q.x - car.x) * s + (q.z - car.z) * k,
            aside = (q.x - car.x) * k - (q.z - car.z) * s;
          if (ahead > 0 && Math.abs(aside) < 2.4) {
            const m = aside < 0 ? -1 : 1;
            walk(q, k * m * 4.6 * dt, -s * m * 4.6 * dt);
            q.speed = 4.6;
            q.phase += dt * 11;
            q.yaw = Math.atan2(-k * m, s * m);
            continue;
          }
        }
        if ((q.awe ?? 0) > 0 && q.state === "walk") {
          q.awe! -= dt;
          q.speed = 0;
          q.yaw +=
            turn(q.yaw, Math.atan2(q.x - p.x, q.z - p.z)) * Math.min(1, dt * 6);
          continue;
        }
        if (q.runs) ({ go, want } = dash(q, p, dt, random));
        else if (q.state === "flee") {
          want = 5;
          go = { x: q.x - Math.sin(q.yaw) * 9, z: q.z - Math.cos(q.yaw) * 9 };
          if (q.age > 8) {
            q.state = "walk";
            q.dir ??= { x: 1, z: 0 };
          }
        } else if (q.goal) {
          want = 2.6;
          go = q.goal;
        } else if (q.dir) {
          want = 1.25;
          go = { x: q.x + q.dir.x * 9, z: q.z + q.dir.z * 9 };
        }
      } else if (q.role === "gang") {
        ({ go, want } = (q.mate ? squad : life).act(q, d, dt));
        if (!people.includes(q)) continue;
      } else if (q.state === "post") {
        guard(q, d, dt);
        const next = q.post?.[1] && q.post[q.leg % 2]!;
        if (next) {
          if (far(q, next) < 1) q.leg++;
          want = 1.15;
          go = next;
        }
      } else {
        ({ go, want } = battle(q, d, dt));
        if (d > 130 && q.tag !== "guard" && !job) {
          remove(people, q);
          continue;
        }
      }
      let moved = 0;
      if (go && want) {
        const dx = go.x - q.x,
          dz = go.z - q.z,
          l = Math.hypot(dx, dz);
        if (l > 0.3) {
          const face = Math.atan2(-dx, -dz);
          if (q.state !== "fight" || want > 3)
            q.yaw += turn(q.yaw, face) * Math.min(1, dt * 7);
          moved = walk(q, (dx / l) * want * dt, (dz / l) * want * dt);
          if (moved < want * dt * 0.3 && q.role !== "civil") {
            // Slide along a wall for as long as that leads closer.
            const step = want * dt;
            if (Math.abs(dx) > 0.12) moved = walk(q, clamp(dx, -step, step), 0);
            if (moved < step * 0.3 && Math.abs(dz) > 0.12)
              moved = walk(q, 0, clamp(dz, -step, step));
          }
          if (moved < want * dt * 0.3) {
            // Step round whatever is in the way.
            const s = q.id % 2 ? 1 : -1;
            moved = walk(
              q,
              (-dz / l) * s * want * dt,
              (dx / l) * s * want * dt,
            );
            if (moved < want * dt * 0.3 && q.state === "flee")
              q.yaw += dt * 5 * s;
            if (moved < want * dt * 0.3 && q.dir && q.state === "walk")
              q.dir = { x: -q.dir.x, z: -q.dir.z };
          }
        }
      }
      // Stairs, terraces and the slope of the beach.
      if (d < 90 && (moved || q.y))
        q.y += (ground(q.x, q.z, q.y + 0.1) - q.y) * Math.min(1, dt * 12);
      q.speed += (moved / Math.max(dt, 1e-3) - q.speed) * Math.min(1, dt * 9);
      q.phase += q.speed * dt * (q.speed > 2.4 ? 2.3 : 3.1);
    }
  }
  // Whether a guard at a post notices the player.
  function guard(q: Person, d: number, dt: number) {
    const hostile = q.role === "crew",
      away = Math.atan2(-(p.x - q.x), -(p.z - q.z)),
      ahead = Math.abs(turn(q.yaw, away)) < 1.05,
      cover = car?.kind === "jeep",
      sharp =
        (hostile ? 20 : 32) *
        (p.crouch && !car ? 0.5 : 1) *
        (stage()?.dark ? 0.6 : 1) *
        (law.stars ? 1.2 : 1),
      reach = cover ? 7 : ahead ? sharp : p.crouch ? 1.5 : 6.5;
    const inside = hostile || inBase(p.x, p.z, 13.5);
    if (
      inside &&
      d < reach &&
      p.y < 40 &&
      sight({ x: q.x, y: q.y + 1.6, z: q.z }, chest())
    ) {
      // A quiet plan leaves a moment to step back.
      q.notice +=
        dt *
        (d < 9 ? 3.5 : 1.35) *
        skill.less(stealth, 0.07) *
        (hushed() === q.tag && q.tag ? 0.45 : 1);
      q.yaw += turn(q.yaw, away) * Math.min(1, dt * 3);
      if (q.notice > 1) {
        if (hostile) {
          for (const o of people)
            if (o.tag === q.tag && o.state === "post") o.state = "fight";
        } else alarm();
        q.state = "fight";
      }
    } else q.notice = Math.max(0, q.notice - dt * 0.4);
    if (!q.post?.[1] && !q.notice)
      q.yaw += turn(q.yaw, Math.sin(time * 0.35 + q.id) * 1.4) * dt;
  }
  function battle(
    q: Person,
    d: number,
    dt: number,
  ): { go?: Spot; want: number } {
    const calm =
      q.role !== "crew" && !law.stars && (q.role !== "army" || ringing <= 0);
    if (calm || down) {
      q.aim = 0;
      if (q.tag === "guard" && calm) q.state = "post";
      else if (d > 45 && q.role === "police") q.age = 0;
      return { want: 0 };
    }
    const me = { x: q.x, y: q.y + 1.4, z: q.z },
      visible = d < 75 && sight(me, chest());
    // A crew also shoots at whoever comes along with the player. The police
    // and the army only know the second player.
    const other =
      (q.role === "crew" || law.stars > 1) &&
      [
        ...(q.role === "crew" ? squad.mates : []),
        ...(friend.body ? [friend.body] : []),
      ].find(
        (o) =>
          o.seat === undefined &&
          o.state !== "down" &&
          far(o, q) < Math.min(34, visible ? d * 0.8 : 34) &&
          sight(me, { x: o.x, y: o.y + 1.2, z: o.z }),
      );
    if (other) {
      q.yaw +=
        turn(q.yaw, Math.atan2(-(other.x - q.x), -(other.z - q.z))) *
        Math.min(1, dt * 8);
      q.aim = Math.min(1, q.aim + dt * 2.5);
      if (q.cool <= 0 && q.aim > 0.95) {
        q.cool = (0.5 + random() * 0.9) * turns();
        volley(me, other, 11);
      }
      return { want: 0 };
    }
    if (visible && q.role !== "crew") seen = true;
    // At one star the police want to talk, not to shoot.
    const armed = q.role !== "police" || law.stars >= 2,
      reach = q.role === "army" || q.elite ? 48 : 36;
    const face = Math.atan2(-(p.x - q.x), -(p.z - q.z));
    if (visible && armed && d < reach) {
      q.yaw += turn(q.yaw, face) * Math.min(1, dt * 8);
      q.aim = Math.min(1, q.aim + dt * 2.5);
      if (q.cool <= 0 && q.aim > 0.95) {
        const rifle = q.role === "army" || q.elite;
        q.cool = rifle ? 0.2 + random() * 0.5 : 0.5 + random() * 0.9;
        if (q.role === "crew") q.cool *= turns();
        fireAt(me, d, rifle ? 7 : 6, rifle ? 1 : 0);
      }
      const near = q.role === "army" ? 13 : 9;
      if (d > near + 9) return { go: p, want: 2.6 };
      // Move sideways a little to stay a hard target.
      const s = Math.sin(time * 0.7 + q.id * 2.1);
      return Math.abs(s) > 0.5
        ? {
            go: {
              x: q.x + Math.cos(face) * Math.sign(s) * 4,
              z: q.z - Math.sin(face) * Math.sign(s) * 4,
            },
            want: 1.6,
          }
        : { want: 0 };
    }
    q.aim = Math.max(0, q.aim - dt * 2);
    if (q.role === "crew" && d > 60) return { want: 0 };
    if (q.role === "police" && d < 1.9 && visible) {
      q.yaw += turn(q.yaw, face) * Math.min(1, dt * 8);
      return { want: 0 };
    }
    return { go: visible ? p : hunt(q), want: 4.7 };
  }
  // Crews and gangs take turns: two may fire freely, more of them wait longer.
  function turns() {
    let n = 0;
    for (const q of people)
      if (
        q.state === "fight" &&
        (q.role === "crew" || (q.role === "gang" && q.mad)) &&
        far(q, p) < 45
      )
        n++;
    return Math.max(1, n / 2);
  }
  function fireAt(from: Point, d: number, n: number, gun: number) {
    const v = car ? Math.hypot(car.v.speed, car.vy) : p.speed,
      chance = clamp(
        0.66 - d / 85 - v * 0.03 - (p.crouch ? 0.08 : 0),
        0.05,
        0.6,
      ),
      hit = random() < chance * (car ? 1 : ring.shelter(from)),
      to = chest();
    if (!hit) {
      to.x += (random() - 0.5) * 3;
      to.y += (random() - 0.3) * 1.6;
      to.z += (random() - 0.5) * 3;
    }
    fx.push({ type: "trace", from, to, mine: false });
    sound("shot", gun, from);
    if (!hit) return;
    if (car) {
      wound(car, n * 0.8);
      if (car.kind === "tank") return;
      if (law.stars > 3 && random() < 0.05) hunters.burst(car);
      n *= 0.35;
    }
    harm(n, from);
  }

  // One stranger shoots at another.
  function volley(from: Point, foe: Person, n: number) {
    const d = Math.hypot(foe.x - from.x, foe.z - from.z),
      hit = random() < clamp(0.5 - d / 80, 0.08, 0.45),
      to = {
        x: foe.x + (hit ? 0 : (random() - 0.5) * 3),
        y: foe.y + 1.1 + (hit ? 0 : (random() - 0.3) * 1.4),
        z: foe.z + (hit ? 0 : (random() - 0.5) * 3),
      };
    fx.push({ type: "trace", from, to, mine: false });
    sound("shot", 0, from);
    for (const q of people) if (far(q, from) < 24) scare(q, from);
    if (hit)
      knock(
        foe,
        n,
        false,
        ((to.x - from.x) / (d + 0.1)) * 6,
        ((to.z - from.z) / (d + 0.1)) * 6,
      );
  }

  // --- cars ---
  // The ground under a car. Far away nobody checks for piers.
  const rise = (x: number, z: number) => lift(x, z) || road.lift(x, z);
  const under = (c: Car) =>
    far(c, p) < 100
      ? c.x < sand || c.x > edge
        ? rise(c.x, c.z) || ground(c.x, c.z, c.y + 0.05)
        : rise(c.x, c.z)
      : c.x > edge
        ? hill(c.x, c.z)
        : c.tag && c.y > 0
          ? c.y
          : 0;
  // Cars do not float.
  function drown(c: Car) {
    if (c.dead || c.y > sea - 0.55 || bed(c.x, c.z) > sea - 0.55) return;
    const inside = c === car;
    c.dead = true;
    c.driver = c.burning = undefined;
    c.crew = 0;
    c.idle = 34;
    c.v.speed = 0;
    sound("splash", 0, c);
    if (inside) {
      leave(true);
      p.swim = true;
      say("The car is gone. Swim to the shore.", 4);
    }
  }
  // A car that one of the two players drives.
  const either = (c: Car | undefined) => !!c && (c === car || c === friend.car);
  // Buildings and other things that stop a car, without cars.
  const around = (c: Car, r = 9) => {
    const close = (b: Block) =>
      Math.abs(b.x - c.x) < b.w / 2 + r && Math.abs(b.z - c.z) < b.d / 2 + r;
    // Whoever is on a ramp already does not run into it.
    return c.y < 0.25
      ? [
          ...solid.filter(close),
          ...sides.filter(close),
          ...road.sides(c).filter(close),
        ]
      : solid.filter(close);
  };
  function bump(c: Car) {
    // Pushes whatever a moving car runs into.
    const v = Math.abs(c.v.speed);
    if (v < 1) return;
    const { d } = size(c),
      reach = d / 2 + 2.6,
      s = -Math.sin(c.yaw) * Math.sign(c.v.speed),
      k = -Math.cos(c.yaw) * Math.sign(c.v.speed);
    // Something in the air only meets what flies at the same height.
    const level = (y: number) => Math.abs(y - c.y) < 2.4;
    for (const b of traffic.slice())
      if (
        level(0) &&
        Math.hypot(b.x - c.x, b.z - c.z) < reach + 2 &&
        touches(c, b)
      )
        loosen(b);
    for (const o of cars) {
      if (
        o === c ||
        !level(o.y) ||
        Math.hypot(o.x - c.x, o.z - c.z) > reach + 2
      )
        continue;
      if (!touches(c, box(o))) continue;
      const nx = o.x - c.x,
        nz = o.z - c.z,
        l = Math.hypot(nx, nz) || 1,
        on = (s * nx + k * nz) / l;
      if (on < 0.15) continue;
      const heavy = c.kind === "tank",
        still = o.kind === "tank" || airborne(o),
        rel = Math.max(0, v - (o.vx * s + o.vz * k)) * on;
      if (rel < 0.4) continue;
      if (!still) {
        o.vx += s * rel * 0.8 + (nx / l) * rel * 0.25;
        o.vz += k * rel * 0.8 + (nz / l) * rel * 0.25;
        o.v.speed *= 0.6;
      }
      if (heavy) wound(o, rel * 40);
      else {
        c.v.speed *= still ? 0 : 1 - 0.32 * on;
        if (rel > 5) {
          // One hard ram should not cost a third of the player's car.
          // Racers bump all the time and only fear bullets.
          if (o.driver !== "races") wound(o, rel * (either(o) ? 2.2 : 4.4));
          if (c.driver !== "races") wound(c, rel * 1.8);
          if (either(c) && o.driver === "police") crime(6);
        }
        if (o === car && rel > 7) harm(rel * 0.35, c);
      }
      if (rel > 3 && (either(c) || either(o))) {
        sound("thud", 1, o);
        fx.push({
          type: "spark",
          at: { x: c.x + s * (d / 2), y: c.y + 0.6, z: c.z + k * (d / 2) },
          dir: { x: s, y: 0, z: k },
        });
      }
    }
    if (v < 3) return;
    for (const q of people) {
      if (q.state === "down" || !level(q.y) || gapTo(c, q.x, q.z) > 0.25)
        continue;
      if (either(c)) knock(q, v * 11, true, s * v, k * v);
      else if (q.role === "civil" && v > 5)
        knock(q, v * 8, false, s * v, k * v);
    }
    if (c !== car && !car && v > 4 && level(p.y) && gapTo(c, p.x, p.z) < 0.25) {
      harm(v * 1.5, c);
      walk(p, s * 1.4, k * 1.4);
      c.v.speed *= 0.3;
    }
  }
  const touches = (c: Car, b: Block) => {
    const { w, d } = size(c),
      s = Math.sin(c.yaw),
      k = Math.cos(c.yaw),
      x = b.x - c.x,
      z = b.z - c.z,
      wide = w * Math.abs(k) + d * Math.abs(s),
      long = d * Math.abs(k) + w * Math.abs(s);
    return (
      Math.abs(x) * 2 < wide + b.w &&
      Math.abs(z) * 2 < long + b.d &&
      Math.abs(x * k - z * s) * 2 < w + b.w * Math.abs(k) + b.d * Math.abs(s) &&
      Math.abs(x * s + z * k) * 2 < d + b.w * Math.abs(s) + b.d * Math.abs(k)
    );
  };
  // Lies on the hill it stands on, and works harder on the way up.
  function slope(c: Car, dt: number) {
    if (c.x < edge) {
      if (c.roll) c.roll = c.climb = 0;
      return;
    }
    const g = lean(c.x, c.z),
      s = Math.sin(c.yaw),
      k = Math.cos(c.yaw),
      up = -g.x * s - g.z * k,
      side = g.x * k - g.z * s,
      fly = c.y > hill(c.x, c.z) + 0.3,
      ease = Math.min(1, dt * (fly ? 3 : 11));
    c.tilt =
      (c.tilt ?? 0) +
      ((fly
        ? clamp(Math.atan2(c.vy, Math.max(8, Math.abs(c.v.speed))), -0.5, 0.5)
        : Math.atan(up)) -
        (c.tilt ?? 0)) *
        ease;
    c.roll =
      (c.roll ?? 0) + ((fly ? 0 : Math.atan(side)) - (c.roll ?? 0)) * ease;
    if (fly || Math.abs(c.v.speed) < 0.5) return;
    c.v.speed -= clamp(up, -0.9, 0.9) * 7.5 * dt;
    // So does water in the street, the more of it the faster.
    const deep = c.y < 0.6 ? gale.under(c.x, c.z) : 0;
    if (deep) c.v.speed *= Math.exp(-dt * deep * Math.abs(c.v.speed) * 0.16);
    // Grass and mud take speed, less from an off-roader or a bike.
    if (c === car && Math.abs(c.v.speed) > 9 && shoulder(c.x, c.z, 12) > 1.5)
      c.v.speed *= Math.exp(
        -dt *
          (c.kind === "jeep" || c.model === 1 || c.model === 2 ? 0.12 : 0.4),
      );
  }
  // Rolls and slides on after a knock.
  function slide(c: Car, dt: number) {
    if (c.hung || airborne(c) || c.kind === "boat") return;
    const floor = under(c);
    if (c.x > edge && c.vy <= 0 && c.y < floor + 0.6) {
      // On a hill it follows the ground, and leaves it where that falls away
      // faster than anything falls.
      const next = c.y + (c.climb ?? 0) * dt - 15 * dt * dt;
      if (next > floor + 0.05 && (c.climb ?? 0) > 1) {
        c.vy = c.climb! - 15 * dt;
        c.y = next;
        c.climb = 0;
      } else {
        c.climb = clamp((floor - c.y) / Math.max(dt, 1e-3), -14, 14);
        c.y = floor;
        c.vy = 0;
      }
    } else if (c.y > floor + 0.12 || c.vy > 0) {
      c.vy -= 15 * dt;
      // Water brakes the fall.
      if (c.y < sea) c.vy = Math.max(c.vy, -1.1);
      c.y = Math.max(floor, c.y + c.vy * dt);
      if (c.y === floor) c.vy = 0;
    } else c.y = floor;
    if (c.x < sand || c.x > edge) drown(c);
    slope(c, dt);
    const v = Math.hypot(c.vx, c.vz);
    if (v < 0.15) {
      c.vx = c.vz = 0;
      return;
    }
    const list = around(c),
      try_ = (dx: number, dz: number) => {
        const next = { x: c.x + dx, z: c.z + dz, yaw: c.yaw };
        if (obstructed(next, c.model, list)) return false;
        c.x = next.x;
        c.z = next.z;
        return true;
      };
    if (!try_(c.vx * dt, 0)) c.vx *= -0.25;
    if (!try_(0, c.vz * dt)) c.vz *= -0.25;
    const side = c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw),
      next = c.yaw - side * dt * 0.09;
    if (!obstructed({ x: c.x, z: c.z, yaw: next }, c.model, list)) c.yaw = next;
    const keep = Math.exp(-dt * 1.7) * Math.max(0, 1 - (dt * 2) / v);
    c.vx *= keep;
    c.vz *= keep;
  }
  function crush(c: Car, dt: number, forward: number, right: number) {
    const goal = forward * (forward < 0 ? 5 : 12.5);
    c.v.speed += clamp(goal - c.v.speed, -9 * dt, 5 * dt);
    const next = {
        yaw: c.yaw - right * 0.95 * dt,
        x: c.x,
        z: c.z,
      },
      // The SUV's outline is narrower than the tank.
      list = around(c).map((b) => ({ ...b, w: b.w + 0.9, d: b.d + 0.9 }));
    if (!obstructed(next, 1, list)) c.yaw = next.yaw;
    for (const [dx, dz] of [
      [-Math.sin(c.yaw), 0],
      [0, -Math.cos(c.yaw)],
    ]) {
      const to = {
        x: c.x + dx * c.v.speed * dt,
        z: c.z + dz * c.v.speed * dt,
        yaw: c.yaw,
      };
      if (!obstructed(to, 1, list)) {
        c.x = to.x;
        c.z = to.z;
      } else c.v.speed *= 1 - Math.min(1, dt * 3) * Math.abs(dx + dz);
    }
    c.v.spin -= (c.v.speed * dt) / 0.35;
  }
  function hover(c: Car, dt: number, input: Input) {
    const s = Math.sin(c.yaw),
      k = Math.cos(c.yaw),
      floor = ground(c.x, c.z, c.y),
      up = c.y > floor + 0.4;
    // The nose follows the view.
    if (up) c.yaw += turn(c.yaw, input.yaw) * Math.min(1, dt * 2.2);
    const f = up ? input.forward * 30 : 0,
      r = up ? input.right * 14 : 0,
      goal = {
        x: -s * f + k * r,
        z: -k * f - s * r,
        y: input.up ? 13 : input.down ? -9 : 0,
      };
    c.vx += clamp(goal.x - c.vx, -11 * dt, 11 * dt);
    c.vz += clamp(goal.z - c.vz, -11 * dt, 11 * dt);
    c.vy += clamp(goal.y - c.vy, -12 * dt, 12 * dt);
    c.v.pitch +=
      (-input.forward * (up ? 0.24 : 0) - c.v.pitch) * Math.min(1, dt * 3);
    c.v.lean +=
      (-input.right * (up ? 0.26 : 0) - c.v.lean) * Math.min(1, dt * 3);
    c.v.speed = Math.hypot(c.vx, c.vz);
    for (const [dx, dz] of [
      [c.vx * dt, 0],
      [0, c.vz * dt],
    ])
      if (!blocked(c.x + dx, c.z + dz, c.y, 2.2, 3.2)) {
        c.x += dx;
        c.z += dz;
      } else {
        const v = Math.abs(dx + dz) / dt;
        if (v > 7) {
          wound(c, v * 5);
          sound("thud", 1, c);
        }
        if (dx) c.vx *= -0.4;
        else c.vz *= -0.4;
      }
    c.y = Math.min(top, c.y + c.vy * dt);
    const base = Math.max(sea - 0.2, ground(c.x, c.z, c.y));
    if (c.y <= base && base < bed(c.x, c.z) + 9 && base === sea - 0.2) {
      // The sea swallows it.
      wound(c, 900);
      c.y = base;
      c.vy = 0;
    } else if (c.y <= base) {
      if (c.vy < -10) wound(c, -c.vy * 9);
      c.y = base;
      c.vy = Math.max(0, c.vy);
      c.vx *= 0.9;
      c.vz *= 0.9;
    }
    c.v.spin += dt * 34;
  }
  // Drives by itself, to the player or away along the roads.
  function pilot(c: Car, dt: number) {
    const flees = c.driver === "flees",
      d = far(c, p),
      v = c.v;
    if (c.kind === "heli") return circle(c, d, dt);
    if (c.kind === "plane") return sky.dogfight(c, dt);
    if (c.kind === "boat") return sky.escort(c, dt);
    // Part of a roadblock: it stays where it is.
    if (c.hold) return;
    if (c.driver === "gang") return ride(c, dt);
    if (c.driver === "errand") return errand(c, dt);
    if (c.driver === "races")
      return meet.now ? meet.pilot(c, dt) : derby.pilot(c, dt, job?.step ?? 0);
    c.think -= dt;
    const target = flees ? c.path.at(-1) : law.stars && !down ? p : undefined;
    if (flees && (c.path.length < 2 || !target)) {
      // Somewhere else, away from the player.
      const i = Math.round(c.x / 100),
        j = Math.round(c.z / 100),
        s = c.x > p.x ? 1 : -1,
        t = c.z > p.z ? 1 : -1,
        way = [
          { x: (i + s * 5) * 100, z: (j + t) * 100 },
          { x: (i + s) * 100, z: (j + t * 5) * 100 },
        ][random() < 0.5 ? 0 : 1];
      c.path = roadPath(ahead(c), {
        x: clamp(way.x, coast, 700),
        z: clamp(way.z, -700, 700),
      });
    }
    const clear =
      !flees &&
      d < 62 &&
      sight({ x: c.x, y: c.y + 1.2, z: c.z }, { ...chest(), y: soil(p) + 1.2 });
    if (clear && !flees && law.stars) seen = true;
    if (!flees && c.think <= 0) {
      c.think = 0.8 + random() * 0.5;
      const from = c.path[0] && far(c, c.path[0]) < 45 ? c.path[0] : c;
      c.path = target ? roadPath(from, seen ? p : law.last) : [];
      if (from === c) skip(c);
    }
    while (c.path.length && far(c, c.path[0]) < 11 + Math.abs(v.speed) * 0.35)
      c.path.shift();
    let way: Spot | undefined = clear
      ? p
      : (((flees && hunters.gap(c)) || undefined) ??
        (c.path[0] && lane(c, c.path[0])));
    if (!way && target && !flees) way = seen ? p : law.last;
    // Officers get out next to somebody on foot.
    const stop =
      !flees && (!car || (Math.abs(car.v.speed) < 3 && d < 15)) && up() < 3;
    if (!flees && c.crew && stop && clear && d < (car ? 12 : 24)) {
      if (Math.abs(v.speed) < 3) {
        c.wait += dt;
        if (c.wait > 0.25) {
          const s = Math.sin(c.yaw),
            k = Math.cos(c.yaw);
          for (let i = 0; i < c.crew; i++) {
            const m = i % 2 ? 1 : -1;
            const on = Math.floor(i / 2) * 1.4;
            person(
              c.driver as Role,
              c.x + k * m * 1.7 + s * on,
              c.z - s * m * 1.7 + k * on,
              { yaw: c.yaw, ...(c.van ? { elite: true, hp: 150 } : {}) },
            );
          }
          c.crew = 0;
        }
      }
      way = undefined;
    }
    if (!flees && !c.crew) way = undefined;
    const l = way ? far(c, way) : 0,
      slot = clear && !flees && way ? hunters.slot(c) : undefined;
    follow(
      c,
      slot?.way ?? way,
      slot
        ? slot.limit
        : clear
          ? car
            ? Math.max(9, Math.abs(car.v.speed) + 9)
            : 13
          : l < 34 && c.path.length > 1
            ? 11
            : flees
              ? 17
              : 17 + law.stars * 2.5,
      dt,
    );
    // Officers lean out of the window during a chase.
    if (!flees && c.crew && clear && law.stars >= 3 && d < 34) {
      c.idle -= dt;
      if (c.idle <= 0) {
        c.idle = 0.55 + random() * 0.9;
        fireAt({ x: c.x, y: c.y + 1.4, z: c.z }, d + 18, 5, 0);
      }
    }
  }
  // Routes start at the next junction ahead, which saves turning round.
  const ahead = (c: Car): Spot => ({
    x: c.x - Math.sin(c.yaw) * 45,
    z: c.z - Math.cos(c.yaw) * 45,
  });
  // The right-hand side of the road on the way to a junction, like the rest of
  // the traffic.
  function lane(c: Car, q: Spot): Spot {
    const dx = q.x - c.x,
      dz = q.z - c.z;
    if (Math.hypot(dx, dz) < 14) return q;
    return Math.abs(dx) > Math.abs(dz)
      ? { x: q.x, z: q.z + Math.sign(dx) * keep }
      : { x: q.x - Math.sign(dz) * keep, z: q.z };
  }
  // Forgets a first junction that lies behind. Only a car that is already on
  // the road to the second one may do so, or it cuts across the block.
  function skip(c: Car) {
    const [a, b] = c.path;
    if (!b) return;
    const l = far(a, b) || 1,
      x = (b.x - a.x) / l,
      z = (b.z - a.z) / l,
      along = (c.x - a.x) * x + (c.z - a.z) * z,
      aside = Math.abs((c.x - a.x) * z - (c.z - a.z) * x);
    if (along > 0 && aside < 9) c.path.shift();
  }
  // Gang cars drive to their goal, where everybody gets out.
  function ride(c: Car, dt: number) {
    const goal = c.prey ? p : c.goal!,
      left = far(c, goal);
    c.wait += dt;
    c.think -= dt;
    if (c.think <= 0) {
      c.think = 1.4;
      c.path = roadPath(
        c.path[0] && far(c, c.path[0]) < 45 ? c.path[0] : ahead(c),
        goal,
      );
      skip(c);
    }
    while (c.path.length && far(c, c.path[0]) < 11 + c.v.speed * 0.35)
      c.path.shift();
    const there = left < 24 || (!c.path.length && left < 60) || c.wait > 32;
    follow(
      c,
      there ? undefined : c.path[0] ? lane(c, c.path[0]) : goal,
      17,
      dt,
    );
    if (there && Math.abs(c.v.speed) < 2) life.unload(c);
  }
  // Steers towards a spot, or stops without one.
  function follow(c: Car, way: Spot | undefined, limit: number, dt: number) {
    const v = c.v;
    let throttle = 0,
      steer = 0,
      brake = !way;
    if (way) {
      const off = turn(c.yaw, Math.atan2(-(way.x - c.x), -(way.z - c.z)));
      steer = clamp(-off * 2.4, -1, 1);
      const goal = Math.abs(off) > 0.9 ? 6 : Math.min(limit, c.flat ? 9 : 32);
      throttle = v.speed < goal ? 1 : 0;
      brake = v.speed > goal + 3;
      // Whoever only pushes something along is stuck as well.
      if (Math.abs(v.speed) < 2 && !brake) c.stuck += dt;
      else c.stuck = Math.max(0, c.stuck - dt * 2);
      if (c.stuck > 1.1) {
        c.back = 1.2;
        c.stuck = 0;
      }
      if (c.back > 0) {
        c.back -= dt;
        throttle = -0.8;
        steer = -steer;
        brake = false;
      }
    }
    drive(
      c,
      c.model,
      v,
      throttle,
      steer,
      brake,
      0,
      dt,
      around(c),
      false,
      false,
      false,
      true,
    );
  }
  // From crossing to crossing, whoever is watching.
  function errand(c: Car, dt: number) {
    if (!c.path.length && c.way?.length) {
      const next = c.way.shift()!;
      c.path = roadPath(c.path.at(-1) ?? ahead(c), next);
      skip(c);
      if (!c.path.length) c.path = [next];
    }
    while (
      c.path.length > (c.way?.length ? 0 : 1) &&
      far(c, c.path[0]) < 11 + Math.abs(c.v.speed) * 0.35
    )
      c.path.shift();
    const next = c.path[0];
    if (!next) return;
    c.there ||= !c.way?.length && c.path.length < 2 && far(c, next) < 16;
    if (c.there) return follow(c, undefined, 0, dt);
    const wide = Math.abs(next.x - c.x) > Math.abs(next.z - c.z),
      to = lane(c, next),
      left = far(c, next),
      pace = c.pace ?? 14,
      // Aims at the lane a little ahead, so it does not cut across.
      reach = Math.min(left, 12 + Math.abs(c.v.speed) * 0.8),
      aim =
        left < 14
          ? to
          : wide
            ? { x: c.x + Math.sign(next.x - c.x) * reach, z: to.z }
            : { x: to.x, z: c.z + Math.sign(next.z - c.z) * reach },
      after = c.path[1] ?? c.way?.[0],
      bends =
        !after ||
        Math.abs(after.x - next.x) > Math.abs(after.z - next.z) !== wide;
    // Whoever gets no further is put back on the road.
    c.idle += dt;
    if (!c.near || far(c, c.near) > 7) {
      c.near = { x: c.x, z: c.z };
      c.idle = 0;
    }
    if (c.idle > 4) {
      if (wide) c.z = to.z;
      else c.x = to.x;
      c.yaw = Math.atan2(-(next.x - c.x), -(next.z - c.z));
      c.v.speed = 6;
      c.v.steer = c.vx = c.vz = c.back = c.stuck = c.idle = 0;
    }
    // Slow into a bend and out of it, straight on at full speed.
    const off = Math.abs(
        turn(c.yaw, Math.atan2(-(aim.x - c.x), -(aim.z - c.z))),
      ),
      bend = bends ? Math.sqrt(49 + Math.max(0, left - 17) * 12) : pace;
    follow(c, aim, Math.min(pace, bend, off > 0.3 ? 9 : pace), dt);
  }
  function circle(c: Car, d: number, dt: number) {
    if (!law.stars || down) {
      c.y += 9 * dt;
      c.z -= 25 * dt;
      return;
    }
    const a = time * 0.28 + c.id,
      goal = seen ? p : law.last,
      x = goal.x + Math.cos(a) * 26,
      z = goal.z + Math.sin(a) * 26,
      high = Math.max(34, p.y + 14, ground(c.x, c.z, 400) + 9),
      k = Math.min(1, dt * 0.9);
    const { x: ox, z: oz } = c;
    c.x += clamp((x - c.x) * k, -30 * dt, 30 * dt);
    c.z += clamp((z - c.z) * k, -30 * dt, 30 * dt);
    c.y += clamp(high - c.y, -8 * dt, 12 * dt);
    c.v.speed = Math.hypot(c.x - ox, c.z - oz) / dt;
    c.yaw +=
      turn(c.yaw, Math.atan2(-(p.x - c.x), -(p.z - c.z))) * Math.min(1, dt * 2);
    c.v.pitch = -c.v.speed * 0.008;
    c.v.spin += dt * 34;
    // At night only its light finds anybody, and the light can be outrun.
    let lit = true;
    if (night > 0.35) {
      const b = (c.beam ??= { x: c.x, z: c.z }),
        wide = seen ? 0 : 13,
        to = {
          x: goal.x + Math.cos(time * 0.9) * wide,
          z: goal.z + Math.sin(time * 1.3) * wide,
        },
        l = far(b, to),
        step = Math.min(l, (car ? 19 : 5.4) * dt);
      if (l > 45) Object.assign(b, to);
      else if (l > 0.01) {
        b.x += ((to.x - b.x) / l) * step;
        b.z += ((to.z - b.z) / l) * step;
      }
      lit = far(b, p) < (car ? dazzle.car : dazzle.foot);
    } else c.beam = undefined;
    if (lit && d < 70 && sight(c, chest())) {
      seen = true;
      c.idle -= dt;
      if (c.idle <= 0 && law.stars >= 4) {
        c.idle = 0.35 + random() * 0.9;
        fireAt({ x: c.x, y: c.y + 0.4, z: c.z }, d * 0.6 + 14, 5, 5);
      }
    }
  }
  function motors(dt: number) {
    for (const c of cars.slice()) {
      if (!cars.includes(c)) continue;
      if (c.burning !== undefined && !c.dead && (c.burning -= dt) <= 0) {
        c.dead = true;
        c.driver = undefined;
        c.v.speed = 0;
        const inside = c === car;
        if (inside) leave(true);
        blast(c.x, c.y + 0.6, c.z, 260, 7, inside);
        if (inside) harm(70, c);
        c.vy = 4;
        stats.wrecks++;
        if (c.kind === "plane" && !inside && c.crew) stats.aces++;
        c.idle = 0;
      }
      if (c.dead) {
        slide(c, dt);
        if (airborne(c)) c.y = Math.max(ground(c.x, c.z, c.y), c.y - 14 * dt);
        if (c.kind === "boat") c.y -= dt * 0.5;
        if ((c.idle += dt) > 40 || far(c, p) > 220) remove(cars, c);
        continue;
      }
      slide(c, dt);
      if (either(c) || c.hung) continue;
      // Drivers in the country are moved over there.
      if (c.tag === "rural" && c.driver) continue;
      if (c.driver) pilot(c, dt);
      else if (c.kind === "boat") {
        // Nobody at the wheel: it drifts and rocks, or drops into the water.
        if (c.y > sea + 0.5) {
          c.vy -= 11 * dt;
          c.y = Math.max(ground(c.x, c.z, c.y), c.y + c.vy * dt);
          if (wet(c.x, c.z) && c.y < sea + 0.5) sound("splash", 0, c);
        } else if (far(c, p) < 200)
          sail(c, dt, adrift, time, { blocked, hit: () => {} });
      } else if (airborne(c)) {
        // Rolls out after the pilot left.
        if (c.v.speed > 0.2 && c.y <= ground(c.x, c.z, c.y) + 0.2)
          glide(
            c,
            dt,
            { ...adrift, up: false, down: false, yaw: c.yaw },
            skyward(c),
          );
      } else if (c.crew) {
        // The driver of a rammed car sits still for a moment, then leaves.
        if (Math.hypot(c.vx, c.vz) < 0.4 && (c.wait += dt) > 0.8) {
          c.crew = 0;
          scare(
            person(
              "civil",
              c.x + Math.cos(c.yaw) * 1.7,
              c.z - Math.sin(c.yaw) * 1.7,
            ),
          );
        }
      } else if (c.v.speed) {
        // Rolls out after the player jumped off.
        drive(
          c,
          c.model,
          c.v,
          0,
          0,
          Math.abs(c.v.speed) < 4,
          0,
          dt,
          around(c),
          false,
          false,
          false,
          true,
        );
        if (Math.abs(c.v.speed) < 0.3) c.v.speed = 0;
      }
      bump(c);
      const stay = c.tag !== undefined || inBase(c.x, c.z);
      const d = far(c, p);
      if (
        !stay &&
        (d > (c.kind === "plane" ? 560 : 260) ||
          (c.driver && c.driver !== "gang" && !law.stars && d > 90))
      )
        remove(cars, c);
      else if (
        c.driver &&
        c.driver !== "flees" &&
        c.driver !== "gang" &&
        c.driver !== "races" &&
        c.driver !== "errand" &&
        !law.stars &&
        c.kind !== "heli"
      )
        c.v.speed *= Math.exp(-dt);
    }
  }
  function patrol(dt: number) {
    if ((spawn -= dt) > 0) return;
    spawn = 1.5;
    const n = law.stars;
    if (!n || down) return;
    const active = cars.filter(
      (c) =>
        (c.driver === "police" || c.driver === "army") &&
        c.kind !== "heli" &&
        c.crew,
    ).length;
    const helis = cars.filter((c) => c.driver && c.kind === "heli").length;
    // Far from the city only boats and jets come.
    if (n >= 4 && !helis && p.x > coast - 420)
      make({
        kind: "heli",
        driver: n > 4 ? "army" : "police",
        crew: 1,
        x: p.x + 130,
        y: 60,
        z: p.z - 130,
        hp: 260,
      });
    const feet = people.filter(
      (q) => q.role === "police" && q.state !== "down",
    ).length;
    if (active >= Math.min(few ? 4 : 6, n + 1) || feet > (few ? 5 : 8)) return;
    const at = roadside(80, 175);
    if (!at) return;
    const army = n >= 5 && random() < 0.55,
      van = !army && n >= since.unit && random() < 0.4;
    const c = make({
      kind: army ? "jeep" : "car",
      model: van ? 1 : 8,
      van,
      hp: van ? 340 : 220,
      driver: army ? "army" : "police",
      crew: van ? 4 : 2,
      ...at,
    });
    c.v.speed = 14;
  }
  // A free piece of road out of view, but not too far.
  function roadside(min: number, max: number) {
    if (inland(p.x, p.z)) {
      const at = verge(p, min, max + 30, random);
      return at && !cars.some((c) => far(c, at) < 9) ? at : undefined;
    }
    for (let i = 0; i < 12; i++) {
      const vertical = random() < 0.5,
        axis =
          (Math.round((vertical ? p.x : p.z) / 100) +
            Math.floor(random() * 3) -
            1) *
          100,
        along =
          (vertical ? p.z : p.x) +
          (random() < 0.5 ? -1 : 1) * (min + 5 + random() * (max - min - 25)),
        // Towards the player, on the right-hand side.
        on = along > (vertical ? p.z : p.x) ? keep : -keep,
        x = vertical ? axis + on : along,
        z = vertical ? along : axis - on,
        d = far({ x, z }, p);
      if (
        // Not in the middle of a junction.
        Math.abs(along - Math.round(along / 100) * 100) < 16 ||
        d < min ||
        d > max ||
        x < coast - 5 ||
        x > edge + 5 ||
        inBase(x, z, 4) ||
        (!axis && Math.abs(along) < 105) ||
        cars.some((c) => far(c, { x, z }) < 9) ||
        traffic.some((c) => far(c, { x, z }) < 9)
      )
        continue;
      return {
        x,
        z,
        yaw: vertical
          ? along > p.z
            ? 0
            : Math.PI
          : along > p.x
            ? Math.PI / 2
            : -Math.PI / 2,
      };
    }
  }
  const town: Town = {
    p,
    people,
    cars,
    few,
    random,
    time: () => time,
    car: () => car,
    busy: () => !!job || !!down,
    person,
    make,
    drop: (c) => remove(cars, c),
    say,
    sound,
    sight,
    chest,
    ground,
    fireAt,
    turns,
    volley,
    roadside,
    hunt(q) {
      // Straight ahead only where both shoulders fit past every corner.
      const l = Math.max(0.1, far(q, p)),
        a = (0.45 * (p.z - q.z)) / l,
        b = (0.45 * (q.x - p.x)) / l,
        free = [-1, 1].every((m) => {
          const from = { x: q.x + a * m, y: q.y + 0.5, z: q.z + b * m },
            to = { x: p.x + a * m, y: p.y + 0.5, z: p.z + b * m },
            d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
          return (
            sight(from, to) &&
            !parked.some((c) => slab(from, d, c, 1) !== undefined)
          );
        });
      return free ? p : (field.way(q) ?? p);
    },
    owner: (i) => turf.owner[i],
    warring: () => turf.war?.i ?? -1,
  };
  const hunters = chase({
    p,
    law,
    cars,
    people,
    few,
    random,
    time: () => time,
    car: () => car,
    make,
    person,
    taken: (x, z, r) =>
      blocked(x, z, 0, 0.5) ||
      cars.some((c) => far(c, { x, z }) < r) ||
      traffic.some((c) => far(c, { x, z }) < r),
    say,
    sound,
  });
  const sky = air({
    p,
    law,
    cars,
    people,
    shells,
    few,
    random,
    time: () => time,
    car: () => car,
    make,
    ground,
    blocked,
    sight,
    fireAt,
    wound,
    spot: () => (seen = true),
    say,
    sound,
  });
  const adrift = { forward: 0, right: 0 },
    skyward = (c: Car) => ({
      ground,
      blocked,
      top,
      hit: (n: number) => {
        wound(c, n);
        if (c === car && n > 60) harm(Math.min(45, n * 0.1), c);
        sound("thud", 1, c);
      },
    });
  // Whether the button of flares and bombs was down already.
  let held = false,
    past = { x: p.x, y: p.y, z: p.z };
  const rings = racing((saved?.best ?? []).map((n) => n ?? undefined));
  function circuit(dt: number) {
    const now = { x: p.x, y: p.y, z: p.z },
      e =
        !job && far(now, past) < 40
          ? rings.step(dt, now, past, car?.kind)
          : void (rings.run && job && rings.quit());
    past = now;
    if (!e) return;
    const c = courses[e.i],
      s = e.t.toFixed(1);
    if (e.type === "start") {
      shade.start("ring" + e.i, car!);
      say(c.name + ": " + c.gold + " seconds for the prize. Go!", 4);
      sound("gate");
    } else if (e.type === "ring") {
      sound("level");
      split();
    } else if (e.type === "lost") say(c.name + " called off.", 3);
    else {
      const old = rings.best[e.i],
        won = e.t <= c.gold && !(old !== undefined && old <= c.gold),
        pay = won ? c.pay : old === undefined || e.t < old ? 100 : 40;
      if (old === undefined || e.t < old) rings.best[e.i] = +s;
      p.cash += pay;
      if (c.kind !== "boat") skill.grow(flying, 25);
      week.add("ring");
      dirty = true;
      sound("win");
      banner = {
        title: c.name + " · " + s + " s",
        line:
          "+" +
          pay +
          " credits" +
          (won ? " · Prize won" : "") +
          " · Best: " +
          rings.best[e.i] +
          " s" +
          settle(),
        until: time + 6,
      };
    }
  }
  const ring = brawl({
    p,
    people,
    cars,
    car: () => car,
    knock: (q, n, vx, vz, how) => knock(q, n, true, vx, vz, how),
    dent: wound,
    sight,
    sound: (name, gun = 0, at) =>
      sound(name, gun >= fists ? Math.min(2, gun - fists) : gun, at),
    walls: () => near,
    tall,
    gapTo,
    startle(r) {
      for (const q of people) if (far(q, p) < r) scare(q);
    },
  });
  const fire = blaze({
    p,
    people,
    cars,
    shells,
    car: () => car,
    random,
    sight,
    knock: (q, n, vx, vz, how) => knock(q, n, true, vx, vz, how),
    wound,
    scare: (q) => scare(q),
    sound,
    fx: (e) => fx.push(e),
    heading,
  });
  const life = gangLife(town, saved?.standing);
  const turf = turfWars(
    {
      ...town,
      pay(n) {
        p.cash += n;
        dirty = true;
      },
      earn: (n) => squad.earn(n),
      heal(n) {
        p.hp = Math.min(100, p.hp + n);
      },
      banner(title, line, bad) {
        banner = { title, line, until: time + 6, bad };
      },
      friends: () => squad.mates.length,
      sour: (gang, n) => life.feel(gang, -n),
      // One or two stars are forgotten when a war starts.
      calm() {
        if (law.stars < 3) law.clear();
      },
    },
    saved?.turf,
  );
  const estate = holding(
    {
      p,
      cars,
      people,
      few,
      random,
      car: () => car,
      dark: () => night,
      busy: () => !!job || !!down || !!turf.war,
      stars: () => law.stars,
      make,
      person,
      gone: (c) => remove(cars, c),
      begin: (c, firm, shift) =>
        fresh(c, false, undefined, {
          firm,
          shift: shift ? { n: 0, sum: 0 } : undefined,
        }),
      say,
      sound,
    },
    saved?.estate,
  );
  // The player wakes up where they rested last.
  if (estate.home) Object.assign(p, estate.home.at);
  const squad = crew(
    {
      ...town,
      p,
      pay(n) {
        p.cash += n;
        dirty = true;
      },
      stars: () => law.stars,
      fallen: () => !!down,
      last: () => lastCar,
      free: (x, z) =>
        !blocked(x, z, p.y, 0.4) &&
        Math.abs(ground(x, z, p.y + 0.1) - p.y) < 0.6 &&
        !(wet(x, z) && ground(x, z, p.y) < sea) &&
        !cars.some((c) => Math.abs(c.y - p.y) < 1.5 && gapTo(c, x, z) < 0.45),
      gap: gapTo,
      size,
    },
    // Whoever played before the crew existed keeps what jobs and turf earned.
    saved?.squad ?? { respect: done * 10 + turf.mine * 15 },
  );

  // --- a living city ---
  const calls = duties.map((_, i) => whole01(saved?.calls?.[i])),
    won = new Set(
      (Array.isArray(saved?.won) ? saved.won : []).filter(
        (n) => sprints[n] !== undefined,
      ),
    ),
    leaps = jumps(saved?.jumps);
  let mark: Spot | undefined,
    whole = !!saved?.whole,
    counting = 1,
    screen: Screen | undefined;
  const busy = () => !!job || !!down || !!turf.war || jail.on;
  // Whether the player works for the police right now.
  const onBeat = () => job?.shift?.duty === 2 || job?.file !== undefined;
  const station = precinct(
    {
      p,
      quiet: () => !busy() && !law.stars && !film.now,
      car: () => car,
      begin: (c, i) => fresh(c, false, undefined, { file: i }),
      worn: () => outfit === uniform,
      wear() {
        outfit = outfit === uniform ? 0 : uniform;
        dirty = true;
        sound("perk");
      },
      say,
      sound,
      shout(title, line) {
        banner = { title, line, until: time + 7 };
      },
    },
    saved ?? undefined,
  );
  // Closes the road ahead of a car that runs from the patrol car.
  function barricade() {
    const c = car && stage()?.wreck && onBeat() && tagged(stage()!.wreck!);
    if (!c || c.hold || !job!.roads || job!.search !== undefined) return false;
    if (far(c, p) > 260) return (say("Too far away for that.", 2), true);
    job!.roads--;
    job!.search = 7;
    sound("call");
    say("You: Close the road ahead of them!", 3);
    return true;
  }
  // What E does in a case or on patrol.
  function inquiry() {
    const s = stage();
    if (!s || up() > 2) return;
    if (s.clues) {
      const i = s.clues.findIndex(
        (q, i) => !job!.got.has(i) && far(q, p) < 2.4,
      );
      if (i < 0) return;
      return {
        label: "Look closer",
        run() {
          job!.got.add(i);
          sound("pickup");
          say("Clue " + job!.got.size + ": " + s.clues![i].text, 7);
        },
      };
    }
    const q = s.cuff && people.find((q) => q.tag === s.cuff);
    if (!q || far(q, p) > 2.3) return;
    return {
      label: "Arrest",
      run() {
        Object.assign(q, {
          tag: undefined,
          runs: undefined,
          calm: undefined,
          act: "wave",
          state: "walk",
          dir: undefined,
        });
        sound("gate");
        say("“All right, all right!” An officer takes them along.", 4);
        advance();
      },
    };
  }
  const derby = rivals({
    cars,
    p,
    make,
    follow,
    lane,
    ahead,
    skip,
    sound,
    say,
  });
  const odd = company(
    {
      p,
      busy: () => busy() || law.stars > 0 || !!film.now,
      car: () => car,
      dark: () => night,
      rain: () => damp,
      sight,
      begin: (c, i) => fresh(c, false, undefined, { stranger: i }),
      aim: (at, name) => handy.lead(at, name),
      screen: () => {
        handy.toggle(false);
        screen = "treasure";
      },
      say,
      sound,
      shout(title, line) {
        banner = { title, line, until: time + 7 };
      },
    },
    saved ?? undefined,
  );
  const events = happenings(
    {
      p,
      people,
      cars,
      drops,
      random,
      car: () => car,
      busy: () => busy() || law.stars > 0 || !!film.now,
      dark: () => night,
      make,
      person,
      free: (x, z) => !blocked(x, z, 0, 0.5),
      begin: (c) => fresh(c, false, undefined, { favour: true }),
      earn: (n) => squad.earn(n),
      say,
      sound,
    },
    whole01(saved?.helped),
  );
  const tally = (): Line[] => [
    { name: "Story jobs", have: progress, of: capers.length },
    { name: "Heists", have: scored, of: count },
    { name: "Districts", have: turf.mine, of: turf.owner.length },
    {
      name: "Homes, garage and firms",
      have: estate.owned.size,
      of: holdings.length,
    },
    {
      name: "Jobs for your firms",
      have: estate.done.reduce((a, b) => a + b, 0),
      of: 9,
    },
    { name: "Hidden cases", have: found.size, of: cases.length },
    { name: "Stunt jumps", have: leaps.done.size, of: ramps.length },
    { name: "Street races", have: won.size, of: sprints.length },
    {
      name: "Ring races with a prize",
      have: courses.filter((c, i) => (rings.best[i] ?? 1e9) <= c.gold).length,
      of: courses.length,
    },
    {
      name: "Five calls or rides in one shift",
      have: [...calls, estate.rides].filter((n) => n >= 5).length,
      of: 4,
    },
    {
      name: "Drag races and drift meets",
      have: dragged + drifts.filter((m, i) => slides[i] >= m.points!).length,
      of: meets.length,
    },
    { name: "People helped in the street", have: events.count, of: 10 },
    { name: "Stories of strangers", have: odd.count, of: told },
    { name: "Cases closed", have: station.closed.size, of: files.length },
    { name: "Treasures", have: odd.dug, of: treasures.length },
    { name: "Sights on a photo", have: odd.seen.size, of: sights.length },
    { name: "Legends proved", have: odd.proof.size, of: legends.length },
    {
      name: "Levels of your skills",
      have: skill.sum,
      of: skills.length * peak,
    },
    {
      name: "Timed runs outside the city",
      have: land.medals,
      of: trials.length,
    },
    { name: "Kinds of fish", have: land.count, of: 7 },
  ];
  // Once, when the last line is done.
  function complete(dt: number) {
    if (whole || (counting -= dt) > 0) return;
    counting = 2;
    if (busy() || portion(tally()) < 100) return;
    whole = true;
    p.cash += 20000;
    dirty = true;
    sound("win");
    banner = {
      title: "Crosstown is yours",
      line: "Everything done: +20,000 credits, and Lantern now brings a golden Zephyr.",
      until: time + 10,
    };
  }
  function tallied(n: number, duty?: number) {
    if (duty === undefined) estate.record(n);
    else calls[duty] = Math.max(calls[duty], n);
  }
  const onDuty = (duty: number, n: number) => {
    const next = round(duty, p, random, n);
    // Not everything is done from behind the wheel.
    for (const s of next.steps)
      if (duty !== 2 || s.wreck || s.pull) s.car = "duty";
    return next;
  };
  // Which calls the vehicle of the player can answer.
  const duty = (): -1 | 0 | 1 | 2 =>
    !car || car.dead
      ? -1
      : car.livery === "medic"
        ? 0
        : car.livery === "fire"
          ? 1
          : car.kind === "car" && car.model === 8 && !car.van
            ? 2
            : -1;
  function report(i: 0 | 1 | 2) {
    if (law.stars) return say("Lose the police first.", 3);
    const d = duties[i],
      next = onDuty(i, 0);
    car!.tag = "duty";
    fresh(
      {
        name: d.title,
        from: "Radio",
        brief: d.line,
        at: d.at,
        ...next,
      },
      false,
      undefined,
      { shift: { n: 0, sum: 0, duty: i } },
    );
  }
  // The desk of a firm, or the radio of a vehicle that stands still.
  // What there is to do at home.
  function indoors() {
    if (car || busy() || law.stars || !estate.wear()) return;
    return [
      {
        name: "Photo wall",
        note: "Your pictures",
        on: false,
        line: "The last pictures of your phone hang here.",
        run: () => void (screen = "wall"),
      },
      {
        name: "The paper",
        note: talk.press.length ? talk.press[0].head : "Nothing new",
        on: false,
        line: "What they write about you.",
        run: () => void (screen = "paper"),
      },
      {
        name: "Clothes",
        note: outfits[outfit].name,
        on: false,
        line: "Something else to wear, free of charge.",
        run() {
          outfit = (outfit + 1) % uniform;
          dirty = true;
          sound("perk");
        },
      },
    ];
  }
  function desk() {
    const own = estate.rows() ?? station.rows() ?? indoors();
    if (own) return own;
    const i = duty();
    if (i === -1 || busy() || Math.abs(car!.v.speed) > 1.5) return;
    return [
      {
        name: "Start: " + duties[i].name,
        note: calls[i] ? "Best: " + calls[i] : "",
        on: false,
        line: duties[i].line,
        run: () => report(i),
      },
    ];
  }
  // --- the workshop, drag races and drift meets ---
  const tuner = workshop({
    p,
    car: () =>
      car &&
      !busy() &&
      !law.stars &&
      Math.abs(car.v.speed) < 2 &&
      (far(p, places.spray) < 4 || estate.inside(p))
        ? car
        : undefined,
    say,
    sound,
  });
  let damp = 0,
    dragged = Math.min(drags.length, whole01(saved?.drags));
  const slides = drifts.map((_, i) => {
    const n = saved?.drifts?.[i];
    return Number.isFinite(n) ? clamp(Math.floor(n!), 0, 1e6) : 0;
  });
  const meet = meeting({
    cars,
    p,
    make,
    around,
    rain: () => damp,
    sound,
    say,
  });
  // The next race of the strip, or the first one again after the last.
  const lineUp = () => Math.min(dragged, drags.length - 1);
  const stand = () => {
    if (busy() || !car || !fits(car) || Math.abs(car.v.speed) > 3) return -1;
    const i = drifts.findIndex((m) => far(m.at, p) < 7);
    if (i >= 0) return drags.length + i;
    return far(drags[0].at, p) < 7 ? lineUp() : -1;
  };
  function enterMeet(i: number) {
    const m = meets[i];
    if (law.stars) return say("Not with the police behind you.", 3);
    if (p.cash < m.stake)
      return say("The stake is " + m.stake + " credits.", 3);
    p.cash -= m.stake;
    fresh(met(m), false, undefined, { meet: i });
    meet.start(i, car!);
    Object.assign(p, { x: car!.x, z: car!.z });
  }
  function judge(i: number, won: boolean) {
    const m = meets[i],
      { mine = 0, theirs, score } = meet.now!,
      k = i - drags.length,
      first = m.rival ? dragged <= i : slides[k] < m.points!,
      pay = !won ? 0 : first ? m.pay : Math.round(m.pay / 2);
    p.cash += pay;
    if (!m.rival) slides[k] = Math.max(slides[k], score);
    else if (won) dragged = Math.max(dragged, i + 1);
    dirty = true;
    sound(won ? "win" : "lost");
    if (won) squad.earn(first ? 4 : 1);
    banner = {
      title:
        m.name.split(": ")[1] +
        (m.rival
          ? won
            ? ": beaten"
            : ": too fast for you"
          : " · " + score.toLocaleString("en-US") + " points"),
      line: m.rival
        ? (mine ? mine.toFixed(2) + " s" : "Not finished") +
          (theirs && !won ? " against " + theirs.toFixed(2) + " s" : "") +
          (won
            ? " · +" + pay.toLocaleString("en-US") + " credits"
            : " · Better parts help. The workshop is Quick coat.")
        : won
          ? "+" + pay.toLocaleString("en-US") + " credits"
          : "It takes " + m.points!.toLocaleString("en-US") + ". Try again.",
      until: time + 7,
      bad: !won,
    };
    drop();
  }
  // A race waits for a car on its line.
  const grid = () =>
    !busy() && car?.kind === "car" && !car.livery && Math.abs(car.v.speed) < 3
      ? sprints.findIndex((s) => far(s.at, p) < 9)
      : -1;
  function race(i: number) {
    const s = sprints[i];
    if (law.stars) return say("Not with the police behind you.", 3);
    if (p.cash < s.stake)
      return say("The stake is " + s.stake + " credits.", 3);
    p.cash -= s.stake;
    fresh(raced(s), false, undefined, { race: i });
    derby.start(i, car!, friend.car);
    Object.assign(p, { x: car!.x, z: car!.z });
  }
  function finish(i: number) {
    const time0 = shade.time.toFixed(1) + " s",
      than = settle(),
      s = sprints[i],
      place = derby.ahead + 1,
      // The two of them share a purse, so either one may win it.
      theirs = derby.friend?.place === 1,
      first = !won.has(i);
    if (place === 1 || theirs) {
      // Later wins pay less, and always more than the stake.
      const pay = first ? s.pay : Math.round(s.pay / 2);
      p.cash += pay;
      won.add(i);
      week.add("race");
      squad.earn(first ? 6 : 2);
      banner = {
        title: s.name + (theirs ? ": " + called + " wins" : ": won"),
        line: time0 + " · +" + pay + " credits" + than,
        until: time + 7,
      };
    } else
      banner = {
        title: s.name + ": " + ["", "", "second", "third", "last"][place],
        line: time0 + " · Only the first one is paid" + than,
        until: time + 6,
        bad: true,
      };
    sound(place === 1 || theirs ? "win" : "lost");
    drop();
  }
  // Water from the fire engine.
  let drip = 0;
  function hose(dt: number, input: Input) {
    const c = car!,
      from = {
        x: c.x + Math.sin(c.yaw) * 0.4,
        y: c.y + 2.9,
        z: c.z + Math.cos(c.yaw) * 0.4,
      },
      reach = 26;
    const s = stage(),
      // Flames close to the middle of the view pull the water towards them.
      goal = s?.douse
        ?.filter(
          (q, i) =>
            job!.heat![i] > 0 &&
            far(q, from) < reach + 2 &&
            Math.abs(
              turn(input.yaw, Math.atan2(-(q.x - from.x), -(q.z - from.z))),
            ) < 0.2,
        )
        .sort((a, b) => far(a, from) - far(b, from))[0],
      // Otherwise it bends down to the ground wherever one looks.
      flat = goal
        ? far(goal, from)
        : clamp((input.pitch + 0.75) / 0.75, 0.25, 1) * reach,
      dir = toward(
        goal ? Math.atan2(-(goal.x - from.x), -(goal.z - from.z)) : input.yaw,
        0,
      ),
      stop = cast({ ...from, y: 1.4 }, dir, flat, c),
      l = Math.min(flat, far(stop.at, from)),
      to = { x: from.x + dir.x * l, y: 0.3, z: from.z + dir.z * l };
    if ((drip -= dt) <= 0) {
      drip = 0.05;
      fx.push({ type: "water", from, to });
    }
    // Everything along the last part of the arc gets wet.
    const wetted = (q: Spot) => {
      const dx = q.x - from.x,
        dz = q.z - from.z,
        along = dx * dir.x + dz * dir.z,
        aside = Math.abs(dx * dir.z - dz * dir.x);
      return along > 1 && along < l + 3 && aside < 1.7 + along * 0.05;
    };
    s?.douse?.forEach((q, i) => {
      const h = job!.heat!;
      if (h[i] <= 0 || !wetted(q)) return;
      h[i] -= dt / 1.3;
      if (h[i] <= 0) sound("pickup", 0, q);
    });
    for (const o of cars)
      if (o !== c && o.burning !== undefined && !o.dead && wetted(o)) {
        o.burning = undefined;
        o.hp = Math.max(o.hp, 40);
        say("The fire is out.", 2);
      }
    for (const q of [...fire.burning.keys()])
      if (wetted(q)) fire.burning.delete(q);
  }
  function leap(dt: number) {
    const c = car,
      on = !!c && (c.kind === "car" || c.kind === "jeep");
    const hit = leaps.step(on ? c : undefined);
    if (!c) return;
    // The nose follows the slope and the flight.
    const up = rise(c.x, c.z) > 0.02 && c.y > 0.02,
      goal = !on
        ? 0
        : leaps.air
          ? clamp(Math.atan2(c.vy, Math.max(8, c.v.speed)), -0.4, 0.4) * 0.8
          : up
            ? 0.26
            : 0;
    if (c.x < edge || !on)
      c.tilt = (c.tilt ?? 0) + (goal - (c.tilt ?? 0)) * Math.min(1, dt * 9);
    if (!hit) return;
    sound("land", 0, c);
    const m = Math.round(hit.far);
    week.add("far", m);
    if (hit.made) week.add("jump");
    if (hit.fresh) {
      const n = leaps.done.size,
        all = n === ramps.length;
      p.cash += all ? 2000 : 150;
      dirty = true;
      sound("victory");
      banner = {
        title: "Stunt jump " + n + " of " + ramps.length,
        line: m + " metres · +" + (all ? "2,000" : "150") + " credits",
        until: time + 5,
      };
    } else if (hit.made) say("Jump: " + m + " metres", 3);
    else say(m + " metres. More speed: it takes 20.", 3);
  }
  // Ambulance, fire engine and patrol car wait at their places.
  const service: (Car | undefined)[] = [];
  function stands() {
    [ranks.medic, ranks.fire, ranks.patrol].forEach((q, i) => {
      const d = far(q, p),
        c = service[i];
      if (!c && d < 160) {
        if (!cars.some((o) => far(o, q) < 4))
          service[i] = make({
            ...q,
            model: i === 2 ? 8 : 1,
            livery: i === 2 ? undefined : i ? "fire" : "medic",
            hp: [320, 480, 260][i],
            // A captain drives something better.
            mods:
              i === 2 && station.rank === 4
                ? { ...factory(), engine: 2, tyres: 1 }
                : undefined,
          });
      } else if (c && d > 240) {
        if (c !== car && far(c, q) < 8 && !c.tag) remove(cars, c);
        service[i] = undefined;
      }
    });
  }
  // The nearest free kerb, for whoever brings a car.
  function kerb() {
    if (inland(p.x, p.z)) {
      for (const high of [30, 60]) {
        const at = verge(p, 8, high, random);
        if (at && !blocked(at.x, at.z, soil(at), 2.2)) return at;
      }
      return;
    }
    const list = [];
    for (const vertical of [true, false])
      for (const along of [9, -9, 14, -14, 20, -20])
        for (const side of [1, -1]) {
          const axis =
              Math.round((vertical ? p.x : p.z) / 100) * 100 + side * 5,
            u = (vertical ? p.z : p.x) + along,
            q = vertical ? { x: axis, z: u } : { x: u, z: axis };
          if (
            far(q, p) < 60 &&
            q.x > coast &&
            q.x < edge + 8 &&
            !inBase(q.x, q.z, 6) &&
            !blocked(q.x, q.z, 0, 2.6) &&
            !cars.some((c) => far(c, q) < 6) &&
            !traffic.some((c) => far(c, q) < 6)
          )
            list.push({
              ...q,
              // Parked the way the traffic goes.
              yaw: vertical
                ? side > 0
                  ? 0
                  : Math.PI
                : side > 0
                  ? -Math.PI / 2
                  : Math.PI / 2,
            });
        }
    return list.sort((a, b) => far(a, p) - far(b, p))[0];
  }
  function replay(i: number) {
    if (busy() || law.stars) return say("Not now.", 3);
    if (car) leave(true);
    const { at } = capers[i];
    Object.assign(p, { ...at, y: soil(at), vy: 0, canopy: false, swim: false });
    p.hp = 100;
    trail = [];
    scan = 0;
    field.reset();
    squad.gather();
    fresh(capers[i], false, undefined, { replay: i });
  }
  // The question of the current step.
  function asked() {
    const guess = film.now ? undefined : stage()?.accuse;
    if (guess)
      return guess.options.map(({ name, line }, i) => ({
        name,
        note: "",
        on: job!.got.has(i),
        line,
        run() {
          if (job!.got.has(i)) return;
          if (i !== guess.right) {
            job!.got.add(i);
            job!.wrong = (job!.wrong ?? 0) + 1;
            sound("lost");
            return say(
              clerk + ": " + name + " was somewhere else. Look at the clues.",
              5,
            );
          }
          sound("level");
          advance();
        },
      }));
    const q = film.now ? undefined : stage()?.choose;
    return q?.options.map(({ name, line, pay = 0 }, i) => ({
      name,
      note: pay ? "+" + pay.toLocaleString("en-US") : "",
      on: false,
      line,
      run() {
        paths[q.id] = i;
        p.cash += job!.replay === undefined ? pay : 0;
        dirty = true;
        sound("level");
        say(line, 5);
        advance();
      },
    }));
  }
  const land = outback<Car>(
    {
      p,
      cars,
      few,
      random,
      car: () => car,
      busy: () => busy(),
      stars: () => law.stars,
      dark: () => night > 0.35,
      rain: () => damp > 0.2,
      say,
      sound,
      banner(title, line) {
        banner = { title, line, until: time + 6 };
      },
      harm,
      wound,
      make: (o) => make(o),
      drop: (c) => remove(cars, c),
      follow: (c, way, limit, dt) => follow(c, way, limit, dt),
      lap(what, i) {
        if (what === "start") shade.start("trial" + i, car!);
        else if (what === "gate") split();
        else if (what === "lost") shade.stop();
        else {
          week.add("trial");
          return settle();
        }
        return "";
      },
      landed(cm) {
        week.add("fish");
        week.add("big", cm);
      },
    },
    saved?.rural,
  );
  // --- this week, ghosts and the replay ---
  const week = weekly(
      {
        now: () => new Date(),
        pay(n) {
          p.cash += n;
        },
        say,
        banner(title, line) {
          // Two pieces of news at once: the first one stays.
          if (banner && time < banner.until && banner.until - time > 4)
            say(title + ": " + line, 6);
          else banner = { title, line, until: time + 6 };
        },
        sound,
      },
      saved ?? undefined,
    ),
    shade = ghosts(),
    reel = tape<Person, Car>({
      p,
      people,
      cars,
      car: () => car,
      seat: (c) => void (car = c),
    });
  let aided = events.count,
    beaten = 0;
  // How far ahead of the ghost at a gate.
  function split() {
    const d = shade.gate();
    if (d !== undefined && shade.on)
      say(
        Math.abs(d).toFixed(1) +
          (d >= 0 ? " s ahead of your ghost" : " s behind your ghost"),
        1.8,
      );
  }
  function settle(counts = true) {
    shade.gate();
    const r = shade.finish();
    if (!r) return "";
    if (r.gain === undefined)
      return " · Your ghost drives with you from now on";
    if (r.gain <= 0)
      return " · " + (-r.gain).toFixed(1) + " s behind your ghost";
    if (counts) {
      beaten++;
      week.add("ghost");
    }
    return " · " + r.gain.toFixed(1) + " s faster than your ghost";
  }
  function tracks(dt: number) {
    const c = car;
    if (
      (shade.id?.startsWith("race") && job?.race === undefined) ||
      (shade.id?.startsWith("ring") && !rings.run) ||
      (shade.id?.startsWith("track") && !road.run)
    )
      shade.stop();
    shade.step(dt, {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: c?.yaw ?? p.yaw,
      tilt: (c?.tilt ?? 0) + (c?.v.pitch ?? 0),
      roll: (c?.roll ?? 0) + (c?.v.lean ?? 0),
    });
    // What the week asks for.
    week.step(dt);
    const way = Math.abs(p.speed) * dt;
    if (!c) week.add(p.swim ? "swim" : "run", way);
    else if (airborne(c))
      week.add("fly", c.y > ground(c.x, c.z, c.y) + 3 ? way : 0);
    else if (c.kind === "boat") week.add("sail", way);
    else {
      week.add("drive", way);
      week.add("speed", Math.round(p.speed * 3.6));
    }
    if (events.count > aided) week.add("help", events.count - aided);
    aided = events.count;
    if (!film.now) reel.record(dt);
  }
  // --- the second player ---
  const friend = guest({
    p,
    people,
    cars,
    car: () => car,
    riders: () =>
      squad.mates.filter((q) => q.seat !== undefined).length + +friend.riding,
    owned: (g) => owned.has(g),
    person: (x, z, extra) => person("gang", x, z, extra),
    walk,
    ground,
    beside,
    sunk: (q) => wet(q.x, q.z) && q.y < sea - 0.3,
    evict,
    close(q) {
      const c = closest(q);
      if (!c) return;
      return "kind" in c
        ? { car: c, kind: c.kind, take: () => c }
        : { kind: "car" as const, take: () => loosen(c) };
    },
    wheel(c, input, dt) {
      const stood = { x: c.x, z: c.z, yaw: c.yaw };
      drive(
        c,
        c.model,
        c.v,
        c.flat && c.v.speed > 13 ? Math.min(0, input.forward) : input.forward,
        clamp(input.right, -1, 1),
        false,
        damp,
        dt,
        around(c),
        false,
        input.up,
        input.boost,
        false,
        tune(c.mods),
      );
      if (c.v.impact > 6) {
        wound(c, (c.v.impact - 4) * 3);
        sound("thud", 1, c);
      }
      if (derby.red) {
        c.v.speed = c.vx = c.vz = 0;
        Object.assign(c, stood);
      }
      bump(c);
    },
    size,
    shoot(from, line, id, wide, self) {
      const gun = weapons[id],
        to = cast(line.from, line.dir, 180, self).at,
        d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z },
        l = Math.hypot(d.x, d.y, d.z) || 1,
        off = gun.spread * wide * (id === 2 ? 0.6 : 1);
      for (let i = 0; i < gun.pellets; i++) {
        const dir = {
            x: d.x / l + (random() - 0.5) * 2 * off,
            y: d.y / l + (random() - 0.5) * 2 * off,
            z: d.z / l + (random() - 0.5) * 2 * off,
          },
          k = Math.hypot(dir.x, dir.y, dir.z);
        bullet(
          from,
          { x: dir.x / k, y: dir.y / k, z: dir.z / k },
          gun.damage,
          id,
          self,
        );
      }
      sound("shot", voice(id), from);
      hush(38, from);
      if (
        !turf.war &&
        !onBeat() &&
        people.some(
          (q) => q.role !== "crew" && q.role !== "gang" && far(q, from) < 60,
        )
      )
        law.noise(from.x, from.z);
    },
    behind() {
      const gap = car ? 13 : 2.2;
      for (let i = trail.length - 2; i >= 0; i--) {
        const a = trail[i],
          b = trail[i + 1];
        if (far(a, p) > gap)
          return { ...a, yaw: Math.atan2(-(b.x - a.x), -(b.z - a.z)) };
      }
    },
    airborne: (c) => airborne(c),
    racing: () => !!derby.now,
    say,
    sound,
  });
  // What the paper, the radio and passers-by say.
  let robbed = "";
  const rows = () => ({
    met: [...odd.met],
    ring: courses.map((c, i) => +((rings.best[i] ?? 1e9) <= c.gold)),
    run: [...land.runs],
    fish: [...land.fish],
  });
  const latest = (line: string): string => {
    const newest = (q: Iterable<number>) => [...q].at(-1) ?? 0,
      // Which number of a row grew since the last look.
      grown = (k: keyof typeof before) => {
        const now = rows()[k],
          i = now.findIndex((n, j) => n > before[k][j]);
        before = { ...before, [k]: now };
        return Math.max(0, i);
      };
    switch (line) {
      case "Heists":
        return robbed;
      case "Districts":
        return (
          districts.find(
            (d) => p.x > d.x0 && p.x < d.x1 && p.z > d.z0 && p.z < d.z1,
          ) ?? districts[0]
        ).name;
      case "Homes, garage and firms":
        return holdings.find((h) => h.id === [...estate.owned].at(-1))!.name;
      case "Jobs for your firms":
        return "a small firm by the works yard";
      case "Street races":
        return "“" + sprints[newest(won)].name + "”";
      case "Ring races with a prize":
        return "“" + courses[grown("ring")].name + "”";
      case "Stories of strangers":
        return strangers[grown("met")].name;
      case "Cases closed":
        return files[newest(station.closed)].name;
      case "Sights on a photo":
        return sights[newest(odd.seen)].name.replace(/^The /, "the ");
      case "Legends proved":
        return legends[newest(odd.proof)].name.replace(/^The /, "the ");
      case "Timed runs outside the city":
        return trials[grown("run")].name;
      case "Kinds of fish":
        return "A " + fishes[grown("fish")].name.toLowerCase();
    }
    return "";
  };
  const guise = (): Guise => {
    const c = car;
    return {
      clothes: outfit,
      outfit: outfits[outfit].name,
      car:
        c &&
        (c.kind === "car"
          ? models[c.model].name
          : c.kind === "tank"
            ? "tank"
            : c.kind === "jeep"
              ? "jeep"
              : c.kind === "boat"
                ? "boat"
                : "aircraft"),
      paint: c?.paint,
      special: !c
        ? undefined
        : airborne(c) || c.kind === "boat"
          ? "sky"
          : c.kind === "tank"
            ? "tank"
            : c.livery || (c.kind === "car" && c.model === 8)
              ? "service"
              : c.paint === 0xe8b526
                ? "gold"
                : c.mods?.glow !== undefined
                  ? "neon"
                  : undefined,
    };
  };
  let before = rows();
  const talk = gossip(
    {
      p,
      people: () => people,
      lines: tally,
      latest,
      guise,
      stars: () => law.stars,
      officers: () => [
        ...people.filter((q) => q.role === "police" && q.state !== "down"),
        ...cars.filter((c) => c.tag === "lookout" && !c.dead && c.crew),
      ],
      clear: (a, b) =>
        sight(
          { x: a.x, y: soil(a) + 1.5, z: a.z },
          { x: b.x, y: soil(b) + 1.5, z: b.z },
        ),
      busy: () =>
        time < note.until || !!film.now || (!!banner && time < banner.until),
      say,
      raise() {
        law.raise(1, p.x, p.z);
        for (const c of cars)
          if (c.tag === "lookout")
            Object.assign(c, { tag: undefined, driver: "police", path: [] });
      },
      tolls: () => ({ heists: stats.heists, ghosts: stats.ghosts }),
      // It drives past the player and on.
      search() {
        if (busy() || inland(p.x, p.z) || p.y > 3 || p.x < coast) return;
        const at = roadside(80, 130);
        if (!at) return;
        const c = make({
            model: 8,
            driver: "errand",
            tag: "lookout",
            crew: 2,
            ...at,
          }),
          past = {
            x: clamp(p.x + (p.x - at.x) * 1.4, coast, 700),
            z: clamp(p.z + (p.z - at.z) * 1.4, -700, 700),
          };
        c.path = [...roadPath(ahead(c), p), ...roadPath(p, past)];
        c.pace = 11;
        if (!c.path.length) remove(cars, c);
      },
    },
    saved ?? undefined,
  );
  // What stands about in the country.
  const outside: (Car | undefined)[] = [];
  function stable() {
    idle.forEach(({ boat, ...q }, i) => {
      const d = far(q, p),
        c = outside[i];
      if (!c && d < 170) {
        if (!cars.some((o) => far(o, q) < 3.5))
          outside[i] = make(
            boat ? { ...q, kind: "boat", craft: "speeder", y: sea } : { ...q },
          );
      } else if (c && d > 240) {
        if (c !== car && far(c, q) < 8) remove(cars, c);
        outside[i] = undefined;
      }
    });
  }
  // --- tracks that the player builds ---
  const road = routes({
    p,
    car: () => car,
    place(at) {
      const { x, z, yaw } = at,
        c =
          car && !airborne(car) && car.kind !== "boat" && car.kind !== "tank"
            ? car
            : undefined;
      if (car && !c) leave(true);
      // Nobody stands in the way.
      for (const o of cars.slice())
        if (o !== c && o !== friend.car && far(o, at) < 7) remove(cars, o);
      traffic = traffic.filter((o) => far(o, at) > 25);
      const mine = c ?? make({ x, z, model: 6, hp: 260 });
      Object.assign(mine, { x, z, y: soil(at), yaw, vx: 0, vy: 0, vz: 0 });
      mine.v = Object.assign(motion(), { nitro: mine.v.nitro });
      mine.hp = Math.max(mine.hp, 200);
      mine.burning = undefined;
      car = mine;
      Object.assign(p, { x, z, y: mine.y, vy: 0, swim: false, crouch: false });
      scan = 0;
      trail = [];
      field.reset();
    },
    free: (at, r) =>
      at.x > sand + 6 &&
      at.x < edge - 6 &&
      Math.abs(soil(at)) < 0.2 &&
      !inBase(at.x, at.z) &&
      !solid.some(
        (b) =>
          Math.abs(b.x - at.x) < b.w / 2 + r &&
          Math.abs(b.z - at.z) < b.d / 2 + r,
      ),
    quiet: () => !busy() && !law.stars && !film.now && !land.run,
    start: (id, c) => shade.start(id, c as Car),
    stop: () => shade.stop(),
    gate: split,
    finish: () => settle(false),
    best: (id) => shade.best.get(id),
    lend: (id, run) => shade.lend(id, run),
    say,
    banner(title, line) {
      banner = { title, line, until: time + 7 };
    },
    sound,
  });
  const handy = handset({
    p,
    storm: gale,
    road,
    odd,
    week,
    shade,
    story: {
      get done() {
        return progress;
      },
      medals,
      play: replay,
    },
    skill,
    busy: () => busy() || !!car,
    stars: () => law.stars,
    mark: () => mark,
    aim(at, name) {
      mark = { x: at.x, z: at.z };
      say(name + " is marked on the map.", 4);
      sound("gate");
    },
    home: () => estate.home ?? { at: places.safe, name: "Safe house" },
    carry(to) {
      const at = [...curbs(), ...stops].reduce((a, b) =>
        far(b, to) < far(a, to) ? b : a,
      );
      Object.assign(p, { x: at.x, y: soil(at), z: at.z, vy: 0, swim: false });
      mark = undefined;
      scan = 0;
      trail = [];
      field.reset();
      squad.gather();
      sound("gate");
      say("“Here we are.”", 3);
    },
    fetch() {
      const at = up() < 2 && kerb();
      if (!at) return false;
      const own = whole
        ? { model: 6, paint: 0xe8b526 }
        : (estate.fetch() ?? { model: [0, 1, 5, 6][Math.floor(random() * 4)] });
      make({ ...at, ...own, hp: 260 });
      return true;
    },
    soothe() {
      law.soften(1);
      dirty = true;
    },
    crew: () => squad.mates.length,
    gather: () => squad.gather(),
    screen(name) {
      screen = name;
    },
    say,
    sound,
  });

  // --- the player ---
  function leave(thrown = false) {
    if (!car) return;
    const c = car,
      { w, d } = size(c),
      s = Math.sin(c.yaw),
      k = Math.cos(c.yaw);
    car = undefined;
    lastCar = c;
    p.y = c.y;
    p.vy = 0;
    let found = false;
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const out = w / 2 + (c.kind === "boat" ? 1.7 : 0.75),
        x = c.x + a * k * out + b * s * (d / 2 + 0.8),
        z = c.z - a * s * out + b * k * (d / 2 + 0.8);
      // From a boat it is one step up to a quay or a pier.
      const y = c.kind === "boat" ? c.y + 1.75 : c.y;
      if (blocked(x, z, y)) continue;
      const h = c.kind === "boat" ? ground(x, z, y) : c.y;
      if (h < sea && found) continue;
      p.x = x;
      p.z = z;
      p.y = Math.max(h, sea - 1);
      found = true;
      if (h >= sea) break;
    }
    const v = Math.abs(c.v.speed);
    if (!thrown && v > 9 && !airborne(c) && c.kind !== "boat")
      harm((v - 8) * 1.6, c);
    if (c.load) c.load.hung = false;
    c.load = undefined;
    if (c.kind === "plane") {
      if (c.y > ground(c.x, c.z, c.y) + 1.5) c.burning = 2.2;
    } else if (c.kind === "heli") {
      // Without a pilot it comes down.
      if (c.y > ground(c.x, c.z, c.y) + 1.5) c.burning = 1.6;
      c.vx = c.vz = 0;
      c.v.pitch = c.v.lean = 0;
    }
    p.speed = 0;
  }
  // The car or person that E reaches.
  function closest(at: Spot & { y: number } = p) {
    if (
      at === p &&
      up() > 1 &&
      !cars.some((c) => airborne(c) && Math.abs(c.y - p.y) < 1.5)
    )
      return;
    let best: Car | RoadUser | undefined,
      range = 3;
    for (const c of [...cars, ...traffic]) {
      // Nobody throws the other one out of the car.
      if (c === friend.car) continue;
      if (
        ("dead" in c &&
          (c.dead ||
            c.hung ||
            Math.abs(c.y - at.y) > (c.kind === "boat" ? 2.3 : 1.6))) ||
        Math.abs(c.x - at.x) > 9 ||
        Math.abs(c.z - at.z) > 9
      )
        continue;
      const d = gapTo(c, at.x, at.z);
      if (d < range) {
        range = d;
        best = c;
      }
    }
    return best;
  }
  // Whoever sits in a car gets out, and does not like it.
  function evict(c: Car) {
    const owner = c.crew;
    if (owner) {
      crime(c.driver === "police" ? 24 : 8);
      const s = Math.sin(c.yaw),
        k = Math.cos(c.yaw),
        role: Role =
          c.driver === "police"
            ? "police"
            : c.driver === "army"
              ? "army"
              : c.driver === "gang"
                ? "gang"
                : "civil";
      for (let i = 0; i < owner; i++) {
        const q = person(role, c.x - k * (2 + i), c.z + s * (2 + i), {
          gang: c.gang,
          mad: 28,
        });
        if (role === "civil") scare(q);
      }
    } else if (c.kind !== "car" && inBase(c.x, c.z) && c.kind !== "jeep")
      alarm();
    // A gang wants its car back.
    if (c.gang !== undefined) {
      life.feel(c.gang, -8);
      life.anger(c.gang, c, 26);
      c.gang = undefined;
    }
  }
  // A free place next to a car.
  function beside(c: Car) {
    const { w, d } = size(c),
      s = Math.sin(c.yaw),
      k = Math.cos(c.yaw);
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = c.x + a * k * (w / 2 + 0.75) + b * s * (d / 2 + 0.8),
        z = c.z - a * s * (w / 2 + 0.75) + b * k * (d / 2 + 0.8);
      if (!blocked(x, z, c.y) && !(wet(x, z) && ground(x, z, c.y) < sea))
        return { x, y: ground(x, z, c.y + 0.3), z };
    }
    return { x: c.x, y: c.y, z: c.z };
  }
  function board(target: Car | RoadUser) {
    const wild = !("kind" in target);
    const c = wild ? loosen(target) : target;
    evict(c);
    // Nobody looks for a car they have not seen.
    if (law.stars && !seen && law.unseen > 1.5 && c !== lastCar) {
      law.unseen += patience(law.stars) * 0.45;
      say("Another car. They are looking for the old one.", 3.5);
    }
    c.crew = 0;
    c.hold = c.van = undefined;
    c.driver = undefined;
    c.vx = airborne(c) ? 0 : c.vx;
    car = c;
    if (airborne(c)) sky.fresh();
    p.canopy = p.crouch = false;
    p.x = c.x;
    p.z = c.z;
    p.y = c.y;
    loading = undefined;
    sound("motor", 0);
    if (c.kind === "tank")
      say("Fire shoots the cannon. Cars do not stop a tank.", 5);
    if (c.craft === "cargo") say(hint.hook, 7);
    else if (c.kind === "heli") say(hint.fly, 7);
    if (c.kind === "plane") say(c.craft === "jet" ? hint.jet : hint.plane, 8);
    if (c.kind === "boat") say(hint.boat, 5);
  }
  const hint = {
    fly: "Space climbs, C sinks, W and S move. The nose follows your view.",
    hook: "Hover above an empty car: G hooks it, and G again lets go.",
    plane:
      "W for speed, then Space lifts off. C sinks, S slows down. The nose follows your view.",
    jet: "W, then Space to lift off. Fire sends missiles, G drops flares.",
    boat: "W and S move, A and D steer. The city’s boats come from two stars on.",
  };
  function shopping() {
    return (
      !car &&
      !down &&
      !law.stars &&
      (far(p, places.arms) < 5 || far(p, counters.arms) < 3.6)
    );
  }
  // Straight back to a job that went wrong, without the long way.
  function onceMore() {
    const c = capers[redo ?? progress];
    if (!c || job || car || down || turf.war || law.stars || time > offer)
      return;
    return {
      label: "Try “" + c.name + "” again",
      run() {
        Object.assign(p, { ...c.at, y: 0, vy: 0, canopy: false, swim: false });
        p.hp = 100;
        trail = [];
        scan = 0;
        field.reset();
        squad.gather();
        if (redo === undefined) begin();
        else replay(redo);
      },
    };
  }
  function action(): { label: string; run: () => void } | undefined {
    if (down) return;
    if (gale.aboard || gale.stage === "on") {
      const act = gale.action();
      if (act && !busy()) return act;
    }
    if (jail.on && !car) {
      const act = jail.action();
      if (act) return act;
    }
    if (car) {
      const line = grid(),
        show = stand();
      if (show >= 0)
        return {
          label:
            meets[show].name +
            (meets[show].stake ? " · " + meets[show].stake : ""),
          run: () => enterMeet(show),
        };
      const out = land.action();
      if (out) return out;
      if (line >= 0)
        return {
          label: "Race: " + sprints[line].name + " · " + sprints[line].stake,
          run: () => race(line),
        };
      if (
        far(p, places.spray) < 4 &&
        car.kind === "car" &&
        Math.abs(car.v.speed) < 2
      ) {
        const c = car,
          price = 150;
        return {
          label: "Repair and respray · " + price,
          run() {
            if (seen && law.stars)
              return say("Not while they are watching!", 3);
            if (p.cash < price)
              return say("That costs " + price + " credits.", 3);
            p.cash -= price;
            c.hp = 260;
            c.burning = c.flat = undefined;
            c.paint = [
              0xb3122a, 0x2b6fb3, 0x3f8f4f, 0xf2eee4, 0x17191c, 0xe07b1a,
            ][Math.floor(random() * 6)];
            law.clear();
            sound("perk");
            say("New paint. Nobody is looking for this car.", 4);
            dirty = true;
          },
        };
      }
      return { label: "Get out", run: () => leave() };
    }
    const seek = inquiry();
    if (seek) return seek;
    const next = capers[progress];
    if (!job && !turf.war && next && far(p, next.at) < 3 && p.y < 1) {
      return {
        label: "Start “" + next.name + "”",
        run() {
          if (law.stars) return say("Lose the police first.", 3);
          begin();
        },
      };
    }
    if (atTable()) {
      const h = heists[target()],
        k = part();
      return {
        label:
          k < 2
            ? "Prepare: “" + h.prep[k].name + "”"
            : "Start “" + h.name + "”",
        run() {
          if (law.stars) return say("Lose the police first.", 3);
          strike();
        },
      };
    }
    const threads =
        (far(p, places.threads) < 3 || far(p, counters.threads) < 3) && p.y < 1,
      wanted = law.stars > 0,
      // The safe house and every home of the player.
      inside = far(p, places.safe) < 3 || estate.wear();
    if (threads || ((wanted || talk.wanted) && inside))
      return {
        label: threads ? "New clothes · " + fitting : "Change clothes",
        run() {
          if (wanted && (seen || law.unseen < 1.5))
            return say("Not while they are watching!", 3);
          const price = threads ? fitting : 0;
          if (p.cash < price)
            return say("That costs " + price + " credits.", 3);
          p.cash -= price;
          // The uniform hangs at the police station.
          outfit = (outfit + 1) % uniform;
          dirty = true;
          sound("perk");
          if (wanted) law.soften(3);
          say(
            outfits[outfit].name +
              (!wanted
                ? "."
                : law.stars
                  ? ". They still look for you, but less."
                  : ". Nobody recognises you."),
            4,
          );
        },
      };
    if (columns.some((q) => far(q, p) < 2) && up() < 1 && !law.stars)
      return {
        label: "Read the paper",
        run: () => void (screen = "paper"),
      };
    if (!job && far(p, counters.noodles) < 2.8 && p.hp < 100)
      return {
        label: "A bowl of noodles · 15",
        run() {
          if (p.cash < 15) return say("That costs 15 credits.", 3);
          p.cash -= 15;
          p.hp = 100;
          dirty = true;
          sound("perk");
          say("Slow noodles, fast recovery.", 3);
        },
      };
    const deal = estate.action();
    if (deal) return deal;
    if (far(p, gym) < 2.6 && !sweat && !law.stars)
      return {
        label: "Work out",
        run() {
          if (skill.levels[stamina] === peak)
            return say("You are as fit as it gets.", 3);
          if (time < fit) return say("Your legs need a short rest.", 3);
          sweat = session;
        },
      };
    if (ring.mark()) return { label: "Take down", run: () => ring.takedown() };
    const aid = squad.help() ?? friend.help();
    if (aid) return aid;
    const hood = contacts.findIndex((q) => far(p, q) < 2.6 && p.y < 1),
      gang = hood < 0 ? -1 : turf.owner[hood];
    if (gang === ours && turf.till[hood] >= 1 && !turf.war)
      return {
        label: "Collect " + Math.floor(turf.till[hood]) + " credits",
        run() {
          p.cash += turf.collect(hood);
          sound("pickup");
          dirty = true;
        },
      };
    if (
      gang >= 0 &&
      gang !== ours &&
      !turf.war &&
      life.standing.mood(gang) !== "friendly"
    ) {
      const sour = life.standing.mood(gang) === "hostile",
        price = sour ? 600 : 250;
      return {
        label:
          (sour ? "Make peace with " : "Pay respect to ") +
          named(gang) +
          " · " +
          price,
        run() {
          if (p.cash < price)
            return say("That costs " + price + " credits.", 3);
          p.cash -= price;
          life.feel(gang, sour ? -30 - life.standing.score[gang] : 20);
          for (const q of people) if (q.gang === gang) q.mad = 0;
          sound("perk");
          dirty = true;
        },
      };
    }
    const join =
      gale.action() ??
      squad.recruit() ??
      events.action() ??
      odd.action() ??
      land.action();
    if (join) return join;
    if (inside && !law.stars)
      return {
        label: "Rest and save",
        run() {
          p.hp = 100;
          dirty = true;
          estate.rest();
          sound("level");
          say("Rested. Your things are safe here.", 4);
        },
      };
    // One load of guns for every visit to the base.
    if (!looted && far(p, armoury) < 3.5)
      return {
        label: "Take army weapons",
        run() {
          looted = dirty = true;
          owned.add(1);
          owned.add(rocket);
          reserve[1] += 120;
          reserve[rocket] += 3;
          p.armour = 100;
          p.gun = 1;
          loading = undefined;
          sound("loaded", 1);
          say("Carbine, rocket launcher and a vest.", 5);
        },
      };
    if (far(p, refuge) < 2.6 && p.y < 1 && (p.hp < 100 || p.armour < 50))
      return {
        label: "First aid and a vest · 80",
        run() {
          if (p.cash < 80) return say("That costs 80 credits.", 3);
          p.cash -= 80;
          p.hp = 100;
          p.armour = Math.max(p.armour, 50);
          dirty = true;
          sound("perk");
        },
      };
    const till = tills.findIndex((q, i) => shut[i] <= time && far(p, q) < 3);
    if (till >= 0 && !robbing)
      return {
        label:
          (gale.dark(tills[till].x, tills[till].z)
            ? "Empty the dark "
            : "Rob the ") + tills[till].name,
        run() {
          robbing = { i: till, left: 5 };
          // No alarm without power. Only the watchman can see it.
          if (gale.taking(tills[till]))
            return say("No alarm in the dark. Mind the torch outside.", 5);
          say("Stay by the door until the bag is full.", 5);
          crime(16);
        },
      };
    const c = closest();
    if (!c) return onceMore();
    const name =
      "kind" in c && c.craft
        ? crafts[c.craft].name
        : "kind" in c && c.kind !== "car"
          ? c.kind === "jeep"
            ? "army jeep"
            : c.kind === "tank"
              ? "tank"
              : "helicopter"
          : "livery" in c && c.livery
            ? { medic: "ambulance", fire: "fire engine" }[c.livery]
            : models[c.model].name;
    return { label: "Take the " + name, run: () => board(c) };
  }
  function buy(i: number) {
    const s = stock[i];
    if (!s || !shopping()) return false;
    if (p.cash < s.price) {
      say("That costs " + s.price + " credits.", 2.5);
      sound("tick");
      return false;
    }
    p.cash -= s.price;
    if (s.extra !== undefined) {
      if (kit.has(s.extra)) {
        p.cash += s.price;
        say("You have that already.", 2.5);
        return false;
      }
      kit.add(s.extra);
      if (s.extra === drums) say("It counts from the next reload.", 3);
    } else if (s.gun < 0) p.armour = 100;
    else {
      owned.add(s.gun);
      reserve[s.gun] += s.rounds;
      p.gun = s.gun;
      loading = undefined;
    }
    sound("loaded", Math.max(0, voice(s.gun)));
    dirty = true;
    return true;
  }
  const ready = (g: number) =>
    owned.has(g) && !!(strikes[g] || weapons[g].mag || reserve[g] > 0);
  // The weapon in use. Drivers only have a hand free for the short guns.
  const armed = () => (car && p.gun !== 4 && p.gun !== twins ? 0 : p.gun);
  // The number keys: one kind each, and again for the next of that kind.
  function pick(slot: number) {
    const list = (slots[slot] ?? []).filter(ready);
    if (!list.length) return;
    const next = list[(list.indexOf(p.gun) + 1) % list.length];
    if (next === p.gun) return;
    p.gun = next;
    loading = undefined;
    cool = Math.max(cool, 0.2);
    sound("gate");
  }
  function cycle(n = 1) {
    const list = order.filter(ready);
    const i = list.indexOf(p.gun);
    p.gun = list[(i + n + list.length) % list.length] ?? 0;
    loading = undefined;
    cool = Math.max(cool, 0.25);
    sound("gate");
  }
  function swim(dt: number, input: Input) {
    const l = Math.max(1, Math.hypot(input.forward, input.right)),
      s = Math.sin(p.yaw),
      k = Math.cos(p.yaw),
      v = (input.run ? 3.3 : 2.1) + skill.levels[stamina] * 0.2,
      f = (input.forward / l) * v * dt,
      r = (input.right / l) * v * dt,
      went = walk(p, r * k - f * s, -r * s - f * k);
    p.crouch = p.aiming = p.canopy = false;
    p.vy = 0;
    p.speed += (went / Math.max(dt, 1e-3) - p.speed) * Math.min(1, dt * 6);
    p.phase += dt * (2 + p.speed);
    const floor = ground(p.x, p.z, p.y),
      afloat = sea - 1.32;
    if (floor > afloat) {
      // Up the sand, or over the edge of a quay.
      p.y = Math.min(floor, p.y + dt * (floor > sea + 0.4 ? 4.5 : 1.6));
      if (p.y >= floor - 0.01) p.swim = false;
    } else p.y += (afloat - p.y) * Math.min(1, dt * 5);
  }
  function onFoot(dt: number, input: Input) {
    if (p.swim) return swim(dt, input);
    const f = input.forward,
      r = input.right,
      l = Math.max(1, Math.hypot(f, r)),
      s = Math.sin(p.yaw),
      k = Math.cos(p.yaw),
      floor = ground(p.x, p.z, p.y),
      standing = p.y <= floor + 0.02;
    p.crouch = input.down && standing;
    p.aiming = input.aim && !ring.roll && !ring.grab;
    if (input.roll && standing) ring.dive(r * k - f * s, -r * s - f * k);
    const { roll } = ring,
      heavy = p.gun === minigun && input.fire,
      v = ring.grab
        ? 0
        : p.crouch
          ? 1.7 + skill.levels[stealth] * 0.14
          : input.aim || heavy
            ? 2.2
            : ring.swing
              ? 2.8
              : input.run
                ? 6.4 + skill.levels[stamina] * 0.14
                : 3.9,
      // Water in the street.
      wade = p.y < 0.5 ? 1 - gale.under(p.x, p.z) * 0.9 : 1,
      // A roll starts fast and ends at a run.
      fast = roll ? 10.5 - (roll.age / rollTime) * 5 : 0,
      dx = roll ? roll.x * fast * dt : ((r * k - f * s) / l) * v * wade * dt,
      dz = roll ? roll.z * fast * dt : ((-r * s - f * k) / l) * v * wade * dt,
      went = walk(p, dx, dz);
    p.speed += (went / Math.max(dt, 1e-3) - p.speed) * Math.min(1, dt * 12);
    p.phase += p.speed * dt * (p.speed > 2.4 ? 2.3 : 3.1);
    if (standing && input.up && p.vy <= 0) {
      p.vy = 5.8;
      sound("jump");
    } else if (
      !standing &&
      input.up &&
      !p.canopy &&
      p.vy < -3 &&
      p.y > floor + 9
    ) {
      p.canopy = true;
      sound("wind");
    }
    p.vy -= 14 * dt;
    if (p.canopy) {
      p.vy = Math.max(p.vy, -4.2);
      walk(p, -s * 5 * dt, -k * 5 * dt);
    }
    const from = p.y;
    p.y += p.vy * dt;
    const under = ground(p.x, p.z, p.y + Math.max(0, -p.vy * dt));
    if (p.y < sea - 1.2 && under < sea - 1.3) {
      p.swim = true;
      sound("splash");
      return;
    }
    // Feet stay on a slope on the way down.
    if (standing && p.vy < 0 && p.vy > -1 && under < from && from - under < 0.2)
      p.y = under;
    if (p.y > under) return;
    if (p.vy < -13 && !p.canopy) harm((-p.vy - 12) * 8, p);
    else if (p.vy < -7) sound("land");
    p.y = under;
    p.vy = 0;
    p.canopy = false;
  }
  // What the player does right now makes them better at it.
  function exercise(dt: number, input: Input) {
    if (!car) {
      if (p.swim) skill.grow(stamina, (p.speed * dt) / 4);
      else if (p.speed > 5) skill.grow(stamina, (p.speed * dt) / 15);
      else if (
        p.crouch &&
        p.speed > 0.8 &&
        !law.stars &&
        people.some(
          (q) =>
            (q.role === "army" || q.role === "crew") &&
            q.state === "post" &&
            !q.notice &&
            far(q, p) < 26,
        )
      )
        skill.grow(stealth, (p.speed * dt) / 2);
      return;
    }
    const { v } = car,
      speed = Math.abs(v.speed);
    if (airborne(car)) {
      if (car.y > 6 && speed > 5) skill.grow(flying, (speed * dt) / 100);
      return;
    }
    if (car.kind !== "car" && car.kind !== "jeep") return;
    if (speed > 6)
      skill.grow(driving, (speed * dt) / 60 + (v.skid > 0.35 ? dt * 1.2 : 0));
    if (!v.boosting && !v.cooldown && !input.boost)
      v.nitro = Math.min(1, v.nitro + dt * 0.02 * skill.levels[driving]);
  }
  // A round of squats at the beach. Any step ends it.
  function train(dt: number, input: Input): Input {
    if (!sweat) return input;
    if (
      input.forward ||
      input.right ||
      input.up ||
      input.fire ||
      law.stars ||
      far(p, gym) > 4
    ) {
      sweat = 0;
      return input;
    }
    sweat = Math.max(0, sweat - dt);
    if (!sweat) {
      fit = time + breather;
      skill.grow(stamina, 18);
      dirty = true;
      sound("perk");
      say("Good round. Stamina grows.", 3);
    }
    return { ...input, down: sweat % 1.4 < 0.7, aim: false };
  }
  function pickUp(dt: number) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.age += dt;
      if (d.age > 60) {
        drops.splice(i, 1);
        continue;
      }
      if (car || far(d, p) > 1.5 || Math.abs(d.y - p.y) > 1.5) continue;
      drops.splice(i, 1);
      sound("pickup");
      if (d.kind === "cash") p.cash += d.n;
      else {
        const g = p.gun && weapons[p.gun].mag ? p.gun : owned.has(4) ? 4 : 0;
        reserve[g] += weapons[g].mag;
        say(g ? "+" + weapons[g].mag + " rounds" : "Rounds", 1.6);
      }
    }
    cases.forEach((q, i) => {
      if (found.has(i) || car || far(q, p) > 1.8 || up() > 2) return;
      found.add(i);
      p.cash += 250;
      dirty = true;
      sound("victory");
      say("Hidden case " + found.size + " of " + cases.length + " · +250", 4);
    });
    if (robbing) {
      const q = tills[robbing.i];
      gale.taking(q);
      if (far(q, p) > 6 || car) {
        robbing = undefined;
        say("You left without the money.", 3);
      } else if ((robbing.left -= dt) <= 0) {
        const n = 180 + Math.floor(random() * 220);
        p.cash += n;
        shut[robbing.i] = time + 240;
        const quiet = gale.dark(q.x, q.z);
        if (!quiet) crime(12);
        robbing = undefined;
        sound("spree", 1);
        say("+" + n + " credits." + (quiet ? "" : " Now run!"), 4);
      }
    }
  }
  function arrest(dt: number) {
    const slow = car ? Math.abs(car.v.speed) < 1.6 : p.speed < 2.2;
    const hand =
      law.stars > 0 &&
      slow &&
      up() < 2 &&
      (!car || car.kind === "car") &&
      people.some(
        (q) =>
          q.role === "police" &&
          q.state === "fight" &&
          (car ? gapTo(car, q.x, q.z) < 1.6 : far(q, p) < 2),
      );
    caught = hand ? caught + dt : Math.max(0, caught - dt * 2);
    if (caught > (car ? 2.6 : 1.6) && !turf.war) lose("caught");
  }
  function roads(dt: number) {
    if ((flow -= dt) <= 0) {
      flow = 1;
      // Roads that end at the base carry no traffic up to its fence.
      const dead = (b: RoadUser) =>
        (b.axis === 400 || b.axis === 500) &&
        (b.vertical ? b.z : b.x) > 206 &&
        (b.vertical ? b.z : b.x) < 694;
      traffic = fleet(p.x, p.z, traffic).filter(
        (b) =>
          (!dead(b) || (far(b, p) < 90 && !inBase(b.x, b.z, 9))) &&
          b.x > coast - 8 &&
          (b.x < edge + 8 || Math.abs(b.z) > 1000) &&
          !(Math.hypot(b.x, b.z) < 20),
      );
      if (few) traffic = traffic.filter((b) => far(b, p) < 170);
    }
    // The streets stay clear for a race.
    if (
      (road.run || derby.now || meet.now || stage()?.trail || stage()?.beat) &&
      traffic.length
    )
      traffic = [];
    advanceFleet(
      traffic,
      car && car.y < 2 && car.x < edge
        ? box(car)
        : { x: p.x, z: p.y > 2 ? Infinity : p.z, w: 0.8, d: 0.8 },
      dt,
      [
        ...cars.filter((c) => c !== car && c.y < 2 && c.x < edge + 20).map(box),
        ...people
          .filter((q) => far(q, p) < 80)
          .map((q) => ({ x: q.x, z: q.z, w: 0.7, d: 0.7 })),
        // The end of the roads at the shore and at the base.
        shoreline,
        eastline,
        { x: 450, z: fence.z0 - 5, w: 120, d: 1 },
        { x: 450, z: fence.z1 + 5, w: 120, d: 1 },
        { x: fence.x0 - 5, z: 450, w: 1, d: 120 },
        { x: fence.x1 + 5, z: 450, w: 1, d: 120 },
      ],
      time,
    );
  }
  function gateWork(dt: number) {
    // Army vehicles open the barrier. Anything fast breaks it.
    const at = (c: Spot, r: number) => far(c, barrier) < r;
    if (car && at(car, 9) && !broken) {
      if (car.kind === "jeep" && !law.stars) gateUp = 1.5;
      else if (Math.abs(car.v.speed) > 7 || car.kind === "tank") {
        broken = true;
        sound("thud", 1);
        alarm();
      }
    }
    for (const c of cars) if (c.driver === "army" && at(c, 12)) gateUp = 1;
    gateUp = Math.max(0, gateUp - dt);
  }

  const game = {
    player: p,
    law,
    cars,
    people,
    drops,
    shells,
    mag,
    reserve,
    owned,
    found,
    stats,
    get traffic() {
      return traffic;
    },
    get car() {
      return car;
    },
    get time() {
      return time;
    },
    get loading() {
      return loading === undefined
        ? undefined
        : 1 - loading / (p.gun === 2 ? 1.5 : weapons[p.gun].load || 1);
    },
    get down() {
      return down;
    },
    get seen() {
      return seen;
    },
    get caught() {
      return caught;
    },
    get robbing() {
      return robbing;
    },
    get gate() {
      return broken ? 1 : Math.min(1, gateUp);
    },
    get broken() {
      return broken;
    },
    get job() {
      return job;
    },
    medals,
    paths,
    get progress() {
      return progress;
    },
    get message() {
      return time < note.until ? note.text : "";
    },
    get banner() {
      return banner && time < banner.until ? banner : undefined;
    },
    get hood() {
      return life.here;
    },
    life,
    turf,
    squad,
    field,
    get struck() {
      return time - hits < 0.12;
    },
    // Share of the search that is over.
    get hiding() {
      return law.stars
        ? Math.min(1, law.unseen / (patience(law.stars) * law.short))
        : 0;
    },
    stage,
    goal,
    action,
    buy,
    cycle,
    pick,
    kit,
    room,
    ring,
    fire,
    skill,
    armed,
    // Which hand the next shot of two pistols comes from.
    get left() {
      return left;
    },
    hunters,
    sky,
    rings,
    week,
    shade,
    reel,
    // The second player.
    friend,
    leave: () => car && leave(),
    set level(l: Level) {
      level = l;
    },
    // Ghosts beaten in this session.
    get beaten() {
      return beaten;
    },
    get outfit() {
      return outfit;
    },
    get spin() {
      return spin;
    },
    // Where the red dot falls.
    get dot() {
      if (!sightLine || car || !kit.has(laser) || strikes[p.gun]) return;
      if (!extras[laser].fits.includes(p.gun)) return;
      const hit = cast(sightLine.from, sightLine.dir, 90);
      return hit.open ? undefined : hit.at;
    },
    shopping,
    // At the wheel on a track of one's own, R goes back to the last gate.
    reload: () => void ((car && road.back()) || reload()),
    road,
    jail,
    broke,
    storm: gale,
    tell: say,
    // Give up the current job.
    get stuck() {
      return tries >= 3 && progress < capers.length;
    },
    // On to the next job, without pay.
    skip() {
      if (tries < 3 || progress >= capers.length) return;
      if (job) drop();
      medals[progress] = 0;
      progress++;
      tries = kept = offer = 0;
      dirty = true;
      banner = undefined;
    },
    abandon() {
      if (job) fail("You called it off.");
    },
    say,
    gun(i: number) {
      if (owned.has(i)) p.gun = i;
    },
    aimAt(from: Point, dir: Point) {
      sightLine = { from, dir };
    },
    // Hands over what happened since the last call.
    events() {
      const list = fx;
      fx = [];
      return list;
    },
    save(): Save {
      return {
        cash: p.cash,
        done: progress,
        step: kept || undefined,
        // Whoever is in prison wakes up at home, with everything.
        guns: stash?.guns ?? [...owned],
        breaks: [...broke],
        storm: gale.save(),
        reserve: [...reserve],
        armour: Math.round(p.armour),
        cases: [...found],
        standing: life.standing.score.map(Math.round),
        turf: turf.save(),
        squad: squad.save(),
        kit: [...kit],
        outfit,
        best: courses.map((_, i) => rings.best[i] ?? null),
        heists: scored,
        estate: estate.save(),
        calls: [...calls],
        won: [...won],
        jumps: [...leaps.done],
        helped: events.count,
        whole,
        skills: skill.save(),
        drags: dragged,
        drifts: [...slides],
        medals: Array.from({ length: progress }, (_, i) => medals[i] ?? 1),
        paths: { ...paths },
        ...odd.save(),
        ...station.save(),
        ...land.save(),
        ...talk.save(),
        ...week.save(),
      };
    },
    // Whether something worth saving happened.
    changed() {
      const was = [
        life.changed,
        turf.changed,
        squad.changed,
        estate.changed,
        events.changed,
        tuner.changed,
        odd.changed,
        station.changed,
        land.changed,
        talk.changed,
        week.changed,
        dirty,
      ].some(Boolean);
      dirty = false;
      return was;
    },
    // Puts things somewhere, for tests and pictures.
    place(x: number, z: number, y = soil({ x, z })) {
      Object.assign(p, { x, z, y, vy: 0, swim: false });
      if (car) Object.assign(car, { x, z, y });
      scan = 0;
      trail = [];
      field.reset();
    },
    make,
    person,
    begin,
    alarm,
    blast,
    film,
    opened,
    // The lines of a panel: the phone, the plan of a heist, the desk of a firm
    // or the radio of an ambulance.
    planning: () =>
      asked() ?? handy.rows() ?? tuner.rows() ?? planning() ?? desk(),
    phone: handy,
    get finished() {
      return whole;
    },
    derby,
    meet,
    get dragged() {
      return dragged;
    },
    slides,
    leaps,
    street: events,
    odd,
    station,
    land,
    talk,
    guise,
    // Roads that can still be closed in this chase.
    get roads() {
      return stage()?.wreck && car ? (job!.roads ?? 0) : 0;
    },
    calls,
    won,
    tally,
    whole: () => portion(tally()),
    get mark() {
      return mark;
    },
    set mark(at: Spot | undefined) {
      mark = at;
    },
    // Which screen the phone asks for, once.
    get screen() {
      const was = screen;
      screen = undefined;
      return was;
    },
    choose,
    estate,
    // The heists: finished parts, and whether the table has something.
    get heists() {
      return scored;
    },
    get invited() {
      return progress >= invited;
    },
    step(dt: number, input: Input, world: World) {
      // The world holds its breath during a scene.
      if (film.now) return film.step(dt);
      time += dt;
      night = world.dark ?? 0;
      damp = world.rain;
      if ((scan -= dt) <= 0) {
        scan = 0.25;
        const other = friend.body ?? p;
        near = world.blocks.filter(
          (b) =>
            (Math.abs(b.x - p.x) < b.w / 2 + 125 &&
              Math.abs(b.z - p.z) < b.d / 2 + 125) ||
            (Math.abs(b.x - other.x) < b.w / 2 + 60 &&
              Math.abs(b.z - other.z) < b.d / 2 + 60),
        );
        const closed = !broken && gateUp <= 0 ? [barrier] : [];
        if (closed.length && far(p, barrier) < 160) near.push(barrier);
        if (atRock(p.x, p.z) && !(jail.on && jail.open())) near.push(gateBlock);
        // Doors shut again behind whoever leaves without a job.
        const plot = plotAt(p.x, p.z);
        if (!job && plot !== 0 && plot !== 1) opened.clear();
        for (const [name, d] of Object.entries(doors))
          if (!opened.has(name as Door) && far(p, d) < 160) near.push(d);
        // Cars only care about what stands on the ground.
        solid = near.filter((b) => {
          const y = Math.max(0, soil(b));
          return (b.base ?? 0) < y + 1.85 && tall(b) > y + 0.2;
        });
        // Feet walk up a ramp like up a stair. Cars have their own slope.
        for (const b of slices) if (far(p, b) < 160) near.push(b);
        for (const b of road.stairs) if (far(p, b) < 160) near.push(b);
        // The wagons move by themselves in between.
        if (inland(p.x, p.z)) near.push(...land.train);
      } else if (gateUp > 0 || broken) {
        near = near.filter((b) => b !== barrier);
        solid = solid.filter((b) => b !== barrier);
      }
      staff();
      moor();
      stands();
      stable();
      seen = false;
      cool -= dt;
      ringing = Math.max(0, ringing - dt);
      p.calm += dt;
      if (down) {
        friend.step(dt, world.second ?? still);
        if ((down.left -= dt) <= 0) revive();
        crowd(dt);
        motors(dt);
        fly(dt);
        return;
      }
      p.yaw = input.yaw;
      p.pitch = input.pitch;
      if (loading !== undefined && (loading -= dt) <= 0) {
        const need = room(p.gun) - mag[p.gun],
          n = p.gun ? Math.min(need, reserve[p.gun]) : need;
        mag[p.gun] += n;
        if (p.gun) reserve[p.gun] -= n;
        loading = undefined;
        sound("loaded", voice(p.gun));
      }
      roads(dt);
      gateWork(dt);
      if (car) {
        const c = car,
          stood = { x: c.x, z: c.z, yaw: c.yaw };
        p.aiming = input.aim;
        if (c.kind === "tank") {
          crush(c, dt, input.forward, input.right);
          c.turret += clamp(turn(c.turret, input.yaw), -1.6 * dt, 1.6 * dt);
        } else if (c.kind === "heli") hover(c, dt, input);
        else if (c.kind === "plane") glide(c, dt, input, skyward(c));
        else if (c.kind === "boat")
          sail(c, dt, input, time, {
            blocked,
            hit: (n) => {
              wound(c, n);
              sound("thud", 1, c);
            },
          });
        else {
          drive(
            c,
            c.model,
            c.v,
            // A burst tyre pulls to one side and takes the speed.
            c.flat && c.v.speed > 13
              ? Math.min(0, input.forward)
              : meet.gas(input.forward, dt),
            clamp(
              input.right + (c.flat ?? 0) * Math.min(0.3, c.v.speed * 0.03),
              -1,
              1,
            ),
            false,
            world.rain,
            dt,
            around(c),
            false,
            input.up,
            // The strip is for engines, not for bottles.
            input.boost && !meet.now?.rival,
            false,
            tune(c.mods),
          );
          if (c.v.impact > 6) {
            const soft = skill.less(driving, 0.08);
            wound(c, (c.v.impact - 4) * 3 * soft);
            harm(Math.max(0, c.v.impact - 14) * 0.8 * soft, c);
            sound("thud", 1);
          }
        }
        if (derby.red || meet.red) {
          c.v.speed = c.vx = c.vz = 0;
          Object.assign(c, { x: stood.x, z: stood.z, yaw: stood.yaw });
        }
        bump(c);
        leap(dt);
        if (car) Object.assign(p, { x: c.x, y: c.y, z: c.z });
        p.speed = Math.abs(c.v.speed);
        if (car) exercise(dt, input);
      } else {
        onFoot(dt, train(dt, input));
        exercise(dt, input);
      }
      friend.step(dt, world.second ?? still);
      ring.step(dt);
      fire.step(dt);
      spin =
        input.fire && !car && p.gun === minigun
          ? Math.min(0.5, spin + dt)
          : Math.max(0, spin - dt * 0.6);
      if (input.fire && car?.livery === "fire") hose(dt, input);
      else if (input.fire) shoot();
      if (input.trigger && !held && !barricade() && !sky.drop())
        stats.chain = Math.max(stats.chain, fire.detonate());
      held = !!input.trigger;
      if (!trail.length || far(trail.at(-1)!, p) > 1.6) {
        trail.push({ x: p.x, z: p.z });
        if (trail.length > 45) trail.shift();
      }
      streets();
      life.step(dt);
      turf.step(dt);
      squad.step(dt);
      estate.step(dt);
      events.step(dt);
      odd.step(dt);
      land.step(dt);
      station.step();
      law.short = station.rank > 2 ? 0.75 : 1;
      if (mark && far(mark, p) < 12) mark = undefined;
      complete(dt);
      crowd(dt);
      motors(dt);
      fly(dt);
      patrol(dt);
      sky.step(dt);
      circuit(dt);
      road.step(dt);
      jail.step(dt);
      gale.step(dt);
      hunters.step(dt);
      const badge = hunters.badge();
      if (badge !== undefined) hunters.take(badge);
      arrest(dt);
      if (law.update(dt, seen, p.x, p.z)) {
        say(talk.lost(), 5);
        week.add("escape");
        sound("level");
      }
      talk.step(dt, !!world.radio, land.peak, () => portion(tally()));
      for (const c of cars.slice())
        if (c.tag === "lookout" && c !== car && (c.there || far(c, p) > 210))
          remove(cars, c);
      pickUp(dt);
      work(dt);
      tracks(dt);
      // Wounds close up to half by themselves.
      const well = 50 + skill.levels[stamina] * 5;
      if (p.calm > 7 && p.hp < well && !down)
        p.hp = Math.min(well, p.hp + dt * 5);
    },
  };
  return game;
}
export type Game = ReturnType<typeof heat>;
