// Planes, boats and the heavy helicopter of Crosstown Heat: what they weigh,
// how they fly and how they swim. Nose to negative z, like every vehicle.
import type { Spot } from "./crosstown";
import type { Car, Input, Kind } from "./heat";
import { bed, sea } from "./hoods";
import { strip } from "./isle";
import { at } from "./rock";

export type Craft = "cargo" | "prop" | "jet" | "speeder" | "ski" | "patrol";
export type Make = {
  name: string;
  kind: Kind;
  w: number;
  d: number;
  h: number;
  hp: number;
  // Metres a second, and per second.
  top: number;
  push: number;
  // Radians a second.
  turn: number;
  // Planes: slowest speed that carries them, and how steep they climb.
  stall?: number;
  climb?: number;
};
export const crafts: Record<Craft, Make> = {
  cargo: {
    name: "Mule transport",
    kind: "heli",
    w: 3.4,
    d: 13,
    h: 4,
    hp: 700,
    top: 24,
    push: 8,
    turn: 1.3,
  },
  prop: {
    name: "Gull Island hopper",
    kind: "plane",
    w: 2,
    d: 7.4,
    h: 2.3,
    hp: 240,
    top: 50,
    push: 9,
    turn: 0.95,
    stall: 18,
    climb: 0.4,
  },
  jet: {
    name: "Lance jet",
    kind: "plane",
    w: 2.6,
    d: 13.4,
    h: 2.8,
    hp: 340,
    top: 92,
    push: 19,
    turn: 0.85,
    stall: 32,
    climb: 0.62,
  },
  speeder: {
    name: "Riptide speedboat",
    kind: "boat",
    w: 2.3,
    d: 7,
    h: 1.5,
    hp: 260,
    top: 29,
    push: 9,
    turn: 1.15,
  },
  ski: {
    name: "Wasp jet ski",
    kind: "boat",
    w: 1.1,
    d: 2.9,
    h: 1.1,
    hp: 140,
    top: 25,
    push: 12,
    turn: 1.75,
  },
  patrol: {
    name: "Patrol boat",
    kind: "boat",
    w: 2.8,
    d: 8.4,
    h: 2,
    hp: 320,
    top: 27,
    push: 8,
    turn: 1.1,
  },
};
// Where they wait.
export const moorings: (Spot & { craft: Craft; yaw: number; y?: number })[] = [
  { craft: "speeder", x: -784, z: 172.6, yaw: Math.PI / 2 },
  { craft: "ski", x: -780, z: 128, yaw: Math.PI / 2 },
  { craft: "ski", x: -788, z: 128, yaw: Math.PI / 2 },
  { craft: "speeder", x: -702.4, z: -152, yaw: 0 },
  { craft: "speeder", x: -1212, z: -115, yaw: -Math.PI / 2 },
  { craft: "ski", x: -1211, z: -124.6, yaw: -Math.PI / 2 },
  // At the prison: the boat of the wardens, and one that nobody misses.
  { craft: "speeder", ...at(108, 14.6), yaw: -Math.PI / 2 },
  { craft: "ski", ...at(-8, -98), yaw: Math.PI / 2 },
  { craft: "prop", x: strip.x + 24, z: -112, yaw: Math.PI / 2 },
  { craft: "prop", x: -1392, z: -175, yaw: Math.PI / 2 },
  { craft: "cargo", x: -1418, z: -30, yaw: Math.PI / 2 },
];
const clamp = (n: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, n)),
  turned = (from: number, to: number) =>
    Math.atan2(Math.sin(to - from), Math.cos(to - from));
export type Around = {
  ground: (x: number, z: number, y: number) => number;
  blocked: (
    x: number,
    z: number,
    y: number,
    r: number,
    high: number,
  ) => boolean;
  // A knock of this many points of damage.
  hit: (n: number) => void;
  top: number;
};
export const deepEnough = (x: number, z: number) => bed(x, z) < sea - 0.45;

// Speed keeps a plane up. Left alone in the air it flies level and cruises,
// and close to the ground it flares by itself.
export function fly(
  c: Car,
  dt: number,
  input: Pick<Input, "forward" | "right" | "up" | "down" | "yaw">,
  a: Around,
) {
  const m = crafts[c.craft ?? "prop"],
    stall = m.stall!,
    v = c.v,
    floor = Math.max(sea - 0.2, a.ground(c.x, c.z, c.y)),
    up = c.y > floor + 0.15,
    off = turned(c.yaw, input.yaw);
  let rate: number, goal: number;
  if (up) {
    const want =
      input.forward > 0.1
        ? m.top
        : input.forward < -0.1
          ? stall * 1.2
          : Math.max(stall * 1.2, m.top * 0.72);
    v.speed += clamp(want - v.speed, -m.push * 0.7 * dt, m.push * dt);
    v.speed -= Math.sin(v.pitch) * 5 * dt;
    rate = m.turn * clamp(off * 1.7 - input.right * 0.9, -1, 1);
    goal = input.up ? m.climb! : input.down ? -m.climb! : 0;
    if (c.y > a.top - 6) goal = Math.min(goal, -0.05);
    // Never faster down than the height allows, and over the sea it levels
    // out just above the waves.
    const h = c.y - floor,
      sink = floor > sea ? 1.8 + h * 0.5 : (h - 2.5) * 0.7;
    goal = Math.max(
      goal,
      -Math.asin(clamp(sink / Math.max(10, v.speed), -0.3, 0.9)),
    );
  } else {
    const want = input.forward * (input.forward > 0 ? m.top : 6),
      ease = input.forward ? 1 : 0.35;
    v.speed += clamp(want - v.speed, -13 * ease * dt, m.push * ease * dt);
    // On its wheels it steers slowly, and only while it rolls.
    rate =
      clamp(off * 1.4 - input.right, -1, 1) *
      Math.min(1, Math.abs(v.speed) / 7) *
      (v.speed > stall ? 0.35 : 0.8);
    goal = input.up && v.speed > stall ? m.climb! * 0.7 : 0;
  }
  c.yaw += rate * dt;
  v.steer += (rate - v.steer) * Math.min(1, dt * 5);
  v.pitch += (goal - v.pitch) * Math.min(1, dt * 2.6);
  v.lean +=
    ((up ? (v.steer / m.turn) * 0.85 : 0) - v.lean) * Math.min(1, dt * 3.4);
  v.spin += dt * (12 + v.speed);
  const flat = Math.cos(v.pitch) * v.speed;
  c.vx = -Math.sin(c.yaw) * flat;
  c.vz = -Math.cos(c.yaw) * flat;
  c.vy = Math.sin(v.pitch) * v.speed;
  if (up && v.speed < stall) c.vy -= (stall - v.speed) * 0.8;
  for (const [dx, dz] of [
    [c.vx * dt, 0],
    [0, c.vz * dt],
  ]) {
    if (!dx && !dz) continue;
    if (!a.blocked(c.x + dx, c.z + dz, c.y, m.w / 2 + 0.6, m.h)) {
      c.x += dx;
      c.z += dz;
      continue;
    }
    const n = Math.abs(dx + dz) / dt;
    if (n > 5) a.hit(n > 24 ? 9999 : n * 7);
    v.speed *= -0.15;
    break;
  }
  c.y = Math.min(a.top, c.y + c.vy * dt);
  const base = Math.max(sea - 0.2, a.ground(c.x, c.z, c.y));
  if (c.y > base) return;
  if (base === sea - 0.2 && bed(c.x, c.z) < sea) a.hit(9999);
  else if (c.vy < -8) a.hit(-c.vy * 14);
  c.y = base;
  if (c.vy < 0) {
    c.vy = 0;
    if (v.pitch < 0) v.pitch = 0;
  }
}

// Boats slide through a turn before they follow their bow.
export function sail(
  c: Car,
  dt: number,
  input: { forward: number; right: number },
  t: number,
  a: Pick<Around, "blocked" | "hit">,
) {
  const m = crafts[c.craft ?? "speeder"],
    v = c.v,
    want = input.forward * (input.forward > 0 ? m.top : 6);
  v.speed += clamp(
    want - v.speed,
    -(input.forward ? 9 : 3.5) * dt,
    m.push * dt,
  );
  const grip = Math.min(1, Math.abs(v.speed) / 7) * Math.sign(v.speed || 1),
    rate = -input.right * m.turn * grip;
  v.steer += (rate - v.steer) * Math.min(1, dt * 4);
  c.yaw += v.steer * dt;
  const x = -Math.sin(c.yaw) * v.speed,
    z = -Math.cos(c.yaw) * v.speed,
    k = Math.min(1, dt * 2.1);
  c.vx += (x - c.vx) * k;
  c.vz += (z - c.vz) * k;
  // The bow lifts with speed, and it leans into the turn.
  const fast = clamp(v.speed / m.top, 0, 1);
  v.pitch +=
    (0.13 * fast + 0.03 * Math.sin(t * 2.1 + c.id) * (1 + fast) - v.pitch) *
    Math.min(1, dt * 3);
  v.lean += (v.steer * 0.26 * fast - v.lean) * Math.min(1, dt * 4);
  v.spin += dt * v.speed;
  const r = m.w / 2;
  for (const [dx, dz] of [
    [c.vx * dt, 0],
    [0, c.vz * dt],
  ]) {
    if (!dx && !dz) continue;
    const s = -Math.sin(c.yaw) * (m.d / 2 - r) * Math.sign(v.speed || 1),
      l = -Math.cos(c.yaw) * (m.d / 2 - r) * Math.sign(v.speed || 1),
      // Whoever runs aground may always go back to deeper water.
      free = (x: number, z: number) =>
        (deepEnough(x, z) || bed(x, z) < bed(c.x, c.z)) &&
        !a.blocked(x, z, sea, r, 1.6);
    if (
      free(c.x + dx, c.z + dz) &&
      (free(c.x + dx + s, c.z + dz + l) || !free(c.x + s, c.z + l))
    ) {
      c.x += dx;
      c.z += dz;
      continue;
    }
    const n = Math.abs(dx + dz) / dt;
    if (n > 8) a.hit((n - 6) * 3);
    if (dx) c.vx *= -0.3;
    else c.vz *= -0.3;
    v.speed *= 0.45;
  }
  c.y = sea + 0.12 * Math.sin(t * 1.7 + c.id * 2) + 0.18 * fast;
}
