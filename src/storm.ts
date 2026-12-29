// Storm night: a warning on the radio, then four minutes of rain, water in the
// low streets, signs that fall, no power, and people who wait for help.
// Nothing that belongs to the player is ever damaged.
import type { Spot } from "./crosstown";
import type { Car, Person } from "./heat-types";
import { props, sea } from "./hoods";
import { sees, stroll } from "./jail";

// --- where ---
// Streets that lie a little lower, as the water sees it: the middle of a block
// and which way the street runs.
export const low = [
  { x: -100, z: 50, up: true },
  { x: 200, z: 150, up: true },
  { x: -300, z: 150, up: true },
  { x: 300, z: -150, up: true },
  { x: 100, z: -250, up: true },
  { x: 50, z: 200, up: false },
  { x: -250, z: 300, up: false },
  { x: -350, z: -200, up: false },
  { x: 250, z: -300, up: false },
] as const;
export const deepest = 0.42;
const long = 46,
  wide = 13;
// How deep the water is at a place while the flood is at its highest.
export function depth(x: number, z: number) {
  let d = 0;
  for (const q of low) {
    const a = Math.abs(q.up ? z - q.z : x - q.x),
      b = Math.abs(q.up ? x - q.x : z - q.z);
    if (a < long && b < wide)
      d = Math.max(d, deepest * Math.min(1, (long - a) / 14, (wide - b) / 3));
  }
  return d;
}
const by = (x: number, z: number, e: 1 | -1, s: 1 | -1): Spot => ({
  x: x * 100 + e * 11.5,
  z: z * 100 + s * 11.5,
});
// The four parts of the grid, their fuse box, and when they go dark.
export const parts = [
  { name: "Harbour side", box: by(-3, -2, 1, 1), at: 95 },
  { name: "Belmira side", box: by(2, -3, -1, 1), at: 135 },
  { name: "Beach side", box: by(-2, 2, -1, -1), at: 60 },
  { name: "Mall side", box: by(2, 1, 1, 1), at: 25 },
] as const;
export const partAt = (x: number, z: number) =>
  (x < 0 ? 0 : 1) + (z < 0 ? 0 : 2);
// Roofs of houses that stand anyway, one in each half of the city.
const roofs = [-1, 1].map(
  (s) =>
    props
      .filter(
        (q) =>
          q.h > 7 &&
          q.h < 30 &&
          q.w > 8 &&
          q.d > 8 &&
          !q.base &&
          Math.sign(q.x + 150) === s &&
          // Nothing else stands on it.
          !props.some(
            (o) =>
              o !== q &&
              o.h > 0.3 &&
              (o.base ?? 0) + o.h > q.h + 0.2 &&
              Math.abs(o.x - q.x) < o.w / 2 + 2 &&
              Math.abs(o.z - q.z) < o.d / 2 + 2,
          ),
      )
      .sort((a, b) => b.w * b.d - a.w * a.d)[0],
);
export type Call = Spot & {
  y: number;
  by: "street" | "boat" | "air";
  text: string;
};
export const calls: Call[] = [
  {
    x: -95,
    z: 62,
    y: 1.1,
    by: "street",
    text: "Somebody sits on a stack of crates in the water",
  },
  {
    x: 205,
    z: 138,
    y: 1.1,
    by: "street",
    text: "Somebody holds on to crates near the mall",
  },
  { x: -742, z: 60, y: sea, by: "boat", text: "A raft drifts off the beach" },
  { x: -752, z: -190, y: sea, by: "boat", text: "A raft drifts off the docks" },
  ...roofs
    .filter((q) => !!q)
    .map((q): Call => ({
      x: q.x,
      z: q.z,
      y: q.h,
      by: "air",
      text: "Somebody waves from a roof",
    })),
];
// Where people are brought: the hospital, and the harbour from a boat.
export const shelters = [
  { x: 200, z: -180, r: 26, name: "the hospital" },
  { x: -702, z: -150, r: 26, name: "the harbour" },
] as const;

// --- when ---
export const warning = 35,
  length = 240;
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const ease = (n: number) => {
  const k = Math.min(1, Math.max(0, n));
  return k * k * (3 - 2 * k);
};
type World = {
  p: Spot & { y: number; yaw: number; speed: number; crouch: boolean };
  random: () => number;
  car: () => Car | undefined;
  dark: () => boolean;
  // A job, a scene or the prison: the storm waits, or stays away from them.
  busy: () => boolean;
  sight: (a: Spot & { y: number }, b: Spot & { y: number }) => boolean;
  people: Person[];
  person: (role: "civil", x: number, z: number, o: Partial<Person>) => Person;
  walk: (q: Person, dx: number, dz: number) => number;
  free: (x: number, z: number) => boolean;
  inside: () => boolean;
  harm: (n: number, from: Spot) => void;
  crime: (points: number) => void;
  pay: (n: number) => void;
  say: (text: string, seconds?: number) => void;
  shout: (title: string, line: string) => void;
  sound: (name: string, at?: Spot) => void;
};
export type Storm = ReturnType<typeof storm>;
export function storm(t: World, rows: Spot[], saved?: unknown) {
  const { p } = t;
  const kept = (saved ?? {}) as { saved?: unknown; fixed?: unknown },
    whole = (n: unknown) =>
      typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  let stage: "none" | "warned" | "on" = "none",
    time = 0,
    // Nights since the last one, and whether it is night.
    nights = 0,
    was = true,
    asked = false,
    lit = [true, true, true, true],
    cut = [false, false, false, false],
    fixing: { i: number; left: number } | undefined,
    waiting = new Set<number>(),
    bodies = new Map<number, Person>(),
    aboard = 0,
    ride: Car | undefined,
    helped = 0,
    repaired = 0,
    watchman: Person | undefined,
    sign: { at: Spot; yaw: number; age: number; done: boolean } | undefined,
    pause = 12,
    noticed = 0,
    changed = false;
  const stats = { saved: whole(kept.saved), fixed: whole(kept.fixed) };
  // How strong it is, from 0 to 1. It comes and goes slowly.
  const power = () =>
    stage === "on"
      ? Math.min(ease(time / 18), ease((length - time) / 25))
      : stage === "warned"
        ? 0.35 * ease(time / warning)
        : 0;
  const flood = () =>
    stage === "on"
      ? Math.min(ease((time - 12) / 45), ease((length - time) / 30))
      : 0;
  function drop(q?: Person) {
    const i = q ? t.people.indexOf(q) : -1;
    if (i >= 0) t.people.splice(i, 1);
  }
  function clear() {
    for (const q of bodies.values()) drop(q);
    bodies = new Map();
    drop(watchman);
    watchman = sign = fixing = undefined;
  }
  function warn() {
    if (stage !== "none") return false;
    stage = "warned";
    time = nights = 0;
    helped = repaired = aboard = 0;
    ride = undefined;
    lit = [true, true, true, true];
    cut = [false, false, false, false];
    waiting = new Set(calls.map((_, i) => i));
    t.sound("radio");
    t.say(
      "Radio: Storm warning. Low streets will flood. Stay in, or help those who cannot.",
      9,
    );
    return true;
  }
  function end(quiet = false) {
    stage = "none";
    clear();
    aboard = 0;
    lit = [true, true, true, true];
    if (!quiet)
      t.shout(
        "The storm is over",
        helped + repaired
          ? helped +
              " brought to safety · power back in " +
              repaired +
              " of 4 parts"
          : "The water runs off, and the lights come back.",
      );
  }
  // What the vehicle can do for whom.
  const reach = (c: Call) => {
    const car = t.car();
    if (c.by === "street") return !car && far(c, p) < 3;
    if (!car || far(c, car) > (c.by === "boat" ? 9 : 11)) return false;
    return c.by === "boat"
      ? car.kind === "boat" && Math.abs(car.v.speed) < 5
      : car.kind === "heli" &&
          Math.abs(car.y - c.y) < 9 &&
          Math.abs(car.v.speed) < 6;
  };
  return {
    stats,
    warn,
    end,
    get stage() {
      return stage;
    },
    get time() {
      return time;
    },
    get power() {
      return power();
    },
    get flood() {
      return flood();
    },
    get aboard() {
      return aboard;
    },
    get helped() {
      return helped;
    },
    get repaired() {
      return repaired;
    },
    get sign() {
      return sign;
    },
    get watchman() {
      return watchman;
    },
    lit: (i: number) => lit[i],
    get mask() {
      return lit.reduce((n, on, i) => n + (on ? 0 : 1 << i), 0);
    },
    // Tonight, please. Whoever keeps the clock asks once.
    get evening() {
      const now = asked;
      asked = false;
      return now;
    },
    get changed() {
      const now = changed;
      changed = false;
      return now;
    },
    save: () => ({ ...stats }),
    invite() {
      if (!warn()) return false;
      if (!t.dark()) asked = true;
      return true;
    },
    // The water under somebody right now.
    under: (x: number, z: number) => {
      const f = flood();
      return f && depth(x, z) * f;
    },
    waiting: () =>
      stage === "on" ? [...waiting].map((i) => ({ i, ...calls[i] })) : [],
    dark: (x: number, z: number) => stage === "on" && !lit[partAt(x, z)],
    get pins(): (Spot & { color: string })[] {
      if (stage !== "on") return [];
      return [
        ...[...waiting].map((i) => ({ ...calls[i], color: "#ff7a4a" })),
        ...parts.flatMap((q, i) =>
          lit[i] ? [] : [{ ...q.box, color: "#ffe14a" }],
        ),
        ...(aboard ? shelters.map((q) => ({ ...q, color: "#7dff9a" })) : []),
      ];
    },
    get text() {
      if (stage === "warned")
        return "Storm warning · " + Math.ceil(warning - time) + " s";
      if (stage !== "on") return;
      return aboard
        ? "Storm · " + aboard + " on board. To the hospital or the harbour"
        : "Storm · " +
            waiting.size +
            " wait for help · " +
            lit.filter((n) => !n).length +
            " of 4 parts dark";
    },
    action(): { label: string; run: () => void } | undefined {
      if (stage !== "on") return;
      const i = [...waiting].find((i) => reach(calls[i]));
      if (i !== undefined) {
        const c = calls[i];
        return {
          label:
            c.by === "street"
              ? "Help them out of the water"
              : "Take them on board",
          run() {
            waiting.delete(i);
            drop(bodies.get(i));
            bodies.delete(i);
            t.sound("perk");
            if (c.by === "street") {
              helped++;
              stats.saved++;
              changed = true;
              t.pay(150);
              return t.say("Safe on the pavement. +150 credits.", 4);
            }
            aboard++;
            ride = t.car();
            t.say("On board. Bring them to the hospital or the harbour.", 5);
          },
        };
      }
      const k = parts.findIndex((q, i) => !lit[i] && far(q.box, p) < 2.6);
      if (k >= 0 && !t.car())
        return {
          label: fixing
            ? "Changing fuses… " + Math.round((1 - fixing.left / 4) * 100) + "%"
            : "Change the fuses",
          run() {
            fixing ??= { i: k, left: 4 };
          },
        };
    },
    step(dt: number) {
      const dark = t.dark();
      if (dark && !was && stage === "none" && ++nights >= 3 && !t.busy())
        warn();
      was = dark;
      if (stage === "none") return;
      time += dt;
      if (stage === "warned") {
        if (time < warning) return;
        stage = "on";
        time = 0;
        pause = 14;
        t.sound("wind");
        return t.say("The storm is here. Orange dots need help.", 6);
      }
      if (time > length) return end();
      parts.forEach((q, i) => {
        if (cut[i] || time < q.at) return;
        cut[i] = true;
        lit[i] = false;
        t.sound("gate");
        t.say(q.name + " has no power. A fuse box shows as a yellow dot.", 5);
      });
      if (fixing) {
        const q = parts[fixing.i];
        if (far(q.box, p) > 3 || t.car()) fixing = undefined;
        else if ((fixing.left -= dt) <= 0) {
          lit[fixing.i] = true;
          repaired++;
          stats.fixed++;
          changed = true;
          fixing = undefined;
          t.pay(150);
          t.sound("perk");
          t.say(q.name + " has light again. +150 credits.", 5);
        }
      }
      // Bodies are only there for somebody close by.
      for (const i of waiting) {
        const c = calls[i],
          close = far(c, p) < 170,
          q = bodies.get(i);
        if (close && !q)
          bodies.set(
            i,
            t.person("civil", c.x, c.z, {
              y: c.y,
              tag: "storm",
              calm: true,
              act: "wave",
            }),
          );
        else if (!close && q) {
          drop(q);
          bodies.delete(i);
        } else if (q) {
          q.y = c.y;
          q.age += dt;
          q.speed = 0;
          q.yaw = Math.atan2(-(p.x - q.x), -(p.z - q.z));
        }
      }
      // Whoever is on board stays with the vehicle, not with the player.
      const car = t.car();
      if (aboard && ride) {
        const to = shelters.find((q) => far(q, ride!) < q.r);
        if (ride.dead) {
          // They swim ashore. Nobody comes to harm here.
          aboard = 0;
          t.say("Everybody got out in time, and walks home wet.", 5);
        } else if (
          to &&
          car === ride &&
          Math.abs(ride.v.speed) < 4 &&
          ride.y < 14
        ) {
          const n = aboard;
          aboard = 0;
          helped += n;
          stats.saved += n;
          changed = true;
          t.pay(250 * n);
          t.sound("perk");
          t.say("Safe at " + to.name + ". +" + 250 * n + " credits.", 5);
        }
      }
      // A sign comes loose close to somebody on foot. It creaks first.
      if (sign) {
        sign.age += dt;
        if (!sign.done && sign.age > 1.7) {
          sign.done = true;
          t.sound("land", sign.at);
          if (!car && p.y < 2 && far(sign.at, p) < 1.7) t.harm(16, sign.at);
        }
        if (sign.age > 25) sign = undefined;
      } else if ((pause -= dt) <= 0) {
        pause = 9 + t.random() * 9;
        const a = p.yaw + (t.random() - 0.5) * 0.9,
          d = 2.5 + p.speed * 1.4 + t.random() * 2,
          at = { x: p.x - Math.sin(a) * d, z: p.z - Math.cos(a) * d };
        if (!car && p.y < 1 && !t.busy() && !t.inside() && t.free(at.x, at.z)) {
          sign = { at, yaw: a, age: 0, done: false };
          t.sound("creak", at);
          t.say("Something comes loose above you!", 2);
        }
      }
      // One watchman with a torch walks past the closest dark shop.
      const shop = rows.find((q) => far(q, p) < 60 && !lit[partAt(q.x, q.z)]);
      if (!shop) {
        if (watchman) {
          drop(watchman);
          watchman = undefined;
        }
        return;
      }
      if (!watchman) {
        const beat = [-9, 9]
          .map((u) => ({ x: shop.x + u, z: shop.z + 4 }))
          .filter((q) => t.free(q.x, q.z));
        if (beat.length < 2) return;
        watchman = t.person("civil", beat[0].x, beat[0].z, {
          tag: "storm",
          calm: true,
          post: [beat[0], beat[1]],
        });
      }
      noticed -= dt;
      if (watchman.state === "down") {
        watchman.age += dt;
        // Nobody stays down for long.
        if (watchman.age > 9)
          Object.assign(watchman, { state: "walk", hp: 60, age: 0 });
        return;
      }
      stroll(watchman, t.walk, dt, 1.05);
    },
    // Taking the money of a dark shop: did the watchman look?
    taking(at: Spot) {
      if (stage !== "on" || lit[partAt(at.x, at.z)]) return false;
      if (
        watchman &&
        watchman.state !== "down" &&
        noticed <= 0 &&
        sees(watchman, p, t.sight, p.crouch ? 6 : 13)
      ) {
        noticed = 8;
        t.sound("notice");
        t.say("Watchman: Hey! I can see you in there!", 4);
        t.crime(22);
      }
      return true;
    },
    // The sky of it, or nothing.
    weather(clock: number) {
      const k = power();
      if (!k) return;
      const slot = Math.floor(clock / 9),
        dice = Math.abs(Math.sin(slot * 91.7) * 4375.5) % 1,
        age = (clock % 9) - 0.6 - dice * 4,
        wait = 0.8 + dice * 2.2,
        pulse = (a: number, life: number) =>
          a < 0 ? 0 : Math.exp(-a / life) * Math.min(1, a / 0.07),
        loud = ease((k - 0.6) / 0.3);
      return {
        storm: k,
        rain: ease((k - 0.3) / 0.5),
        wet: ease((k - 0.2) / 0.4),
        gust: 0.3 + 0.7 * k,
        mist: 0,
        delay: wait,
        flash: loud * pulse(age, 0.25),
        thunder: loud * pulse(age - wait, 1.45),
        label: k > 0.6 ? "Storm" : "Rain",
        pan: dice * 2 - 1,
        slot,
      };
    },
  };
}
