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
  return { heading: yaw, bank: 0, speed, rise, y, from: y };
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
  p.yaw -= limit(turn, 1) * dt * 1.35;
  const delta = p.yaw - g.heading,
    error = Math.atan2(Math.sin(delta), Math.cos(delta));
  p.yaw = g.heading + limit(error, 1);
  g.bank += (limit(error * 1.6, 0.8) - g.bank) * smooth(4);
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
  if (g.y > floor + 0.02) return "flying";
  g.y = floor;
  return "landed";
}

export type Line = {
  edge: { x: number; y: number; z: number };
  land: { x: number; y: number; z: number };
  speed: number;
  at: number;
  from: { x: number; y: number; z: number };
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
    const edge = {
      x: hx + face.x * 2.6,
      y: land.y + 0.8,
      z: hz + face.z * 2.6,
    };
    const span = Math.hypot(edge.x - p.x, edge.y - eye, edge.z - p.z);
    if (span > reach) return;
    let clear = true;
    for (let s = 1.5; s < span && clear; s += 1) {
      const u = s / span,
        x = p.x + (edge.x - p.x) * u,
        z = p.z + (edge.z - p.z) * u,
        h = y + 0.5 + (edge.y - y - 0.5) * u;
      clear = !inside(x, z, h, blocks);
    }
    if (clear)
      return { edge, land, speed: 6, at: 0, from: { x: p.x, y, z: p.z } };
  }
}
// Reel along the line, then swing over the parapet. True once standing.
export function reel(r: Line, p: Point, dt: number) {
  const rise = Math.hypot(
      r.edge.x - r.from.x,
      r.edge.y - r.from.y,
      r.edge.z - r.from.z,
    ),
    hop = Math.hypot(
      r.land.x - r.edge.x,
      r.land.y - r.edge.y,
      r.land.z - r.edge.z,
    );
  r.speed = Math.min(30, r.speed + 34 * dt);
  r.at += dt * (r.at < rise ? r.speed : 7);
  const u = Math.min(1, r.at / rise),
    v = Math.min(1, Math.max(0, r.at - rise) / hop);
  const mix = (k: "x" | "y" | "z") =>
    r.from[k] + (r.edge[k] - r.from[k]) * u + (r.land[k] - r.edge[k]) * v;
  p.x = mix("x");
  p.z = mix("z");
  return { y: mix("y") + 0.9 * Math.sin(Math.PI * v), done: v === 1 };
}
