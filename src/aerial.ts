import type { Block } from "./types";
import { cityBounds } from "./metro";
import { trackFloor } from "./tracks";

// Kinematic flight above the city. Heights are metres above the street.
type Point = { x: number; z: number };
const limit = (n: number, m: number) => Math.max(-m, Math.min(m, n));
const over = (b: Block, x: number, z: number, margin = 0) =>
  Math.abs(x - b.x) < b.w / 2 + margin && Math.abs(z - b.z) < b.d / 2 + margin;
const top = (b: Block) => (b.base ?? 0) + (b.h ?? 5.1);

// Highest roof, terrace or railway beam below a height at one point.
export function surface(x: number, z: number, y: number, blocks: Block[]) {
  let floor = trackFloor(x, z, y);
  for (const b of blocks)
    if (top(b) <= y && top(b) > floor && over(b, x, z)) floor = top(b);
  return floor;
}
function inside(x: number, z: number, y: number, blocks: Block[]) {
  return blocks.some(
    (b) => (b.base ?? 0) < y + 1.6 && top(b) > y + 0.6 && over(b, x, z, 0.35),
  );
}

export function unfold(yaw: number, y: number, speed = 11, rise = 4.5) {
  // dive and turn follow the pilot's hands. clear is the height above ground.
  return {
    heading: yaw,
    bank: 0,
    speed,
    rise,
    y,
    age: 0,
    dive: 0,
    turn: 0,
    clear: 50,
  };
}
export type Glide = ReturnType<typeof unfold>;
// dive runs from -1 (flare) to 1. Speed gained in a dive buys back height.
export function glide(
  g: Glide,
  p: Point & { yaw: number },
  dt: number,
  dive: number,
  turn: number,
  blocks: Block[],
): "flying" | "landed" | "crashed" {
  const smooth = (rate: number) => 1 - Math.exp(-rate * dt);
  dive = limit(dive, 1);
  g.age += dt;
  g.dive += (dive - g.dive) * smooth(5);
  p.yaw -= limit(turn, 1) * dt * 1.35;
  const delta = p.yaw - g.heading,
    error = Math.atan2(Math.sin(delta), Math.cos(delta));
  p.yaw = g.heading + limit(error, 1);
  const roll = limit(error * 1.6, 0.8);
  // Weight goes across first and comes back as the wing follows.
  g.turn +=
    (limit((g.bank - roll) * 2.2 - g.bank * 0.35, 1) - g.turn) * smooth(7);
  g.bank += (roll - g.bank) * smooth(4);
  g.heading += (dt * 9.81 * Math.tan(g.bank)) / Math.max(7, g.speed * 0.7);
  const target = 13 + (dive > 0 ? 14 : 4.5) * dive,
    change = limit(target - g.speed, 5 * dt);
  const sink =
    1.45 +
    (dive > 0 ? 9.5 * dive * dive : 1.1 * dive * dive) +
    1.2 * g.bank ** 2;
  // Trade speed for height with losses. Diving is paid for by the sink rate.
  const zoom = change < 0 ? (-0.55 * change * g.speed) / (9.81 * dt) : 0;
  g.speed += change;
  g.rise += (zoom - sink - g.rise) * smooth(2.4);
  const x = limit(p.x - g.speed * dt * Math.sin(g.heading), cityBounds.x - 1),
    z = limit(p.z - g.speed * dt * Math.cos(g.heading), cityBounds.z - 1);
  if (inside(x, z, g.y, blocks)) return "crashed";
  const floor = surface(x, z, g.y + 0.6, blocks);
  p.x = x;
  p.z = z;
  g.y += g.rise * dt;
  g.clear = g.y - floor;
  if (g.y > floor + 0.02) return "flying";
  g.y = floor;
  return "landed";
}

type Vec = { x: number; y: number; z: number };
export type Line = {
  // The hook bites the roof lip. The climber ends standing at land.
  edge: Vec;
  land: Vec;
  phase: "throw" | "swing" | "vault";
  // Seconds in this phase, and how long the hook needs to arrive.
  at: number;
  flight: number;
  from: Vec;
  v: Vec;
  // Paid-out rope, winch speed and the pull it feels, in multiples of gravity.
  length: number;
  rate: number;
  pull: number;
  grounded: boolean;
  // Outward normal of the wall under the climber's feet.
  wall?: Point;
  touch: number;
  // Closest approach so far, time without progress and freeing kicks used.
  best: number;
  stall: number;
  kicks: number;
};
export const reach = 130;
// Follow the view to a wall, then run the line to the roof edge above it.
export function aim(
  p: Point & { yaw: number; pitch: number },
  y: number,
  blocks: Block[],
): Line | undefined {
  const eye = y + 1.6,
    dx = -Math.sin(p.yaw) * Math.cos(p.pitch),
    dy = Math.sin(p.pitch),
    dz = -Math.cos(p.yaw) * Math.cos(p.pitch);
  let near: number = reach,
    face: { x: number; z: number } | undefined;
  for (const b of blocks) {
    if (b.w < 4 && b.d < 4) continue;
    if (Math.hypot(b.x - p.x, b.z - p.z) > reach + (b.w + b.d) / 2) continue;
    let from = 0,
      to = near,
      nx = 0,
      nz = 0;
    for (const [o, d, c, r, axis] of [
      [p.x, dx, b.x, b.w / 2, 0],
      [eye, dy, ((b.base ?? 0) + top(b)) / 2, (b.h ?? 5.1) / 2, 1],
      [p.z, dz, b.z, b.d / 2, 2],
    ] as const) {
      const inv = 1 / (d || 1e-9),
        a = (c - r - o) * inv,
        e = (c + r - o) * inv,
        enter = Math.min(a, e);
      if (enter > from) {
        from = enter;
        nx = axis === 0 ? -Math.sign(d) : 0;
        nz = axis === 2 ? -Math.sign(d) : 0;
      }
      to = Math.min(to, Math.max(a, e));
    }
    if (from <= 0 || from >= to) continue;
    near = from;
    // Only vertical faces hold a hook. A roof seen from above ends the view.
    face = nx || nz ? { x: nx, z: nz } : undefined;
  }
  if (!face) return;
  const hx = p.x + dx * near,
    hz = p.z + dz * near;
  for (const depth of [1.6, 3]) {
    const land = { x: hx - face.x * depth, y: 0, z: hz - face.z * depth };
    land.y = surface(land.x, land.z, Infinity, blocks);
    if (land.y - y < 2.5 || !blocks.some((b) => over(b, land.x, land.z)))
      continue;
    // The rope needs a clear run to a point just outside the roof.
    const out = {
      x: hx + face.x * 2.6,
      y: land.y + 0.8,
      z: hz + face.z * 2.6,
    };
    const span = Math.hypot(out.x - p.x, out.y - eye, out.z - p.z);
    if (span > reach) return;
    let clear = true;
    for (let s = 1.5; s < span && clear; s += 1) {
      const u = s / span,
        x = p.x + (out.x - p.x) * u,
        z = p.z + (out.z - p.z) * u,
        h = y + 0.5 + (out.y - y - 0.5) * u;
      clear = !inside(x, z, h, blocks);
    }
    if (!clear) continue;
    // Walk back out to the lip, which may be set back from the wall in view.
    let lip = depth;
    while (
      lip > -1 &&
      surface(
        hx - face.x * (lip - 0.1),
        hz - face.z * (lip - 0.1),
        Infinity,
        blocks,
      ) >
        land.y - 0.5
    )
      lip -= 0.1;
    return {
      edge: { x: hx - face.x * lip, y: land.y + 0.15, z: hz - face.z * lip },
      land,
      phase: "throw",
      at: 0,
      flight: 0.16 + span / 95,
      from: { x: p.x, y, z: p.z },
      v: { x: 0, y: 0, z: 0 },
      length: span,
      rate: 0,
      pull: 0,
      grounded: true,
      touch: 0,
      best: Infinity,
      stall: 0,
      kicks: 0,
    };
  }
}
// The rope holds the climber by the chest.
export const chest = 1.1;
const girth = 0.38,
  tall = 1.75,
  mantle = 0.85;
// Push the climber out of anything solid and remember the wall touched.
function resolve(r: Line, q: Vec, blocks: Block[], pulling: boolean) {
  const { v } = r;
  for (const b of blocks) {
    const dx = q.x - b.x,
      dz = q.z - b.z,
      px = b.w / 2 + girth - Math.abs(dx),
      pz = b.d / 2 + girth - Math.abs(dz),
      up = top(b) - q.y,
      // Upper storeys over an open ground floor. Never get hauled beneath them.
      storey = b.w > 7 && b.d > 7 && Math.min(px, pz) < 1.5,
      base = storey ? 0 : (b.base ?? 0);
    if (px <= 0 || pz <= 0 || up <= 0 || q.y + tall <= base) continue;
    // Step onto low ledges and land on roofs.
    if (up < 0.9 || (v.y < 0 && up < Math.min(px, pz))) {
      q.y = top(b);
      v.y = Math.max(0, v.y);
      r.grounded = true;
      continue;
    }
    const under = q.y + tall - base;
    if (base > 0 && under < 0.7 && Math.min(px, pz) > 1.5) {
      q.y -= under;
      v.y = Math.min(0, v.y);
      continue;
    }
    const n =
      px < pz
        ? { x: Math.sign(dx) || 1, z: 0 }
        : { x: 0, z: Math.sign(dz) || 1 };
    q.x += n.x * px * Math.abs(n.x);
    q.z += n.z * pz * Math.abs(n.z);
    const into = -(v.x * n.x + v.z * n.z);
    if (into > 0) {
      // The legs take the blow. Part of it becomes the first steps up.
      v.x += n.x * into;
      v.z += n.z * into;
      if (pulling) v.y += into * 0.3;
    }
    r.wall = n;
    r.touch = 0.3;
  }
}
// One step on the rope: throw, swing under gravity, then climb over the lip.
// push steers in world axes. winch is 1 to hurry, 0 to coast and -1 to hang.
export function swing(
  r: Line,
  p: Point,
  y: number,
  dt: number,
  push: Point,
  winch: number,
  blocks: Block[],
): { y: number; state: "moving" | "standing" | "slipped" } {
  r.at += dt;
  if (r.phase === "vault") {
    const u = Math.min(1, r.at / mantle),
      ease = (t: number) => {
        t = Math.min(1, Math.max(0, t));
        return t * t * (3 - 2 * t);
      };
    // Pull up first, then bring the hips and feet over.
    const rise = ease(u / 0.72),
      over = ease((u - 0.38) / 0.62);
    p.x = r.from.x + (r.land.x - r.from.x) * over;
    p.z = r.from.z + (r.land.z - r.from.z) * over;
    return {
      y:
        r.from.y +
        (r.land.y - r.from.y) * rise +
        0.22 * Math.sin(Math.PI * over),
      state: u === 1 ? "standing" : "moving",
    };
  }
  if (r.phase === "throw" && r.at >= r.flight) {
    r.phase = "swing";
    r.at = 0;
    // Jump as the rope snaps tight.
    if (r.grounded) r.v.y = Math.max(r.v.y, 5.5);
    r.length = Math.hypot(p.x - r.edge.x, y + chest - r.edge.y, p.z - r.edge.z);
  }
  const q = { x: p.x, y, z: p.z },
    { v, edge } = r,
    held = r.phase === "swing",
    near = blocks.filter(
      (b) =>
        Math.abs(b.x - p.x) < b.w / 2 + 3 && Math.abs(b.z - p.z) < b.d / 2 + 3,
    );
  const n = Math.max(1, Math.ceil(dt * 240)),
    h = dt / n;
  let pull = 0;
  for (let i = 0; i < n; i++) {
    const dx = q.x - edge.x,
      dy = q.y + chest - edge.y,
      dz = q.z - edge.z,
      span = Math.hypot(dx, dy, dz) || 1;
    // Coast through the open part of a swing. Haul hard from the street, on a
    // wall and once the swing has died down.
    const pace = Math.hypot(v.x, v.z),
      // Too much rope to swing clear of the street. The winch carries part of
      // the weight until it is short enough, so nobody is dragged along.
      long = held && winch > -0.3 && edge.y - r.length < 2.6,
      brisk = r.grounded || !!r.wall || long || pace < 2.5;
    const goal = !held || winch < -0.3 ? 0 : winch > 0.3 ? 23 : brisk ? 17 : 10;
    r.rate += limit(goal - r.rate, (goal > r.rate ? 15 : 30) * h);
    v.y -= 9.81 * (long ? 0.3 : 1) * h;
    // Leaning and kicking pumps the swing a little. Air drag calms it.
    const lean = held ? 4.2 : 2;
    v.x += push.x * lean * h;
    v.z += push.z * lean * h;
    const calm = Math.exp(
      -(0.09 + 0.004 * Math.hypot(v.x, v.y, v.z) + (span < 9 ? 0.8 : 0)) * h,
    );
    v.x *= calm;
    v.y *= calm;
    v.z *= calm;
    if (r.grounded && !r.rate) {
      const stop = Math.exp(-8 * h);
      v.x *= stop;
      v.z *= stop;
    }
    r.grounded = false;
    // Feet stay on the wall between strides.
    if ((r.touch -= h) <= 0) r.wall = undefined;
    q.x += v.x * h;
    q.y += v.y * h;
    q.z += v.z * h;
    if (held) {
      r.length = Math.max(1.2, r.length - r.rate * h);
      const ex = q.x - edge.x,
        ey = q.y + chest - edge.y,
        ez = q.z - edge.z,
        d = Math.hypot(ex, ey, ez) || 1;
      if (d > r.length) {
        // Taut: the rope only ever pulls towards the hook.
        const away = (v.x * ex + v.y * ey + v.z * ez) / d + r.rate,
          fix = (r.length - d) / d;
        if (away > 0) {
          v.x -= (ex / d) * away;
          v.y -= (ey / d) * away;
          v.z -= (ez / d) * away;
          pull = Math.max(pull, away / h / 9.81);
        }
        q.x += ex * fix;
        q.y += ey * fix;
        q.z += ez * fix;
      } else r.length = Math.max(d, r.length - 14 * h);
    }
    const fast = Math.hypot(v.x, v.y, v.z);
    if (fast > 32) {
      v.x *= 32 / fast;
      v.y *= 32 / fast;
      v.z *= 32 / fast;
    }
    resolve(r, q, near, r.rate > 1);
    const floor = trackFloor(q.x, q.z, q.y + 0.6);
    if (q.y < floor) {
      q.y = floor;
      v.y = Math.max(0, v.y);
      r.grounded = true;
    }
    q.x = limit(q.x, cityBounds.x - 1);
    q.z = limit(q.z, cityBounds.z - 1);
    // Rope cannot be wound past a climber who is held up by a ledge.
    if (held)
      r.length = Math.max(
        r.length,
        Math.hypot(q.x - edge.x, q.y + chest - edge.y, q.z - edge.z) - 0.25,
      );
  }
  r.pull += (Math.min(4, pull) - r.pull) * (1 - Math.exp(-10 * dt));
  p.x = q.x;
  p.z = q.z;
  if (!held) return { y: q.y, state: "moving" };
  const left = Math.hypot(q.x - edge.x, q.y + chest - edge.y, q.z - edge.z);
  // Close under the lip, or thrown past it by a fast swing.
  if (left < 2 ? q.y > r.land.y - 2.9 : left < 7 && q.y > r.land.y - 0.4) {
    r.phase = "vault";
    r.at = r.rate = r.pull = 0;
    r.from = { ...q };
  } else if (left < r.best - 0.2) {
    r.best = left;
    r.stall = 0;
  } else if (r.rate > 1 && (r.stall += dt) > 1.6) {
    // Dropped on another roof on the way: a fine place to stand.
    if (r.grounded && q.y > 6) return { y: q.y, state: "standing" };
    // Caught under a ledge: kick off the wall, then give up the hook.
    if (++r.kicks > 4) return { y: q.y, state: "slipped" };
    const w = r.wall ?? {
      x: Math.sign(q.x - r.land.x),
      z: Math.sign(q.z - r.land.z),
    };
    v.x += w.x * 5;
    v.z += w.z * 5;
    v.y += 2;
    r.stall = 0;
  } else if (r.rate <= 1) r.stall = 0;
  return { y: q.y, state: "moving" };
}
