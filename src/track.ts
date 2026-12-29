// Tracks that players build themselves: gates, ramps, boost strips and
// barrels in the city. A track and a ghost fit into a link.
import { beat, pack, unpack, type Pose, type Track as Run } from "./ghost";
import type { Row } from "./phone";
import type { Spot } from "./crosstown";
import type { Block } from "./types";

export const kinds = ["Gate", "Ramp", "Boost strip", "Barrels"] as const;
// 0 to 3, as in the list above. Angles come in steps of fifteen degrees.
export type Piece = Spot & { k: number; turn: number };
export type Plan = { laps: number; pieces: Piece[] };
export const most = [30, 12, 16, 20],
  slots = 5,
  reach = 6,
  ramp = { long: 7.5, wide: 4.6, high: 1.8 },
  strip = { long: 7, wide: 4 };
const laps = [0, 1, 2, 3, 5],
  slope = ramp.high / ramp.long,
  // The widest part of the map that a link may use.
  wall = 8000,
  longest = 240;
export const angle = (q: Piece) => (q.turn * Math.PI) / 12;
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const gates = (plan: Plan) => plan.pieces.filter((q) => !q.k);
// How often a gate is passed after the start.
const passes = (plan: Plan) => {
  const n = gates(plan).length;
  return plan.laps ? n * plan.laps : n - 1;
};
export function metres(plan: Plan) {
  const list = gates(plan);
  let sum = 0;
  for (let i = 1; i <= passes(plan); i++)
    sum += far(list[(i - 1) % list.length], list[i % list.length]);
  return Math.round(sum);
}
export const ready = (plan: Plan) => gates(plan).length >= (plan.laps ? 3 : 2);

// --- links ---
const letters =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export const limit = 12000;
function text(bytes: number[]) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n =
      (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    for (let j = 0; j < Math.min(4, bytes.length - i + 1); j++)
      out += letters[(n >> (18 - 6 * j)) & 63];
  }
  return out;
}
function bytes(code: string) {
  const out: number[] = [];
  if (code.length % 4 === 1) return;
  for (let i = 0; i < code.length; i += 4) {
    let n = 0;
    const part = code.slice(i, i + 4);
    for (let j = 0; j < 4; j++) {
      const v = j < part.length ? letters.indexOf(part[j]) : 0;
      if (v < 0) return;
      n = (n << 6) | v;
    }
    for (let j = 0; j < part.length - 1; j++)
      out.push((n >> (16 - 8 * j)) & 255);
  }
  return out;
}
const sum = (list: number[]) =>
  list.reduce((h, b) => Math.imul(h ^ b, 16777619) >>> 0, 2166136261);
function writer() {
  const out: number[] = [];
  return {
    out,
    byte: (n: number) => void out.push(n & 255),
    pair: (n: number) => void out.push((n >> 8) & 255, n & 255),
    // Small numbers of either sign take one byte.
    small(n: number) {
      let v = n < 0 ? -2 * n - 1 : 2 * n;
      while (v > 127) {
        out.push((v & 127) | 128);
        v = Math.floor(v / 128);
      }
      out.push(v);
    },
  };
}
const body = (plan: Plan) => {
  const w = writer();
  w.byte(1);
  w.byte(plan.laps);
  w.byte(plan.pieces.length);
  for (const { k, turn, x, z } of plan.pieces) {
    w.byte(k * 32 + turn);
    w.pair(Math.round(x * 2) + 32768);
    w.pair(Math.round(z * 2) + 32768);
  }
  return w;
};
// The same track always has the same name.
export const naming = (plan: Plan) =>
  "track" + sum(body(plan).out).toString(36);
// A ghost in a link has a pose every 0.4 seconds, without its lean.
const parts = [10, 10, 10, 50];
export function encode(plan: Plan, ghost?: Run): string {
  const w = body(plan);
  if (ghost && ghost.time < longest && ghost.body.kind === "car") {
    const all = unpack(ghost.path),
      list = all.filter((_, i) => i % 2 === 0);
    if (all.length % 2 === 0) {
      // One step further on, so that the last pose lies in the middle again.
      const [a, b] = all.slice(-2),
        on = (k: "x" | "y" | "z" | "yaw", most: number) =>
          Math.max(-most, Math.min(most, 2 * b[k] - a[k]));
      list.push({
        ...b,
        x: on("x", wall),
        y: on("y", 59),
        z: on("z", wall),
        yaw: on("yaw", 1999),
      });
    }
    w.byte(1);
    w.byte(ghost.body.model);
    w.pair(Math.round(ghost.time * 100));
    for (let i = 0; i < passes(plan); i++)
      w.pair(Math.round((ghost.gates[i] ?? ghost.time) * 100));
    w.pair(list.length);
    const last = [0, 0, 0, 0],
      pace = [0, 0, 0, 0];
    for (const p of list)
      [p.x, p.y, p.z, p.yaw].forEach((v, i) => {
        // Only the change of the speed, which is nearly always small.
        const n = Math.round(v * parts[i]),
          d = n - last[i];
        w.small(d - pace[i]);
        pace[i] = d;
        last[i] = n;
      });
  } else w.byte(0);
  const check = sum(w.out);
  w.pair(check);
  const out = text(w.out);
  return out.length > limit ? encode(plan) : out;
}
// Reads a link from anybody. Nothing in it is trusted. The own list may hold
// a track that is not finished yet.
export function decode(
  code: string,
  part = false,
): { plan: Plan; ghost?: Run } | undefined {
  if (code.length > limit || code.length < 12) return;
  const all = bytes(code);
  if (!all) return;
  const data = all.slice(0, -2);
  if ((sum(data) & 65535) !== (all.at(-2)! << 8) + all.at(-1)!) return;
  let i = 0;
  const byte = () => data[i++] ?? NaN,
    pair = () => byte() * 256 + byte(),
    small = () => {
      let v = 0,
        k = 1;
      for (let j = 0; j < 5; j++) {
        const b = byte();
        v += (b & 127) * k;
        if (b < 128) return v % 2 ? -(v + 1) / 2 : v / 2;
        k *= 128;
      }
      return NaN;
    };
  if (byte() !== 1) return;
  const plan: Plan = { laps: byte(), pieces: [] },
    n = byte();
  if (!laps.includes(plan.laps) || !(n <= most.reduce((a, b) => a + b))) return;
  for (let j = 0; j < n; j++) {
    const b = byte(),
      q = {
        k: b >> 5,
        turn: b & 31,
        x: (pair() - 32768) / 2,
        z: (pair() - 32768) / 2,
      };
    if (
      !(q.k < 4 && q.turn < 24) ||
      !(Math.abs(q.x) <= wall && Math.abs(q.z) <= wall) ||
      (q.k === 1 && q.turn % 6)
    )
      return;
    plan.pieces.push(q);
  }
  if (!part && !ready(plan)) return;
  if (most.some((m, k) => plan.pieces.filter((q) => q.k === k).length > m))
    return;
  const flag = byte();
  if (flag === 0) return i === data.length ? { plan } : undefined;
  if (flag !== 1) return;
  const model = byte(),
    time = pair() / 100,
    marks = Array.from({ length: passes(plan) }, () => pair() / 100),
    count = pair();
  if (!(model < 9 && time >= 3 && time < longest)) return;
  if (marks.some((t, j) => !(t <= time && t >= (marks[j - 1] ?? 0)))) return;
  if (!(count >= 2 && Math.abs((count - 1) * 2 * beat - time) < 1)) return;
  const at = [0, 0, 0, 0],
    pace = [0, 0, 0, 0],
    list: Pose[] = [];
  for (let j = 0; j < count; j++) {
    for (let k = 0; k < 4; k++) at[k] += pace[k] += small();
    const [x, y, z, yaw] = at.map((v, k) => v / parts[k]);
    if (
      !(Math.abs(x) <= wall && Math.abs(z) <= wall) ||
      !(Math.abs(y) < 60 && Math.abs(yaw) < 2000)
    )
      return;
    list.push({ x, y, z, yaw, tilt: 0, roll: 0 });
  }
  if (i !== data.length) return;
  // Poses in between, so that it moves like any other ghost.
  const path = list.flatMap((p, j) => {
    const q = list[j + 1];
    if (!q) return [p];
    const half = { ...p };
    for (const k of ["x", "y", "z", "yaw"] as const)
      half[k] = (p[k] + q[k]) / 2;
    return [p, half];
  });
  return {
    plan,
    ghost: {
      time,
      gates: marks,
      body: { kind: "car", model },
      path: pack(path),
    },
  };
}

// --- in the world ---
const local = (q: Piece, p: Spot) => {
  const s = Math.sin(angle(q)),
    k = Math.cos(angle(q)),
    x = p.x - q.x,
    z = p.z - q.z;
  // Metres to the right and forward.
  return { side: x * k - z * s, on: -x * s - z * k };
};
export type Barrel = Spot & {
  y: number;
  vx: number;
  vy: number;
  vz: number;
  // How far it has tipped over, and which way it rolls.
  tip: number;
  yaw: number;
  hit: boolean;
};
type Body = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vy: number;
  kind: string;
  model: number;
  dead: boolean;
  v: { speed: number };
};
type World = {
  p: Spot & { y: number; yaw: number };
  car: () => Body | undefined;
  // Puts the player in a car at a place, their own if they sit in one.
  place: (at: Spot & { yaw: number }) => void;
  // Whether anything may be built here.
  free: (at: Spot, r: number) => boolean;
  quiet: () => boolean;
  start: (id: string, car: Body) => void;
  stop: () => void;
  gate: () => void;
  finish: () => string;
  best: (id: string) => Run | undefined;
  lend: (id: string, run?: Run) => void;
  say: (text: string, seconds?: number) => void;
  banner: (title: string, line: string) => void;
  sound: (name: string) => void;
};
export type Drive = {
  // Gates passed after the start, of all.
  done: number;
  of: number;
  t: number;
  // Seconds until the start, and without a car or a gate.
  wait: number;
  idle: number;
};
export function road(t: World) {
  const { p } = t;
  let own: Plan[] = [],
    plan: Plan | undefined,
    // Which of the player's own it is. A track from a link has none.
    slot: number | undefined,
    from: { time?: number } | undefined,
    view: "list" | "one" | "build" = "list",
    run: Drive | undefined,
    barrels: Barrel[] = [],
    changed = false,
    grid = { x: 0, z: 0, yaw: 0 },
    on: Piece | undefined,
    boosted: Piece | undefined;
  const stats = { built: false, passed: false };
  const name = () =>
    slot === undefined ? "Track from a link" : "Track " + (slot + 1);
  function stand() {
    barrels = (plan?.pieces ?? [])
      .filter((q) => q.k === 3)
      .flatMap((q) =>
        [-1, 0, 1].map((i) => ({
          x: q.x + Math.cos(angle(q)) * i * 1.3,
          z: q.z - Math.sin(angle(q)) * i * 1.3,
          y: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          tip: 0,
          yaw: angle(q),
          hit: false,
        })),
      );
  }
  function show(next: Plan | undefined, i?: number) {
    if (run) quit();
    plan = next;
    slot = i;
    from = undefined;
    stand();
  }
  function edited(old: string) {
    // Another track, so the best time no longer counts.
    if (naming(plan!) !== old) t.lend(old);
    changed = true;
    stand();
  }
  // Where the next piece goes: in front of the car or the player.
  function ahead(k: number): Piece {
    const c = t.car(),
      yaw = c?.yaw ?? p.yaw,
      d = c ? 9 : 5,
      step = k === 1 ? 6 : 1,
      turn = Math.round((yaw * 12) / Math.PI / step) * step,
      half = (n: number) => Math.round(n * 2) / 2;
    return {
      k,
      turn: ((turn % 24) + 24) % 24,
      x: half(p.x - Math.sin(yaw) * d),
      z: half(p.z - Math.cos(yaw) * d),
    };
  }
  function add(k: number) {
    if (!plan || slot === undefined) return;
    const q = ahead(k),
      same = plan.pieces.filter((o) => o.k === k),
      old = naming(plan);
    if (same.length >= most[k])
      return t.say("That is all of them: " + most[k] + ".", 3);
    if (!t.free(q, k ? 2 : 1)) return t.say("There is no room here.", 3);
    if (plan.pieces.some((o) => far(o, q) < (o.k === k ? (k ? 5 : 12) : 2)))
      return t.say("Too close to the last one. Go on a little.", 3);
    plan.pieces.push(q);
    edited(old);
    t.sound("loaded");
  }
  function quit(line = "") {
    if (!run) return;
    run = undefined;
    t.stop();
    stand();
    if (line) t.say(line, 4);
  }
  function go() {
    if (!plan) return;
    if (!ready(plan))
      return t.say(
        plan.laps
          ? "Laps need three gates or more."
          : "A track needs a start and a finish. Two gates or more.",
        4,
      );
    if (!t.quiet())
      return t.say("Not now. Lose the police and finish your job.", 4);
    quit();
    stand();
    const [first] = gates(plan),
      yaw = angle(first);
    grid = {
      x: first.x + Math.sin(yaw) * 7,
      z: first.z + Math.cos(yaw) * 7,
      yaw,
    };
    t.place(grid);
    on = boosted = undefined;
    run = { done: 0, of: passes(plan), t: 0, wait: 3, idle: 0 };
    t.sound("gate");
  }
  // The gate to pass next, or the start while waiting.
  const next = (n = 0) => {
    if (!run || !plan) return;
    const list = gates(plan),
      i = run.done + 1 + n;
    return i <= run.of ? list[i % list.length] : undefined;
  };
  function back() {
    const c = t.car();
    if (!run || run.wait > 0 || !c || !plan) return false;
    const list = gates(plan),
      q = list[run.done % list.length];
    t.place({ x: q.x, z: q.z, yaw: angle(q) });
    on = undefined;
    t.sound("gate");
    return true;
  }
  function lift(x: number, z: number) {
    for (const q of plan?.pieces ?? []) {
      if (q.k !== 1 || Math.abs(x - q.x) > 6 || Math.abs(z - q.z) > 6) continue;
      const { side, on } = local(q, { x, z });
      if (Math.abs(side) <= ramp.wide / 2 && Math.abs(on) <= ramp.long / 2)
        return (on + ramp.long / 2) * slope;
    }
    return 0;
  }
  // The high end of a ramp, for whoever does not come up the slope.
  const block = (q: Piece, a: number, b: number, h: number): Block => {
    const across = q.turn % 12 === 0,
      mid = (a + b) / 2,
      l = b - a;
    return {
      x: q.x - Math.sin(angle(q)) * mid,
      z: q.z - Math.cos(angle(q)) * mid,
      w: across ? ramp.wide : l,
      d: across ? l : ramp.wide,
      base: 0,
      h,
    };
  };
  function obstacles(c: Body, last: Spot, dt: number) {
    if (!plan) return;
    // Off the lip of a ramp, and into the air.
    const under = plan.pieces.find(
      (q) =>
        q.k === 1 &&
        Math.abs(local(q, c).side) < ramp.wide / 2 &&
        Math.abs(local(q, c).on) <= ramp.long / 2,
    );
    if (on && !under) {
      const { side, on: u } = local(on, c);
      if (
        u > ramp.long / 2 &&
        u < ramp.long / 2 + 6 &&
        Math.abs(side) < ramp.wide / 2 + 0.6 &&
        c.v.speed > 5 &&
        c.y > ramp.high * 0.6 &&
        Math.cos(c.yaw - angle(on)) > 0.8
      )
        c.vy = c.v.speed * slope * 1.05;
    }
    on = under;
    const push = plan.pieces.find((q) => {
      if (q.k !== 2) return false;
      const a = local(q, c),
        b = local(q, last);
      return (
        Math.abs(a.side) < strip.wide / 2 + 0.6 &&
        Math.min(a.on, b.on) < strip.long / 2 &&
        Math.max(a.on, b.on) > -strip.long / 2
      );
    });
    if (
      push &&
      push !== boosted &&
      c.y < 0.5 &&
      c.v.speed > 2 &&
      Math.cos(c.yaw - angle(push)) > 0.5
    ) {
      c.v.speed = Math.max(c.v.speed, Math.min(66, c.v.speed + 13));
      t.sound("zip");
    }
    boosted = push;
    // Barrels fly, and cost a little speed each.
    const s = -Math.sin(c.yaw),
      k = -Math.cos(c.yaw),
      v = c.v.speed;
    for (const b of barrels) {
      if (b.hit || Math.abs(v) < 0.5 || c.y > 1) continue;
      const x = b.x - c.x,
        z = b.z - c.z;
      if (
        Math.abs(x * s + z * k) > 2.7 + Math.abs(v) * dt ||
        Math.abs(x * k - z * s) > 1.35
      )
        continue;
      b.hit = true;
      const out =
        Math.sign(x * k - z * s || 1) * Math.min(4, Math.abs(v) * 0.2);
      b.vx = s * v * 1.1 + k * out;
      b.vz = k * v * 1.1 - s * out;
      b.vy = 2 + Math.abs(v) * 0.13;
      b.yaw = c.yaw;
      c.v.speed *= 0.93;
      t.sound("thud");
    }
  }
  function roll(dt: number) {
    for (const b of barrels) {
      if (!b.hit || (!b.vx && !b.vz && !b.vy)) continue;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y += b.vy * dt;
      b.vy -= 15 * dt;
      b.tip += dt * 7;
      if (b.y > 0) continue;
      b.y = 0;
      b.vy = b.vy < -2 ? b.vy * -0.35 : 0;
      const slow = Math.exp(-dt * 2.2);
      b.vx *= slow;
      b.vz *= slow;
      if (Math.hypot(b.vx, b.vz) < 0.4 && !b.vy) {
        b.vx = b.vz = 0;
        b.tip = Math.PI / 2;
      }
    }
  }
  let last: Spot = { x: p.x, z: p.z };
  return {
    stats,
    get plan() {
      return plan;
    },
    get run() {
      return run;
    },
    get barrels() {
      return barrels;
    },
    get building() {
      return view === "build" && !run;
    },
    get own() {
      return own;
    },
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
    // What the view does with a link. Set by the view.
    send: undefined as ((code: string) => void) | undefined,
    save: () => own.map((q) => encode(q)),
    load(saved: unknown) {
      own = [];
      for (const code of Array.isArray(saved) ? saved.slice(0, slots) : []) {
        const q = typeof code === "string" ? decode(code, true) : undefined;
        if (q) own.push(q.plan);
      }
    },
    // A track that somebody sent.
    invite(code: string) {
      const q = decode(code);
      if (!q) return;
      show(q.plan);
      from = { time: q.ghost?.time };
      const id = naming(q.plan),
        mine = t.best(id);
      if (q.ghost && !(mine && mine.time <= q.ghost.time)) t.lend(id, q.ghost);
      view = "one";
      return {
        gates: gates(q.plan).length,
        metres: metres(q.plan),
        time: q.ghost?.time,
      };
    },
    list: () => void (view = "list"),
    next,
    ahead: () => ahead(0),
    go,
    back,
    quit,
    lift,
    // Stairs of low steps for feet, and the sides for cars.
    get stairs() {
      return (plan?.pieces ?? [])
        .filter((q) => q.k === 1)
        .flatMap((q) =>
          Array.from({ length: 7 }, (_, i) => {
            const l = ramp.long / 7,
              a = i * l - ramp.long / 2;
            return block(q, a, a + l, ((i + 0.6) / 7) * ramp.high);
          }),
        );
    },
    // What a vehicle runs into. Whoever comes straight up the slope does not,
    // however long the vehicle is.
    sides(c: Spot & { yaw: number }) {
      return (plan?.pieces ?? [])
        .filter((q) => {
          if (q.k !== 1) return false;
          const { side, on } = local(q, c);
          return !(
            on < 0 &&
            Math.abs(side) < ramp.wide / 2 &&
            Math.cos(c.yaw - angle(q)) > 0.85
          );
        })
        .map((q) => block(q, -0.4, ramp.long / 2, ramp.high));
    },
    get text() {
      if (!run || !plan) return;
      if (run.wait > 0) return "Get ready · " + Math.ceil(run.wait);
      const n = gates(plan).length;
      return (
        name() +
        (plan.laps > 1
          ? " · lap " + (Math.floor(run.done / n) + 1) + " of " + plan.laps
          : "") +
        " · gate " +
        (run.done + 1) +
        " of " +
        run.of +
        " · " +
        run.t.toFixed(1) +
        " s"
      );
    },
    step(dt: number) {
      const c = t.car(),
        was = last;
      last = { x: p.x, z: p.z };
      if (!plan) return;
      roll(dt);
      const fits = c && !c.dead && (c.kind === "car" || c.kind === "jeep");
      if (fits && far(was, last) < 12) obstacles(c, was, dt);
      if (!run) return;
      if (!t.quiet()) return quit("The track has to wait.");
      if (run.wait > 0) {
        const n = Math.ceil(run.wait);
        if (!c) return quit("Called off.");
        run.wait -= dt;
        // Nobody creeps over the line.
        c.v.speed = 0;
        Object.assign(c, grid);
        if (run.wait <= 0) {
          t.start(naming(plan), c);
          t.sound("win");
          t.say("Go!", 1.5);
        } else if (Math.ceil(run.wait) !== n) t.sound("gate");
        return;
      }
      run.t += dt;
      run.idle += dt;
      if (run.idle > (fits ? 60 : 12)) return quit("Called off.");
      const q = next();
      if (!q || !fits || far(was, last) > 12) return;
      const x = last.x - was.x,
        z = last.z - was.z,
        l = x * x + z * z,
        k = l
          ? Math.max(
              0,
              Math.min(1, ((q.x - was.x) * x + (q.z - was.z) * z) / l),
            )
          : 1;
      if (far({ x: was.x + x * k, z: was.z + z * k }, q) > reach) return;
      run.idle = 0;
      run.done++;
      if (run.done < run.of) {
        t.sound("level");
        t.gate();
        return;
      }
      const time = run.t;
      run = undefined;
      const line = t.finish();
      if (slot !== undefined && gates(plan).length >= 5) stats.built = true;
      if (from?.time !== undefined && slot === undefined && time < from.time) {
        stats.passed = true;
        from.time = time;
      }
      t.sound("win");
      t.banner(
        name() + " · " + time.toFixed(1) + " s",
        (line.replace(/^ · /, "") || "Finished") + " · Share it from the phone",
      );
      stand();
    },
    // The pages of the phone.
    rows(back: Row, shut: () => void): Row[] {
      const row = (
          name: string,
          note: string,
          line: string,
          run: () => void,
          on = false,
        ): Row => ({ name, note, line, run, on }),
        about = (q: Plan) => {
          const best = t.best(naming(q));
          return (
            gates(q).length +
            " gates" +
            (best ? " · best " + best.time.toFixed(1) + " s" : "")
          );
        };
      if (run)
        return [
          row("Back to the last gate", "", "The clock goes on.", () => {
            shut();
            this.back();
          }),
          row("Start again", "", "", () => {
            shut();
            go();
          }),
          row("Call it off", "", "", () => {
            shut();
            quit("Called off.");
          }),
        ];
      if (!plan || view === "list")
        return [
          ...own.map((q, i) =>
            row(
              "Track " + (i + 1),
              about(q),
              "Drive, change or share it.",
              () => {
                show(q, i);
                view = "one";
              },
              slot === i && plan === q,
            ),
          ),
          ...(own.length < slots
            ? [
                row(
                  "New track",
                  "Build one",
                  "Drive through the city and put things down where you are.",
                  () => {
                    own.push({ laps: 0, pieces: [] });
                    show(own.at(-1), own.length - 1);
                    view = "build";
                  },
                ),
              ]
            : []),
          ...(plan
            ? [
                row("Clear the streets", name(), "Puts the track away.", () =>
                  show(undefined),
                ),
              ]
            : []),
          back,
        ];
      const track = plan,
        home = row("Back", "", "", () => {
          // An empty one is not kept.
          own = own.filter((q) => q.pieces.length);
          if (!plan!.pieces.length) show(undefined);
          else if (slot !== undefined) slot = own.indexOf(plan!);
          view = "list";
        });
      if (view === "build") {
        const left = (k: number) =>
          track.pieces.filter((q) => q.k === k).length + " of " + most[k];
        return [
          row(
            "Gate",
            left(0),
            "The first one is the start. Drive through them in the same order.",
            () => add(0),
          ),
          row("Ramp", left(1), "Rises the way you look.", () => add(1)),
          row("Boost strip", left(2), "A push the way you look.", () => add(2)),
          row("Barrels", left(3), "Three across the road.", () => add(3)),
          row(
            "Take back",
            track.pieces.length ? kinds[track.pieces.at(-1)!.k] : "",
            "Removes the last piece.",
            () => {
              const old = naming(track);
              if (!track.pieces.pop()) return;
              edited(old);
              t.sound("tick");
            },
          ),
          row(
            "Laps",
            track.laps ? String(track.laps) : "One way",
            "One way ends at the last gate. Laps end at the first.",
            () => {
              const old = naming(track);
              track.laps = laps[(laps.indexOf(track.laps) + 1) % laps.length];
              edited(old);
            },
          ),
          row("Ready", metres(track) + " m", "", () => {
            if (!track.pieces.length) return home.run();
            view = "one";
          }),
        ];
      }
      return [
        row(
          "Drive it",
          about(track),
          "Three seconds, then the clock runs. R goes back to the last gate.",
          () => {
            if (ready(track) && t.quiet()) shut();
            go();
          },
        ),
        row(
          "Share it",
          t.best(naming(track)) ? "Link with your ghost" : "Link",
          "Whoever opens the link drives this track. Nothing is sent to a server.",
          () => {
            if (!ready(track)) return go();
            this.send?.(encode(track, t.best(naming(track))));
          },
        ),
        slot === undefined
          ? row("Keep it", own.length + " of " + slots, "", () => {
              if (own.length >= slots)
                return t.say("Five tracks are the limit. Delete one first.", 4);
              own.push(track);
              slot = own.length - 1;
              changed = true;
              t.sound("loaded");
            })
          : row(
              "Change it",
              metres(track) + " m",
              "A change clears its best time.",
              () => {
                view = "build";
              },
            ),
        ...(slot === undefined
          ? []
          : [
              row("Delete it", "", "", () => {
                t.lend(naming(track));
                own = own.filter((q) => q !== track);
                changed = true;
                show(undefined);
                view = "list";
              }),
            ]),
        home,
      ];
    },
  };
}
export type Road = ReturnType<typeof road>;
