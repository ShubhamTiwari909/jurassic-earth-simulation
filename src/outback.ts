// What there is to do in the country: timed runs, fishing, the freight train
// with its crates, a meal, a repair and the view from the summit.
import {
  bite,
  closing,
  couple,
  crates,
  crossings,
  cruisers,
  deckOf,
  fishes,
  hill,
  inland,
  rail,
  spots,
  trials,
  wagons,
} from "./country";
import type { Spot } from "./crosstown";
import type { Block } from "./types";

type Player = Spot & {
  y: number;
  vy: number;
  hp: number;
  cash: number;
  speed: number;
};
type Ride = Spot & {
  y: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  dead: boolean;
  kind: string;
  driver?: string;
  tag?: string;
  crew: number;
  path: Spot[];
  back: number;
  stuck: number;
  idle: number;
  v: { speed: number; impact: number };
};
export type Rural = { fish: number[]; runs: number[]; peak: boolean };
export type Host<C extends Ride> = {
  p: Player;
  cars: C[];
  few: boolean;
  random: () => number;
  car: () => C | undefined;
  busy: () => boolean;
  stars: () => number;
  dark: () => boolean;
  rain: () => boolean;
  say: (text: string, seconds?: number) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
  banner: (title: string, line: string) => void;
  harm: (n: number, from: Spot) => void;
  wound: (c: C, n: number) => void;
  make: (o: { x: number; z: number; yaw: number; model: number }) => C;
  drop: (c: C) => void;
  // A timed run begins, passes a gate or ends. The end has something to say.
  lap?: (what: "start" | "gate" | "lost" | "done", i: number) => string;
  // A fish of so many centimetres.
  landed?: (cm: number) => void;
  follow: (c: C, way: Spot, limit: number, dt: number) => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const grades = ["Gold", "Silver", "Bronze"];
export const limits = (gold: number) => [gold, gold * 1.25, gold * 1.7];
const pull = 1.15,
  meal = 25,
  fix = 90;
type Line =
  | { at: "wait"; left: number }
  | { at: "bite"; left: number; i: number; cm: number }
  | {
      at: "reel";
      i: number;
      cm: number;
      need: number;
      left: number;
      tight: boolean;
      strain: number;
      idle: number;
    };
export function outback<C extends Ride>(t: Host<C>, saved?: Partial<Rural>) {
  const { p } = t,
    whole = (v: unknown, most: number) =>
      Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(+v!))) : 0,
    list = (v: unknown) => (Array.isArray(v) ? v : []);
  const fish = fishes.map((f, i) => whole(list(saved?.fish)[i], f.hi)),
    // 0 for none, then 3 for gold, 2 for silver and 1 for bronze.
    runs = trials.map((_, i) => whole(list(saved?.runs)[i], 3));
  let peak = saved?.peak === true,
    changed = false,
    clock = 0,
    line: Line | undefined,
    run: { i: number; next: number; time: number } | undefined,
    v = 0,
    horn = 0,
    told = false;
  const train = wagons(),
    // When each crate is there again.
    empty = crates.map(() => 0);
  const near = () => inland(p.x, p.z);
  const over = (w: Block, r = 0) =>
    Math.abs(p.x - w.x) < w.w / 2 + r && Math.abs(p.z - w.z) < w.d / 2 + r;
  const top = (w: Block) => (w.base ?? 0) + (w.h ?? 0);
  // Crates that still wait on the wagons.
  const boxes = () =>
    crates.map(({ i, u }, k) => ({
      k,
      x: rail.x,
      z: train[i].z + u,
      y: deckOf,
      full: empty[k] <= clock,
    }));
  // The end of the jetty.
  const angler = () =>
    !t.car() &&
    Math.abs(p.x - spots.jetty.x) < 2.6 &&
    p.z < spots.jetty.z + 7 &&
    p.z > spots.jetty.z - 5;
  function snap(text: string) {
    line = undefined;
    t.sound("lost");
    t.say(text, 3);
  }
  function land(l: { i: number; cm: number }) {
    line = undefined;
    const f = fishes[l.i],
      pay = Math.max(2, Math.round(l.cm * f.pay)),
      best = l.cm > fish[l.i];
    if (best) fish[l.i] = l.cm;
    p.cash += pay;
    changed = true;
    if (l.i < 7) t.landed?.(l.cm);
    t.sound(best ? "victory" : "pickup");
    t.banner(
      f.name + " · " + l.cm + " cm",
      (best ? "Your biggest so far · " : "") + "+" + pay + " credits",
    );
  }
  function fishing(dt: number) {
    if (!line) return;
    if (!angler() || t.stars() || p.speed > 1.2) {
      line = undefined;
      return t.say("You pull the line in.", 2);
    }
    line.left -= dt;
    if (line.at === "wait") {
      if (line.left > 0) return;
      line = { at: "bite", left: 1.5, ...bite(t.random, t.dark(), t.rain()) };
      t.sound("gate");
      return t.say("A bite! Pull now!", 1.5);
    }
    if (line.at === "bite") {
      if (line.left <= 0) snap("Too slow. It is gone.");
      return;
    }
    line.idle += dt;
    if (line.idle > 7) return snap("It got away.");
    if (line.left > 0) return;
    // It fights and rests in turns. Big ones fight longer.
    line.tight = !line.tight;
    line.left = line.tight ? 0.6 + line.cm / 110 : pull;
  }
  function strike() {
    if (!line || line.at === "wait") return;
    if (line.at === "bite") {
      const { i, cm } = line;
      line = {
        at: "reel",
        i,
        cm,
        need: 2 + Math.round(cm / 28),
        left: 0.9,
        tight: true,
        strain: 0,
        idle: 0,
      };
      t.sound("tick");
      return t.say("Hooked! Reel in while it rests, not while it fights.", 4);
    }
    line.idle = 0;
    if (line.tight) {
      if (++line.strain > 2) return snap("The line snapped.");
      t.sound("thud", 0);
      return t.say("It is fighting. Wait!", 1.2);
    }
    t.sound("tick");
    line.tight = true;
    line.left = 0.5 + line.cm / 130;
    if (--line.need <= 0) land(line);
  }
  // --- timed runs ---
  const ready = () => {
    const c = t.car();
    if (!c || (c.kind !== "car" && c.kind !== "jeep") || t.busy()) return -1;
    return trials.findIndex((q) => far(q.at, c) < 7 && Math.abs(c.v.speed) < 3);
  };
  function race(dt: number) {
    if (!run) return;
    const c = t.car(),
      q = trials[run.i],
      times = limits(q.gold);
    run.time += dt;
    if (!c || t.busy() || run.time > times[2]) {
      const late = run.time > times[2];
      t.lap?.("lost", run.i);
      run = undefined;
      t.sound("lost");
      return t.say(late ? "Time is up." : "The run is off.", 3);
    }
    if (far(c, q.gates[run.next]) > 13) return;
    t.sound("gate");
    if (++run.next < q.gates.length) return void t.lap?.("gate", run.i);
    const place = times.findIndex((n) => run!.time <= n),
      rank = 3 - place,
      better = rank > runs[run.i],
      pay = Math.round(q.pay * [1, 0.6, 0.3][place] * (better ? 1 : 0.2));
    if (better) runs[run.i] = rank;
    p.cash += pay;
    changed = true;
    t.sound("victory");
    t.banner(
      q.name + " · " + grades[place],
      run.time.toFixed(1) +
        " s · +" +
        pay +
        " credits" +
        (t.lap?.("done", run.i) ?? ""),
    );
    run = undefined;
  }
  // --- the train ---
  function roll(dt: number) {
    // Whoever stands on a wagon goes with it.
    const under = t.car()
      ? undefined
      : train.find((w) => over(w, 0.15) && Math.abs(p.y - top(w)) < 0.12);
    const was = train[0].z;
    v = couple(train, clock);
    if (!near() || train[0].z < -9e4) return;
    const step = was < -9e4 ? 0 : train[0].z - was;
    if (under) p.z += step;
    if (v < 1) return;
    // It does not brake for anybody.
    const side = p.x < rail.x ? -1 : 1;
    if (!under && !t.car())
      for (const w of train)
        if (over(w, 0.25) && p.y < top(w) - 0.3 && p.y > rail.y - 1) {
          p.x = rail.x + side * (w.w / 2 + 0.7);
          p.vy = 3;
          t.harm(v * 2.2, w);
          t.sound("thud", 1);
          break;
        }
    for (const c of t.cars) {
      if (Math.abs(c.x - rail.x) > 4 || c.y > rail.y + 3) continue;
      const w = train.find((w) => Math.abs(c.z - w.z) < w.d / 2 + 1.6);
      if (!w) continue;
      const s = c.x < rail.x ? -1 : 1;
      c.x = rail.x + s * 4.05;
      c.vx = s * (3 + v * 0.35);
      c.vz = -v * 0.6;
      c.v.speed *= 0.3;
      t.wound(c, v * 9);
      t.sound("thud", 1, c);
    }
    // The horn, before the crossings.
    horn -= dt;
    if (
      horn <= 0 &&
      crossings.some((q) => {
        const d = train[0].z - q.z;
        return d > 40 && d < 80 && Math.abs(p.z - q.z) < 260;
      })
    ) {
      horn = 7;
      t.sound("horn", 0, train[0]);
    }
  }
  // --- drivers on the country road ---
  const most = t.few ? 2 : 4;
  let more = 0;
  function drivers(dt: number) {
    const mine = t.cars.filter((c) => c.tag === "rural");
    for (const c of mine) {
      if (!near() || far(c, p) > 330) {
        if (c !== t.car()) t.drop(c);
        continue;
      }
      if (c === t.car() || c.dead || c.driver !== "errand") continue;
      while (c.path.length > 1 && far(c, c.path[0]) < 10) c.path.shift();
      const next = c.path[0];
      if (!next || (c.path.length < 2 && far(c, next) < 12)) {
        t.drop(c);
        continue;
      }
      // It waits for the train and for whoever stands in its way.
      const stop =
        crossings.some(
          (q) =>
            closing(q.z, clock) &&
            far(q, c) < 24 &&
            far(q, c) > 7 &&
            far(q, next) < far(q, c),
        ) ||
        [p as Spot, ...t.cars].some((o) => {
          if (o === c) return false;
          const dx = o.x - c.x,
            dz = o.z - c.z,
            ahead = -dx * Math.sin(c.yaw) - dz * Math.cos(c.yaw),
            aside = Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw));
          return ahead > 0 && ahead < 5 + c.v.speed * 0.9 && aside < 2;
        });
      if (stop) {
        c.v.speed *= Math.exp(-dt * 3.2);
        c.stuck = c.back = 0;
      } else t.follow(c, next, 14, dt);
    }
    if (!near() || (more -= dt) > 0 || mine.length >= most) return;
    more = 2.5;
    const way = cruisers(p, t.random);
    if (!way || t.cars.some((c) => far(c, way[0]) < 14)) return;
    const [a, b] = way,
      c = t.make({
        ...a,
        yaw: Math.atan2(-(b.x - a.x), -(b.z - a.z)),
        model: [0, 1, 1, 5][Math.floor(t.random() * 4)],
      });
    Object.assign(c, { driver: "errand", tag: "rural", crew: 1, path: way });
    c.v.speed = 11;
  }
  return {
    fish,
    runs,
    train,
    boxes,
    get peak() {
      return peak;
    },
    get speed() {
      return v;
    },
    get clock() {
      return clock;
    },
    // For tests and pictures: the time of the railway.
    set clock(n: number) {
      clock = n;
    },
    get line() {
      return line;
    },
    get run() {
      return run;
    },
    get goal() {
      return run && { ...trials[run.i].gates[run.next], r: 6 };
    },
    // The next two gates, as rings over the road.
    gates() {
      if (!run) return [];
      return trials[run.i].gates
        .slice(run.next, run.next + 2)
        .map((q) => ({ ...q, y: hill(q.x, q.z) + 1.5, r: 5.5 }));
    },
    // What the panel says, if anything.
    get text() {
      if (run) {
        const q = trials[run.i];
        return (
          q.name +
          " · gate " +
          (run.next + 1) +
          " of " +
          q.gates.length +
          " · " +
          run.time.toFixed(1) +
          " s · gold in " +
          q.gold +
          " s"
        );
      }
      if (!line) return;
      return line.at === "wait"
        ? "The line is out. Wait for a bite."
        : line.at === "bite"
          ? "A bite! Pull now!"
          : line.tight
            ? "It fights. Wait!"
            : "It rests. Reel in!";
    },
    get count() {
      return fish.filter((n, i) => n && i < fishes.length - 1).length;
    },
    get medals() {
      return runs.filter(Boolean).length;
    },
    action(): { label: string; run: () => void } | undefined {
      if (!near()) return;
      const c = t.car();
      if (c) {
        if (run) return;
        const i = ready();
        if (i >= 0)
          return {
            label: "Timed run: " + trials[i].name,
            run() {
              if (t.stars()) return t.say("Lose the police first.", 3);
              run = { i, next: 0, time: 0 };
              t.lap?.("start", i);
              t.sound("gate");
              t.say(trials[i].line, 5);
            },
          };
        if (
          c.kind === "car" &&
          far(p, spots.garage) < 6 &&
          Math.abs(c.v.speed) < 2
        )
          return {
            label: "Repair · " + fix,
            run() {
              if (p.cash < fix)
                return t.say("That costs " + fix + " credits.", 3);
              p.cash -= fix;
              Object.assign(c, {
                hp: 260,
                burning: undefined,
                flat: undefined,
              });
              changed = true;
              t.sound("perk");
              t.say("“Good as new. Well, good as before.”", 4);
            },
          };
        return;
      }
      if (line)
        return {
          label: line.at === "wait" ? "Wait for a bite" : "Pull",
          run: strike,
        };
      if (angler() && !t.stars() && !t.busy())
        return {
          label: "Cast a line",
          run() {
            line = { at: "wait", left: 3 + t.random() * 7 };
            t.sound("splash");
            if (!told)
              t.say("Stand still, and pull as soon as something bites.", 4);
            told = true;
          },
        };
      const box = boxes().find(
        (b) => b.full && far(b, p) < 2.6 && Math.abs(p.y - b.y) < 2,
      );
      if (box)
        return {
          label: "Open the crate",
          run() {
            const n = 60 + Math.floor(t.random() * 90) + (v > 3 ? 60 : 0);
            empty[box.k] = clock + 600;
            p.cash += n;
            changed = true;
            t.sound("spree", 1);
            t.say("Machine parts, worth " + n + " credits.", 3);
          },
        };
      if (far(p, spots.diner) < 3 && p.hp < 100)
        return {
          label: "Stew of the day · " + meal,
          run() {
            if (p.cash < meal)
              return t.say("That costs " + meal + " credits.", 3);
            p.cash -= meal;
            p.hp = 100;
            changed = true;
            t.sound("perk");
            t.say("“Careful, it is hot. Everything here is.”", 4);
          },
        };
    },
    step(dt: number) {
      clock += dt;
      roll(dt);
      drivers(dt);
      if (!near()) {
        line = undefined;
        if (run) race(dt);
        return;
      }
      fishing(dt);
      race(dt);
      if (!peak && far(p, spots.summit) < 22) {
        peak = changed = true;
        p.cash += 300;
        t.sound("victory");
        t.banner("The Summit", "The whole country below you · +300 credits");
      }
    },
    reset() {
      line = run = undefined;
    },
    save: () => ({ rural: { fish: [...fish], runs: [...runs], peak } }),
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
  };
}
