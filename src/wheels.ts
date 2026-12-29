import { keyed } from "./prefs";
import { tuneBay } from "./downtown";
import { models } from "./driving";
import { music, tunes } from "./music";
import type { desk } from "./outing";
import {
  coats,
  glows,
  Hydraulics,
  hydraulics,
  price,
  restoreKits,
  stockKit,
  tunable,
  type Kits,
  type Push,
} from "./tuning";

type Player = { x: number; z: number; vehicle?: number };
type Hooks = {
  signal: AbortSignal;
  touch: boolean;
  desk: desk;
  sound: () => boolean;
  cash: () => number;
  pay: (n: number) => boolean;
  say: (text: string, seconds?: number) => void;
  unlock: (i: number) => void;
  // Buttons join the others at the side of the screen.
  tray: HTMLElement;
  // Called with every change.
  dress: (kits: Kits, springs: Hydraulics) => void;
  exit: () => (() => void) | undefined;
};
const pushes: Record<string, Push> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyH: "all",
};
// Everything a driver does besides driving: radio, hydraulics and the tune bay.
export function wheels(h: Hooks) {
  const read = (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const write = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  };
  const kits = restoreKits(read("wb-tuning"), models.length),
    springs = new Hydraulics();
  const dress = () => {
    write("wb-tuning", JSON.stringify({ version: 1, kits }));
    h.dress(kits, springs);
  };
  // One past the last station is silence.
  const off = tunes.length,
    saved = Number(read("wb-radio") ?? 0);
  let station =
      Number.isInteger(saved) && saved >= 0 && saved <= off ? saved : 0,
    band: ReturnType<typeof music> | undefined,
    playing = -1,
    driving: number | undefined;

  const button = (id: string, run: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.id = id;
    b.hidden = true;
    b.onclick = run;
    h.tray.append(b);
    return b;
  };
  const dial = button("radio", tune),
    hop = button("hop", () => push("all"));
  hop.textContent = h.touch ? "Hop" : keyed("H · Hop");
  hop.title = "Arrow keys lift one end or side";
  function tune() {
    if (driving === undefined) return;
    if (!h.sound())
      return h.say("Switch on Sound in the menu to hear the radio", 4);
    station = (station + 1) % (off + 1);
    write("wb-radio", String(station));
  }
  function push(side: Push) {
    if (driving === undefined || !kits[driving]?.hop) return;
    if (springs.push(side)) h.desk.noise("shell");
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (driving === undefined || e.repeat || h.desk.open) return;
      if (e.code === "KeyB") tune();
      if (pushes[e.code]) push(pushes[e.code]);
    },
    { signal: h.signal },
  );

  function shop(model: number, tab: "c" | "g" = "c") {
    const kit = (kits[model] ??= stockKit()),
      { desk } = h,
      again = (next = tab) => shop(model, next);
    desk.title(
      "Tune bay · " + models[model].name,
      "You have " + h.cash() + " cr. What you buy stays yours.",
    );
    desk.rows([
      { label: "Paint", on: tab === "c", run: () => again("c") },
      { label: "Underglow", on: tab === "g", run: () => again("g") },
    ]);
    const list = tab === "c" ? coats : glows,
      now = tab === "c" ? kit.coat : kit.glow;
    desk.rows(
      list.map((w, i) => {
        const cost = price(kit, tab, i);
        return {
          label: w.name,
          color: i ? w.color : tab === "c" ? models[model].paint : -1,
          on: now === i,
          side: now === i ? "On" : cost ? cost + " cr" : i ? "Yours" : "Free",
          off: h.cash() < cost,
          run() {
            if (cost) {
              if (!h.pay(-cost)) return;
              kit.owned.push(tab + i);
              h.desk.noise("pickup");
            }
            if (tab === "c") kit.coat = i;
            else kit.glow = i;
            dress();
            again();
          },
        };
      }),
    );
    desk.rows([
      kit.hop
        ? {
            label: "Bounce contest",
            side: desk.best("bounce")
              ? "Best " + desk.best("bounce")
              : "Up to 40 cr",
            run: () => contest(model),
          }
        : {
            label: "Fit hydraulics",
            side: hydraulics + " cr",
            off: h.cash() < hydraulics,
            run() {
              if (!h.pay(-hydraulics)) return;
              kit.hop = true;
              h.desk.noise("pickup");
              dress();
              again();
            },
          },
      {
        label: "Get out of the car",
        run() {
          const out = h.exit();
          desk.shut();
          out?.();
        },
      },
    ]);
    desk.show();
  }
  function contest(model: number) {
    springs.rest();
    h.desk.contest(
      models[model].name + " · Bounce contest",
      h.touch
        ? "Tap each arrow at the line. The car jumps with you."
        : "Press each arrow key at the line. The car jumps with you.",
      (key) => {
        if (key in lifts) springs.push(lifts[key as keyof typeof lifts]);
      },
      (g) => {
        if (g.grade >= 0.8) h.unlock(32);
      },
    );
  }
  const lifts = {
    up: "up",
    down: "down",
    left: "left",
    right: "right",
  } as const;
  h.dress(kits, springs);
  return {
    kits,
    springs,
    get station() {
      return station < off ? tunes[station].name : undefined;
    },
    get playing() {
      return playing >= 0;
    },
    // What E does with a car that stands in the bay.
    action(p: Player, speed: number) {
      if (h.desk.open || !tunable(p.vehicle) || Math.abs(speed) > 0.35) return;
      if (Math.hypot(p.x - tuneBay.x, p.z - tuneBay.z - tuneBay.v) > 3) return;
      const model = p.vehicle!;
      return {
        label: "Tune this car",
        here: true as const,
        run: () => shop(model),
      };
    },
    // `active` is false behind the menu.
    update(dt: number, p: Player, active: boolean) {
      if (p.vehicle !== driving) springs.rest();
      driving = p.vehicle;
      if (active) springs.step(Math.min(0.05, dt));
      const inside = driving !== undefined && active && !h.desk.open;
      dial.hidden = !inside;
      hop.hidden = !inside || !kits[driving!]?.hop;
      const label =
        (h.touch ? "" : keyed("B · ")) +
        "Radio: " +
        (station < off && h.sound() ? tunes[station].name : "off");
      if (dial.textContent !== label) dial.textContent = label;
      const on = inside && h.sound() && station < off;
      if (on) {
        band ??= music();
        if (playing !== station) {
          band.start(station);
          playing = station;
        }
        band.level(0.34);
      } else band?.level(0);
    },
    hush() {
      dial.hidden = hop.hidden = true;
      band?.level(0);
    },
    dispose() {
      band?.dispose();
      dial.remove();
      hop.remove();
    },
  };
}
