// What a workshop does to a car in Crosstown Heat: parts that change how it
// drives, and paint, neon and plates that change how it looks.
import type { Row } from "./phone";
import { coats, glows, tunable } from "./tuning";

export const parts = [
  {
    id: "engine",
    name: "Engine",
    line: "Pulls harder and reaches a higher speed.",
    prices: [400, 900, 1800],
  },
  {
    id: "brakes",
    name: "Brakes",
    line: "Stops in less space.",
    prices: [200, 450, 900],
  },
  {
    id: "tyres",
    name: "Tyres",
    line: "More grip in bends and at the start.",
    prices: [250, 550, 1100],
  },
  {
    id: "armour",
    name: "Armour",
    line: "Shots and crashes do less harm.",
    prices: [350, 800, 1600],
  },
] as const;
export type Part = (typeof parts)[number]["id"];
export type Mods = Record<Part, number> & { glow: number; plate: number };
export const colours = coats.slice(1, 8);
export const plates = [
  "City plate",
  "NIGHT 1",
  "SEA DOG",
  "2 LATE",
  "OH WELL",
  "MOSS 77",
  "HONK",
] as const;
export const costs = { paint: 100, glow: 300, plate: 80 };
export const factory = (): Mods => ({
  engine: 0,
  brakes: 0,
  tyres: 0,
  armour: 0,
  glow: 0,
  plate: 0,
});
// From a save, where anything may be written.
export function tidy(raw: unknown): Mods | undefined {
  if (!raw || typeof raw !== "object") return;
  const m = factory(),
    from = raw as Record<string, unknown>,
    most = { glow: glows.length - 1, plate: plates.length - 1 };
  for (const key of Object.keys(m) as (keyof Mods)[]) {
    const n = from[key],
      top = key === "glow" || key === "plate" ? most[key] : 3;
    if (Number.isInteger(n) && (n as number) > 0)
      m[key] = Math.min(top, n as number);
  }
  return m;
}
// How the parts change the driving.
export const tune = (m: Mods | undefined) =>
  m && {
    push: 1 + m.engine * 0.13,
    top: 1 + m.engine * 0.06,
    stop: 1 + m.brakes * 0.17,
    hold: 1 + m.tyres * 0.07,
  };
export const shield = (m: Mods | undefined) => 1 - (m?.armour ?? 0) * 0.15;
export const tuned = (m: Mods | undefined) =>
  !!m && parts.every(({ id }) => m[id] === 3);

type Ride = {
  kind: string;
  model: number;
  paint?: number;
  livery?: string;
  van?: boolean;
  dead: boolean;
  tag?: string;
  mods?: Mods;
};
export const fits = (c: Ride | undefined): c is Ride =>
  !!c && c.kind === "car" && !c.van && !c.livery && !c.dead && c.model !== 4;
type World = {
  p: { cash: number };
  // The car in the workshop.
  car: () => Ride | undefined;
  say: (text: string, seconds?: number) => void;
  sound: (name: string) => void;
};
export function workshop(t: World) {
  let page: "main" | "paint" | "glow" | "plate" = "main",
    last: Ride | undefined,
    changed = false;
  function pay(n: number) {
    if (t.p.cash < n) {
      t.say("That costs " + n.toLocaleString("en-US") + " credits.", 3);
      return false;
    }
    t.p.cash -= n;
    changed = true;
    t.sound("perk");
    return true;
  }
  return {
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
    rows(): Row[] | undefined {
      const c = t.car();
      if (!fits(c)) return void (last = undefined);
      if (c !== last) page = "main";
      last = c;
      const m = c.mods ?? factory(),
        fit = (change: Partial<Mods>) => (c.mods = { ...m, ...change }),
        back: Row = {
          name: "Back",
          note: "",
          on: false,
          line: "",
          run: () => (page = "main"),
        };
      if (page === "paint")
        return [
          ...colours.map((q) => ({
            name: q.name,
            note: c.paint === q.color ? "On the car" : String(costs.paint),
            on: c.paint === q.color,
            line: "",
            run() {
              if (c.paint !== q.color && pay(costs.paint)) c.paint = q.color;
            },
          })),
          back,
        ];
      if (page === "glow")
        return [
          ...glows.map((q, i) => ({
            name: q.name,
            note: m.glow === i ? "On the car" : i ? String(costs.glow) : "Free",
            on: m.glow === i,
            line: "",
            run() {
              if (m.glow !== i && pay(i ? costs.glow : 0)) fit({ glow: i });
            },
          })),
          back,
        ];
      if (page === "plate")
        return [
          ...plates.map((name, i) => ({
            name,
            note:
              m.plate === i ? "On the car" : i ? String(costs.plate) : "Free",
            on: m.plate === i,
            line: "",
            run() {
              if (m.plate !== i && pay(i ? costs.plate : 0)) fit({ plate: i });
            },
          })),
          back,
        ];
      return [
        ...parts.map(({ id, name, line, prices }) => ({
          name,
          note:
            m[id] === 3
              ? "3 of 3"
              : m[id] + " of 3 · " + prices[m[id]].toLocaleString("en-US"),
          on: m[id] === 3,
          line,
          run() {
            if (m[id] === 3) return t.say("There is nothing better.", 2);
            if (!pay(prices[m[id]])) return;
            fit({ [id]: m[id] + 1 });
            t.say(line + " Park it in a garage of yours to keep it.", 4);
          },
        })),
        ...(tunable(c.model)
          ? [
              {
                name: "Paint",
                note: String(costs.paint),
                on: false,
                line: "Seven colours.",
                run: () => (page = "paint" as const),
              },
              {
                name: "Neon",
                note: String(costs.glow),
                on: m.glow > 0,
                line: "Light on the road below the car.",
                run: () => (page = "glow" as const),
              },
              {
                name: "Plates",
                note: String(costs.plate),
                on: m.plate > 0,
                line: "Something to remember you by.",
                run: () => (page = "plate" as const),
              },
            ]
          : []),
      ];
    },
  };
}
