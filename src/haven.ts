// The safe house, the people worth saving and the way out of a run.
import type { Block, Ladder, Solids } from "./heights";
import { platform, seam } from "./depths";
import { camp } from "./wilds";

export type Place = { x: number; y: number; z: number };
export const yard = { x: 28, z: -28, w: 34, d: 30 };
export const door = { x: yard.x - yard.w / 2, z: yard.z + 5, w: 5.2 };
export const bench = { x: 41.6, y: 0, z: -38.6 },
  chest = { x: 36.6, y: 0, z: -40.6 },
  radio = { x: 42.8, y: 0, z: -32 },
  perch = { x: 14.8, y: 2.6, z: -39.2 };
// Tools for fitting out a car, just inside the gate.
export const garage = { x: 15.2, y: 0, z: -19.4 };
// Where the helicopter comes down.
export const pad = { x: 252, y: 0, z: 28, r: 15 };
export const flight = 90,
  stand = 60;
export const inYard = (x: number, z: number, grow = 0) =>
  Math.abs(x - yard.x) < yard.w / 2 + grow &&
  Math.abs(z - yard.z) < yard.d / 2 + grow;

const parts: (Place & { name: string; where: string })[] = [
  {
    name: "Antenna",
    where: "on a tall roof in the city",
    x: 202,
    y: 36.3,
    z: -22,
  },
  {
    name: "Battery",
    where: "at Harbour Row station",
    x: 203,
    y: platform,
    z: -98.6,
  },
  {
    name: "Transmitter",
    where: "at the research camp",
    x: camp.x + 6,
    y: 0,
    z: camp.z - 9,
  },
  { name: "Copper coil", where: "in the mine", x: 826, y: seam, z: 240 },
];
export type Role = "mechanic" | "trader" | "guard";
const people: (Place & {
  name: string;
  role: Role;
  where: string;
  home: Place;
})[] = [
  {
    name: "Mara",
    role: "mechanic",
    where: "in an open building",
    x: 88,
    y: 8.3,
    z: 24,
    home: { x: 38.8, y: 0, z: -36.6 },
  },
  {
    name: "Idris",
    role: "trader",
    where: "at Westgate station",
    x: -240,
    y: platform,
    z: -99,
    home: { x: 32.4, y: 0, z: -39.4 },
  },
  {
    name: "Wren",
    role: "guard",
    where: "at the research camp",
    x: camp.x - 9,
    y: 0,
    z: camp.z + 6,
    home: { x: 14.6, y: 2.6, z: -38.4 },
  },
];
export const offers = [
  { item: "3 flares", cost: 3 },
  { item: "first aid", cost: 4 },
  { item: "3 grenades", cost: 6 },
  { item: "2 rockets", cost: 9 },
] as const;
export const grades = 3;
// Every upgrade adds damage and rounds, and shortens the reload.
export const tuned = (level: number) => ({
  damage: 1 + 0.2 * level,
  mag: 1 + 0.2 * level,
  load: 1 - 0.12 * level,
});
export const price = (level: number, helped: boolean) =>
  Math.round([8, 14, 22][level] * (helped ? 0.75 : 1));

export function compound() {
  const blocks: Block[] = [],
    ladders: Ladder[] = [],
    wall = 0x6e706a,
    wood = 0x6b5238;
  const box = (
    x: number,
    z: number,
    w: number,
    d: number,
    lo: number,
    h: number,
    look: number,
    more: Partial<Block> = {},
  ) => blocks.push({ x, z, w, d, lo, h, look, ...more });
  const { x, z, w, d } = yard,
    high = 3.2;
  box(x, z - d / 2, w + 0.4, 0.4, 0, high, wall);
  box(x, z + d / 2, w + 0.4, 0.4, 0, high, wall);
  box(x + w / 2, z, 0.4, d, 0, high, wall);
  // The gap in the west wall takes the gate.
  const from = z - d / 2,
    to = z + d / 2,
    a = door.z - door.w / 2,
    b = door.z + door.w / 2;
  box(door.x, (from + a) / 2, 0.4, a - from, 0, high, wall);
  box(door.x, (b + to) / 2, 0.4, to - b, 0, high, wall);
  for (const p of [a - 0.2, b + 0.2])
    box(door.x, p, 0.7, 0.7, 0, 3.7, 0x4b4e4a);
  // An open shed over the workbench, the chest and the radio.
  box(39.5, -35.6, 10.6, 13.6, 3.3, 3.5, 0x4d5a5c, { deck: true });
  for (const [px, pz] of [
    [34.5, -42.2],
    [34.5, -35.6],
    [34.5, -29.1],
    [44.3, -29.1],
  ])
    box(px, pz, 0.24, 0.24, 0, 3.3, wood);
  box(bench.x, bench.z - 2.4, 4, 0.9, 0, 0.95, wood);
  box(chest.x, chest.z - 1.5, 1.5, 0.8, 0, 0.75, 0x39503f);
  box(radio.x + 1.4, radio.z, 0.8, 2.4, 0, 0.9, 0x4a4f52);
  box(radio.x + 1.5, radio.z, 0.5, 1.1, 0.9, 1.5, 0x23292b);
  for (const pz of [-15.8, -18.6]) {
    box(42.6, pz, 2.2, 1.1, 0, 0.5, 0x5b6156);
    box(43.4, pz, 0.5, 0.9, 0.5, 0.62, 0xa9a48f);
  }
  // The lookout beside the gate.
  box(perch.x, perch.z, 5, 5, 2.4, perch.y, wood, { deck: true });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(perch.x + sx * 2.2, perch.z + sz * 2.2, 0.22, 0.22, 0, 2.4, wood);
  ladders.push({
    x: perch.x + 2.7,
    z: perch.z,
    lo: 0,
    hi: perch.y,
    nx: -1,
    nz: 0,
    foot: { x: perch.x + 3.5, y: 0, z: perch.z },
    head: { x: perch.x + 1.5, y: perch.y, z: perch.z },
  });
  box(12.4 + 0.6, garage.z, 0.8, 2.2, 0, 0.95, 0x8c2f22);
  for (const [sx, sz, sw, sd] of [
    [9.6, -31.5, 1.2, 4],
    [9.6, -14.5, 1.2, 4],
  ])
    box(sx, sz, sw, sd, 0, 0.9, 0x8a7a58);
  return { blocks, ladders };
}
type Player = Place & {
  hp: number;
  gun: number;
  scrap: number;
  flares: number;
};
export function refuge(
  player: Player,
  world: Solids,
  hooks: {
    cue: (event: string, gun: number) => void;
    alarm: (seconds: number) => void;
    // Living zombies within some metres of a point.
    close: (at: Place, r: number) => number;
    powered: () => boolean;
    // The gate as it stands now, or nothing when open or broken.
    gate: () => { hp: number } | undefined;
    shut: (hp: number) => void;
    open: () => void;
    // The gun in hand that could go on the bench or into the chest.
    gunName: (gun: number) => string;
    take: (gun: number) => void;
    supply: (offer: number) => void;
    service: (dt: number) => void;
    // The next part for the car parked closest, or nothing without a car.
    garage: () =>
      { name?: string; cost?: number; fit?: () => void } | undefined;
    // Whether a gun can be stored and improved.
    holds: (gun: number) => boolean;
    snipe: (from: Place) => boolean;
    swarm: (at: Place) => void;
  },
) {
  // Spots are given roughly. Move each to the nearest free floor.
  const settle = <P extends Place>(p: P): P => {
    for (let i = 0; i < 160; i++) {
      const x = p.x + Math.sin(i * 2.4) * i * 0.04,
        z = p.z + Math.cos(i * 2.4) * i * 0.04,
        y = world.floor(x, z, p.y + 0.4);
      if (Math.abs(y - p.y) < 0.8 && world.fits(x, z, y, 1.8, 0.5))
        return { ...p, x, z, y };
    }
    return p;
  };
  const pieces = parts.map((p) => ({ ...settle(p), found: false })),
    folk = people.map((p) => ({ ...settle(p), safe: false, home: p.home })),
    tune = Array<number>(10).fill(0),
    store: number[] = [];
  const state = {
    // Seconds until the helicopter lands, and seconds held so far.
    eta: 0,
    held: 0,
    stage: "search" as "search" | "flight" | "hold" | "board" | "away",
    strength: 0,
    broken: false,
    offer: 0,
  };
  let watch = 0,
    wave = 0,
    shot = 0;
  const near = (a: Place, r: number, up = 1.6) =>
    Math.hypot(a.x - player.x, a.z - player.z) < r &&
    Math.abs(a.y - player.y) < up;
  const has = (role: Role) => folk.some((f) => f.role === role && f.safe);
  const most = () => 260 + 180 * state.strength;
  const pay = (n: number) => {
    if (player.scrap < n) {
      hooks.cue("lost", 0);
      return false;
    }
    player.scrap -= n;
    hooks.cue("pickup", 0);
    return true;
  };
  function action(): { label: string; run: () => void } | undefined {
    for (const p of pieces)
      if (!p.found && near(p, 2))
        return {
          label: "Take " + p.name.toLowerCase(),
          run() {
            p.found = true;
            hooks.cue("pickup", 0);
          },
        };
    for (const f of folk)
      if (!f.safe && near(f, 2.4)) {
        const clear = !hooks.close(f, 9);
        return {
          label: clear
            ? "Send " + f.name + " to the safe house"
            : f.name + " · clear the area first",
          run() {
            if (!clear) return;
            f.safe = true;
            player.scrap += 5;
            hooks.cue("victory", 0);
          },
        };
      }
    if (state.stage === "board" && near({ ...pad, y: player.y }, 6))
      return {
        label: "Board the helicopter",
        run() {
          state.stage = "away";
          hooks.cue("victory", 0);
        },
      };
    if (!inYard(player.x, player.z, 3) || player.y < -1) return;
    const g = hooks.gate(),
      at = { x: door.x, y: 0, z: door.z };
    if (near(at, 3.4)) {
      if (g && g.hp < most() * 0.6 && player.scrap >= 3)
        return {
          label: "Repair gate · 3 scrap",
          run() {
            if (pay(3)) g.hp = most();
          },
        };
      if (g) return { label: "Open gate", run: hooks.open };
      if (state.broken)
        return {
          label: "Rebuild gate · 6 scrap",
          run() {
            if (!pay(6)) return;
            state.broken = false;
            hooks.shut(most());
          },
        };
      return {
        label: "Close gate",
        run() {
          hooks.shut(most());
          hooks.cue("gate", 0);
        },
      };
    }
    if (near(garage, 1.8)) {
      const part = hooks.garage();
      if (!part) return { label: "Park a car by the gate first", run() {} };
      const { name, cost = 0, fit } = part;
      if (!fit) return { label: "This car has everything", run() {} };
      return {
        label: `Fit ${name} to the car · ${cost} scrap`,
        run() {
          if (pay(cost)) fit();
        },
      };
    }
    if (near(chest, 1.9)) {
      if (player.gun > 0 && hooks.holds(player.gun) && store.length < 5)
        return {
          label: "Store " + hooks.gunName(player.gun),
          run() {
            store.push(player.gun);
            hooks.take(0);
          },
        };
      if (store.length)
        return {
          label: "Take " + hooks.gunName(store[0]),
          run() {
            const gun = store.shift()!;
            hooks.take(gun);
          },
        };
      return { label: "Storage is empty", run() {} };
    }
    if (near(bench, 2)) {
      if (!hooks.holds(player.gun)) return;
      const level = tune[player.gun],
        name = hooks.gunName(player.gun);
      if (level >= grades) {
        if (state.strength >= grades)
          return { label: name + " is at its best", run() {} };
        const cost = 8 + 4 * state.strength;
        return {
          label: `Stronger gate · ${cost} scrap`,
          run() {
            if (!pay(cost)) return;
            state.strength++;
            const now = hooks.gate();
            if (now) now.hp = most();
          },
        };
      }
      const cost = price(level, has("mechanic"));
      return {
        label: `Upgrade ${name} to ${level + 1} · ${cost} scrap`,
        run() {
          if (pay(cost)) tune[player.gun]++;
        },
      };
    }
    if (near(radio, 2)) {
      const found = pieces.filter((p) => p.found).length;
      if (state.stage !== "search") return;
      if (found < pieces.length)
        return {
          label: `Radio · ${found} of ${pieces.length} parts`,
          run() {},
        };
      if (!hooks.powered())
        return { label: "Radio · start Mercy Cross generator", run() {} };
      return {
        label: "Call the helicopter",
        run() {
          state.stage = "flight";
          state.eta = flight;
          hooks.cue("go", 0);
          hooks.alarm(8);
        },
      };
    }
    const idris = folk[1];
    if (idris.safe && near(idris.home, 2.2)) {
      const o = offers[state.offer];
      return {
        label: `Buy ${o.item} · ${o.cost} scrap`,
        run() {
          if (!pay(o.cost)) return;
          hooks.supply(state.offer);
          state.offer = (state.offer + 1) % offers.length;
        },
      };
    }
  }
  function update(dt: number) {
    shot -= dt;
    if (has("mechanic")) {
      const g = hooks.gate();
      if (g) g.hp = Math.min(most(), g.hp + 7 * dt);
      hooks.service(dt);
    }
    if (has("guard") && (watch -= dt) <= 0) {
      watch = 0.95;
      if (
        Math.hypot(player.x - yard.x, player.z - yard.z) < 95 &&
        hooks.snipe({ ...perch, y: perch.y + 1.5 })
      )
        shot = 0.09;
    }
    if (state.stage === "flight") {
      if ((state.eta -= dt) > 0) return;
      state.eta = 0;
      state.stage = "hold";
      hooks.cue("horde", 0);
    }
    if (state.stage !== "hold") return;
    if (!near({ ...pad, y: 0 }, pad.r, 3)) return;
    state.held += dt;
    if ((wave -= dt) <= 0) {
      wave = 12;
      hooks.swarm(pad);
      hooks.alarm(6);
    }
    if (state.held >= stand) {
      state.stage = "board";
      hooks.cue("victory", 0);
    }
  }
  // The next thing to do, and where.
  function goal(): { text: string; at?: Place } {
    const { stage } = state;
    if (stage === "away") return { text: "" };
    if (stage === "board") return { text: "Board the helicopter", at: pad };
    if (stage === "hold")
      return near({ ...pad, y: 0 }, pad.r, 3)
        ? {
            text: `Hold the landing site ${Math.ceil(stand - state.held)} s`,
            at: pad,
          }
        : { text: "Get back to the landing site", at: pad };
    if (stage === "flight")
      return {
        text: `Helicopter in ${Math.ceil(state.eta)} s · reach the landing site`,
        at: pad,
      };
    const left = pieces.filter((p) => !p.found);
    if (left.length) {
      // Whichever is closest from here.
      const away = (p: Place) => Math.hypot(p.x - player.x, p.z - player.z),
        next = left.reduce((a, b) => (away(b) < away(a) ? b : a));
      return {
        text: `Radio parts ${pieces.length - left.length}/${pieces.length} · ${next.name} ${next.where}`,
        at: next,
      };
    }
    if (!hooks.powered())
      return {
        text: "Start the generator at Mercy Cross",
        at: { x: 14, y: 0, z: -107.5 },
      };
    return { text: "Call the helicopter from the safe house", at: radio };
  }
  const save = () => ({
    pieces: pieces.map((p) => p.found),
    folk: folk.map((f) => f.safe),
    tune,
    store,
    state,
  });
  function load(a: ReturnType<typeof save> | undefined) {
    const flags = (v: unknown, n: number) =>
      Array.isArray(v) &&
      v.length === n &&
      v.every((b) => typeof b === "boolean");
    const level = (v: unknown, top: number) =>
      Number.isInteger(v) && (v as number) >= 0 && (v as number) <= top;
    const s = a?.state;
    if (
      !a ||
      !s ||
      !flags(a.pieces, pieces.length) ||
      !flags(a.folk, folk.length) ||
      !Array.isArray(a.tune) ||
      // Two guns came later.
      ![6, tune.length].includes(a.tune.length) ||
      !a.tune.every((v) => level(v, grades)) ||
      !Array.isArray(a.store) ||
      a.store.length > 5 ||
      !a.store.every((v) => level(v, tune.length - 1)) ||
      !["search", "flight", "hold", "board", "away"].includes(s.stage) ||
      !Number.isFinite(s.eta) ||
      !Number.isFinite(s.held) ||
      !level(s.strength, grades) ||
      !level(s.offer, offers.length - 1)
    )
      return;
    a.pieces.forEach((v, i) => (pieces[i].found = v));
    a.folk.forEach((v, i) => (folk[i].safe = v));
    a.tune.forEach((v, i) => (tune[i] = v));
    store.splice(0, store.length, ...a.store);
    Object.assign(state, {
      eta: s.eta,
      held: s.held,
      stage: s.stage,
      strength: s.strength,
      offer: s.offer,
      broken: s.broken === true,
    });
  }
  return {
    pieces,
    folk,
    tune,
    store,
    state,
    has,
    most,
    action,
    update,
    goal,
    save,
    load,
    // The guard has just fired.
    get shot() {
      return shot > 0;
    },
  };
}
export type Refuge = ReturnType<typeof refuge>;
