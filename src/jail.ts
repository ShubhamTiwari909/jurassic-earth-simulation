// The rules of Cormorant Rock: who is there, who looks, and four ways out.
// Nobody is hurt here, and one key ends it at any time.
import type { Spot } from "./crosstown";
import type { Person } from "./heat-types";
import { at, cells, close, gateway, home, rock, spots, wall } from "./rock";

export const ways = [
  { name: "The tunnel", line: "One spoon and a poster" },
  { name: "Clean sheets", line: "Out with the laundry" },
  { name: "The riot", line: "Everybody at once" },
  { name: "The cousin", line: "A boat without a lamp" },
] as const;
// Whoever knows a way out.
export const known = [
  {
    name: "Ferris",
    ...at(-6, -25.4),
    yaw: Math.PI,
    hint: "“The wall behind your poster is soft. A spoon would do. They count them at the long table, but not well.”",
    yes: "“I am too old to run. But I can shout.”",
  },
  {
    name: "Wick",
    ...at(-34.6, 11.8),
    yaw: -Math.PI / 2,
    hint: "“The laundry van stops inside the gate. Take a bag: nobody looks twice at a bag. Then climb in when no warden is looking.”",
    yes: "“For you I drop a whole basket.”",
  },
  {
    name: "Bolo",
    ...at(27, -18.4),
    yaw: 0.6,
    hint: "“If Ferris, Wick and Sal all say yes, the wardens will have more to do than watch a gate. Ask them.”",
    yes: "“Three of them, then we go.”",
  },
  {
    name: "Sal",
    ...at(-4, 27.6),
    yaw: 0,
    hint: "“My cousin fishes west of the wall at night, lamp off. A rope hangs behind the laundry. Mind the lights.”",
    yes: "“I was bored anyway.”",
  },
] as const;
const beats: [Spot, Spot][] = [
  [at(-30, -24), at(0, -24)],
  [at(-26, 18), at(-26, -12)],
  [at(12, 2), at(24, -24)],
  [at(39, 14.4), at(39, 2)],
  [at(18, 28), at(-22, 24)],
];
const others: [number, number, number, Person["act"]?][] = [
  [23, -16, 2.4],
  [33, -14, 4.1],
  [-10, 28.6, 0.2],
  [3, -11.6, 3.2],
  [-7, -11.6, 3],
];
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
// Whether somebody on watch has the player in view.
export const sees = (
  q: Person,
  p: Spot & { y: number; crouch: boolean },
  sight: (a: Spot & { y: number }, b: Spot & { y: number }) => boolean,
  reach: number,
) =>
  far(q, p) < reach &&
  Math.abs(wrap(q.yaw - Math.atan2(-(p.x - q.x), -(p.z - q.z)))) < 1.1 &&
  sight(
    { x: q.x, y: q.y + 1.6, z: q.z },
    { x: p.x, y: p.y + (p.crouch ? 0.7 : 1.3), z: p.z },
  );
// Walks towards a place, or up and down between the two of a post.
export function stroll(
  q: Person,
  walk: (q: Person, dx: number, dz: number) => number,
  dt: number,
  pace: number,
  to?: Spot,
) {
  q.speed = 0;
  const goal = to ?? q.post![q.leg % 2]!;
  if (far(q, goal) < (to ? 1.3 : 0.8)) {
    if (to) q.phase += dt * 6;
    else q.leg++;
    return;
  }
  const yaw = Math.atan2(-(goal.x - q.x), -(goal.z - q.z));
  q.yaw += wrap(yaw - q.yaw) * Math.min(1, dt * 5);
  const moved = walk(q, -Math.sin(yaw) * pace * dt, -Math.cos(yaw) * pace * dt);
  q.speed = moved / dt;
  q.phase += moved * 2.2;
  if (moved < pace * dt * 0.3 && !to) q.leg++;
}
// The van comes, waits and leaves again.
const round = 80,
  waits = [8, 46];
type World = {
  p: Spot & { y: number; yaw: number; crouch: boolean };
  dark: () => boolean;
  sight: (a: Spot & { y: number }, b: Spot & { y: number }) => boolean;
  people: Person[];
  person: (
    role: "civil" | "police",
    x: number,
    z: number,
    o: Partial<Person>,
  ) => Person;
  walk: (q: Person, dx: number, dz: number) => number;
  put: (to: Spot) => void;
  // Out: by which way, and where to. No way means that the time is served.
  free: (way: number | undefined, to?: Spot) => void;
  say: (text: string, seconds?: number) => void;
  sound: (name: string, at?: Spot) => void;
};
export type Jail = ReturnType<typeof jail>;
export function jail(t: World) {
  const { p } = t;
  let on = false,
    time = 0,
    // Which way was told, and which way somebody got over the wall.
    plan: number | undefined,
    out: number | undefined,
    spoon = false,
    bag = false,
    dug = 0,
    digging = 0,
    // How sure the wardens are, from 0 to 1.
    alarm = 0,
    warned = 0,
    riot = 0,
    sleep = false,
    told = new Set<number>(),
    yes = new Set<number>(),
    wardens: Person[] = [],
    friends: Person[] = [],
    rest: Person[] = [];
  const van = () => {
    const u = time % round,
      [a, b] = waits,
      x =
        u < a
          ? 112 - (u / a) * 81
          : u < b
            ? 31
            : u < b + 8
              ? 31 + ((u - b) / 8) * 81
              : undefined;
    return x === undefined
      ? undefined
      : { ...at(x, gateway.z), here: u >= a && u < b, in: u < a };
  };
  const open = () => {
    const v = van();
    return riot > 0 || (!!v && Math.abs(v.x - rock.x - wall.x) < 13);
  };
  // Two lights wander over the yard at night.
  const beam = (i: number): Spot =>
    i
      ? at(6 + 34 * Math.sin(time * 0.31), 14 + 18 * Math.sin(time * 0.43 + 1))
      : at(
          -14 + 28 * Math.sin(time * 0.27 + 2),
          -4 + 22 * Math.sin(time * 0.37),
        );
  const inside = () =>
    Math.abs(p.x - rock.x) < wall.x && Math.abs(p.z - rock.z) < wall.z;
  const inCell = () =>
    p.z - rock.z < cells.front && Math.abs(p.x - rock.x - home) < cells.w / 2;
  // The warden with the best view of the player.
  const watcher = () =>
    riot > 0
      ? undefined
      : wardens.find((q) => sees(q, p, t.sight, p.crouch ? 9 : 17));
  function clear() {
    const mine = new Set([...wardens, ...friends, ...rest]);
    for (let i = t.people.length - 1; i >= 0; i--)
      if (mine.has(t.people[i])) t.people.splice(i, 1);
    wardens = [];
    friends = [];
    rest = [];
  }
  function enter() {
    on = true;
    time = 0;
    plan = out = undefined;
    spoon = bag = false;
    dug = digging = alarm = riot = 0;
    told = new Set();
    yes = new Set();
    clear();
    const base = { tag: "rock", calm: true } as const;
    wardens = beats.map(([a, b]) =>
      t.person("police", a.x, a.z, { ...base, state: "post", post: [a, b] }),
    );
    friends = known.map((q) =>
      t.person("civil", q.x, q.z, { ...base, yaw: q.yaw }),
    );
    rest = others.map(([x, z, yaw, act]) => {
      const q = at(x, z);
      return t.person("civil", q.x, q.z, { ...base, yaw, act });
    });
    t.put(spots.cell);
    t.say("Cormorant Rock. People in the yard know ways out. Ask them.", 7);
  }
  // Back to the cell. That is all that ever happens here.
  function caught(line: string) {
    alarm = digging = 0;
    bag = false;
    if (spoon && dug < 3) spoon = false;
    out = undefined;
    t.put(spots.cell);
    t.sound("notice");
    t.say(line + " Back to your cell.", 5);
  }
  function freed(way: number | undefined, to?: Spot) {
    on = false;
    riot = 0;
    clear();
    t.free(way, to);
  }
  function talk(i: number) {
    const q = known[i];
    t.sound("gate");
    if (plan === 2 && i !== 2 && !yes.has(i)) {
      yes.add(i);
      t.say(q.name + ": " + q.yes + " (" + yes.size + " of 3)", 5);
      if (yes.size === 3) {
        riot = 75;
        t.sound("alarm");
        t.say(q.name + ": " + q.yes + " The gate is open. Run!", 6);
      }
      return;
    }
    told.add(i);
    plan = i;
    t.say(q.name + ": " + q.hint, 9);
  }
  return {
    get on() {
      return on;
    },
    get riot() {
      return riot;
    },
    get alarm() {
      return alarm;
    },
    get bag() {
      return bag;
    },
    get dug() {
      return dug;
    },
    get out() {
      return out;
    },
    get plan() {
      return plan;
    },
    // The bunk moves the clock. Whoever keeps the clock asks once.
    get night() {
      const was = sleep;
      sleep = false;
      return was;
    },
    van,
    beam,
    open,
    enter,
    talk,
    // Whoever is struck. Only a riot forgives it.
    struck(q: Person) {
      if (on && riot <= 0 && wardens.includes(q)) caught("That was unwise.");
    },
    serve() {
      if (on) freed(undefined);
    },
    // Ends without a word, for whoever left the game or fell.
    end() {
      on = false;
      riot = 0;
      clear();
    },
    get goal(): (Spot & { r: number }) | undefined {
      if (!on || plan === undefined) return;
      if (out === 0) return { ...at(-11.2, -90), r: 4 };
      if (out === 2) return { ...at(108, 12.9), r: 4 };
      if (out === 3) return { ...spots.boat, r: 5 };
      if (out !== undefined) return;
      const to =
        plan === 0
          ? spoon
            ? spots.poster
            : spots.spoon
          : plan === 1
            ? bag
              ? spots.van
              : spots.bags
            : plan === 3
              ? t.dark()
                ? spots.rope
                : spots.bunk
              : riot > 0
                ? at(wall.x + 6, gateway.z)
                : known[[0, 1, 3].find((i) => !yes.has(i)) ?? 2];
      return { x: to.x, z: to.z, r: 1.6 };
    },
    get text() {
      if (!on) return;
      if (out === 0) return "The jet ski at the old jetty, and away";
      if (out === 2) return "Take the wardens' boat";
      if (out === 3) return "Swim to the boat with the lamp off";
      if (out === 1) return "Out through the gate. Find a boat";
      const v = van();
      return plan === undefined
        ? "Cormorant Rock · Talk to people in the yard"
        : ways[plan].name +
            " · " +
            [
              spoon
                ? dug < 3
                  ? "Dig behind the poster, unseen"
                  : "Through the hole behind the poster"
                : "Take a spoon from the long table, unseen",
              bag
                ? v?.here
                  ? "Climb into the van, unseen"
                  : "Wait for the van at the gate"
                : "Fetch a laundry bag",
              riot > 0
                ? "Out of the gate! " + Math.ceil(riot) + " s"
                : "Talk to Ferris, Wick and Sal · " + yes.size + " of 3",
              t.dark()
                ? "The rope behind the laundry. Mind the lights"
                : "Sleep in your bunk until dark",
            ][plan];
    },
    get pins(): Spot[] {
      return on && inside() ? known.map(({ x, z }) => ({ x, z })) : [];
    },
    action(): { label: string; run: () => void } | undefined {
      if (!on) return;
      if (out === 3 && far(p, spots.boat) < 8)
        return {
          label: "Climb aboard",
          run: () => freed(3, { x: -640, z: 262 }),
        };
      if (!inside()) return;
      const i = known.findIndex((q) => far(q, p) < 2.3),
        v = van(),
        seen = () => {
          if (!watcher()) return false;
          caught("A warden saw that.");
          return true;
        };
      if (i >= 0 && riot <= 0)
        return { label: "Talk to " + known[i].name, run: () => talk(i) };
      if (!spoon && far(p, spots.spoon) < 2.2)
        return {
          label: "Take a spoon",
          run() {
            if (seen()) return;
            spoon = true;
            plan = 0;
            t.sound("pickup");
            t.say("A spoon. Now to the poster in your cell.", 5);
          },
        };
      if (spoon && far(p, spots.poster) < 1.7)
        return dug < 3
          ? {
              label:
                digging > 0
                  ? "Digging… " + Math.round((1 - digging / 3) * 100) + "%"
                  : "Dig · " + dug + " of 3",
              run() {
                if (digging > 0) return;
                digging = 3;
              },
            }
          : {
              label: "Into the tunnel",
              run() {
                out = 0;
                t.put(spots.hole);
                t.sound("splash");
                t.say(
                  "Fresh air. A jet ski lies at the old jetty north of here.",
                  6,
                );
              },
            };
      if (far(p, spots.bunk) < 1.5 && !t.dark())
        return {
          label: "Sleep until dark",
          run() {
            sleep = true;
            t.say("Lights out. The wardens are fewer, their lamps are not.", 6);
          },
        };
      if (!bag && far(p, spots.bags) < 2.2)
        return {
          label: "Take a laundry bag",
          run() {
            bag = true;
            plan = 1;
            t.sound("pickup");
            t.say(
              "With the bag you belong here. The van stops at the gate.",
              6,
            );
          },
        };
      if (v?.here && far(p, v) < 4.6)
        return {
          label: bag ? "Hide among the sheets" : "The van. You need a bag",
          run() {
            if (!bag || seen()) return;
            freed(1, { x: -690, z: -152 });
          },
        };
      if (far(p, spots.rope) < 2)
        return {
          label: t.dark() ? "Climb the rope" : "No rope here by day",
          run() {
            if (!t.dark() || seen()) return;
            out = 3;
            t.put(spots.over);
            t.sound("land");
            t.say("Over the wall. The boat lies straight ahead.", 6);
          },
        };
    },
    step(dt: number) {
      if (!on) return;
      time += dt;
      warned -= dt;
      const dark = t.dark();
      // Far enough out at sea nobody follows.
      if (!close(p.x, p.z)) return freed(out ?? (open() ? 1 : 0));
      if (riot > 0 && (riot -= dt) <= 0) {
        yes = new Set();
        t.say("It is quiet again, and the gate is shut.", 5);
      }
      if (out === undefined && !inside() && p.x > rock.x + wall.x)
        out = riot > 0 ? 2 : 1;
      if (out !== undefined && inside()) out = undefined;
      // Wardens walk their rounds, or have their hands full.
      wardens.forEach((q, i) => {
        q.speed = 0;
        if (q.state === "down") {
          if (q.age > 9) Object.assign(q, { state: "post", hp: 85, age: 0 });
          q.age += dt;
          return;
        }
        const foe = riot > 0 ? [...friends, ...rest][i * 2 + 1] : undefined;
        stroll(q, t.walk, dt, foe ? 3.4 : dark ? 1 : 1.25, foe);
      });
      for (const [i, q] of [...friends, ...rest].entries()) {
        q.act =
          riot > 0 ? "wave" : (others[i - known.length]?.[3] ?? undefined);
        q.age += dt;
      }
      if (digging > 0) {
        if (far(p, spots.poster) > 2) digging = 0;
        else if ((digging -= dt) <= 0) {
          digging = 0;
          dug++;
          t.sound("land");
          t.say(
            dug < 3
              ? "Deeper. Keep an ear on the walkway."
              : "A hole, just wide enough.",
            4,
          );
        } else if (Math.floor(digging * 2) !== Math.floor((digging + dt) * 2))
          t.sound("step");
      }
      // Who looks, and whether that matters.
      const lit =
          dark &&
          riot <= 0 &&
          !inCell() &&
          inside() &&
          [0, 1].some((i) => far(beam(i), p) < 3.6),
        wrong = digging > 0 || (dark && !inCell() && inside()),
        eyes = wrong && !!watcher();
      if (riot > 0 || out !== undefined) alarm = 0;
      else if (lit || eyes) {
        alarm += dt * (digging > 0 ? 1.2 : lit && eyes ? 1.4 : 0.8);
        if (warned <= 0) {
          warned = 4;
          t.sound("notice");
          t.say(lit ? "Out of the light!" : "Somebody is looking.", 2);
        }
        if (alarm >= 1) caught(lit ? "The light found you." : "Seen.");
      } else alarm = Math.max(0, alarm - dt * 0.5);
    },
  };
}
