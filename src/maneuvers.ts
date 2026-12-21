import type { RoadUser } from "./fleet";
import type { Block } from "./types";
import { cityBounds, isExpress } from "./metro";

export type Maneuver = {
  yaw?: number;
  distance?: number;
  turn?: {
    cross: number;
    out: number;
    angle: number;
    radius: number;
    entry: number;
    w: number;
    d: number;
  };
  plan?: {
    cross: number;
    out: number;
    review: number;
    hold: boolean;
    diversion?: number[];
  };
  detour?: number[];
  outer?: boolean;
  merge?: { from: number; to: number; start: number };
};
export function heading(b: RoadUser) {
  return b.vertical ? (b.sign > 0 ? Math.PI : 0) : (-b.sign * Math.PI) / 2;
}
const inner = 2.25,
  outer = 6.7;
function forward(b: RoadUser) {
  return b.vertical ? "z" : "x";
}
function lateral(b: RoadUser) {
  return b.vertical ? "x" : "z";
}
function offset(b: RoadUser, lane: number) {
  return b.axis + b.sign * (b.vertical ? -lane : lane);
}
export function moveAlong(b: RoadUser, travel: number) {
  const key = forward(b),
    side = lateral(b);
  b[key] += travel * b.sign;
  b.distance = (b.distance ?? 0) + travel;
  if (!b.merge) return;
  const { from, to, start } = b.merge;
  const t = Math.min(1, ((b[key] - start) * b.sign) / 18);
  b[side] = from + (to - from) * t * t * (3 - 2 * t);
  b.yaw =
    heading(b) +
    (b.vertical ? 1 : -1) *
      Math.atan(((to - from) * b.sign * 6 * t * (1 - t)) / 18);
  if (t >= 1) {
    b.outer = !b.outer;
    delete b.merge;
    delete b.yaw;
  }
}

// The dashed expressway divider separates a through lane and a passing lane.
// Reserve a gap behind as well as ahead, including any other merge in progress.
export function changeLane(
  b: RoadUser,
  ahead: number,
  vehicles: RoadUser[],
  hazards: Block[],
) {
  if (
    b.merge ||
    b.model === 4 ||
    !isExpress(b.vertical, b.axis) ||
    ahead > 85 ||
    ahead < 39
  )
    return;
  const key = forward(b),
    side = lateral(b);
  const width = b.vertical ? "w" : "d",
    length = b.vertical ? "d" : "w";
  const to = offset(b, b.outer ? inner : outer);
  let slow = false;
  function inspect(q: Block, speed: number, merging = false) {
    const delta = (q[key] - b[key]) * b.sign;
    const margin = (q[length] + b[length]) / 2;
    const span = (q[width] + b[width]) / 2 + 0.45;
    if (
      Math.abs(q[side] - b[side]) < span &&
      delta > 0 &&
      delta < margin + 38 &&
      speed < 11
    )
      slow = true;
    return (
      (merging || Math.abs(q[side] - to) < span) &&
      delta > -margin - 6 - Math.max(0, speed - b.speed) * 2 &&
      delta < margin + 24
    );
  }
  for (const q of hazards) if (inspect(q, 0)) return;
  for (const q of vehicles)
    if (
      q !== b &&
      inspect(
        q,
        q.speed,
        !!q.merge &&
          q.axis === b.axis &&
          q.vertical === b.vertical &&
          q.sign === b.sign,
      )
    )
      return;
  if (slow || (b.outer && ahead < 62))
    b.merge = { from: b[side], to, start: b[key] };
}

// Out is the signed direction on the perpendicular street. Zero goes straight.
// A diversion follows the other three sides of a block and rejoins the route.
export function planExit(
  b: RoadUser,
  cross: number,
  time: number,
  vehicles: RoadUser[],
  hazards: Block[],
) {
  if (b.plan?.cross === cross && time < b.plan.review) return b.plan.out;
  const key = forward(b),
    side = lateral(b);
  const right = b.vertical ? -b.sign : b.sign;
  const choice =
    Math.abs(cross / 100 + (3 * b.axis) / 100 + b.model * 3 + b.sign) % 7;
  const preferred =
    b.detour?.[0] ??
    (b.model === 4 || b.outer
      ? 0
      : choice === 0
        ? right
        : choice === 1
          ? -right
          : 0);
  const available = (out: number) => {
    if (
      out &&
      (!cross ||
        Math.abs(cross) >= cityBounds[key] ||
        b.outer ||
        Math.abs(b.axis + out * 100) >= cityBounds[side])
    )
      return false;
    const along = out ? side : key,
      across = out ? key : side;
    const lane = out ? cross + out * (b.vertical ? inner : -inner) : b[side];
    const width = across === "x" ? "w" : "d",
      length = along === "x" ? "w" : "d";
    const blocked = (q: Block) => {
      const delta = (q[along] - (out ? b.axis : cross)) * (out || b.sign);
      return (
        delta > 7 &&
        delta < 86 + q[length] / 2 &&
        Math.abs(q[across] - lane) <
          q[width] / 2 + b[b.vertical ? "w" : "d"] / 2 + 0.28
      );
    };
    return (
      !hazards.some(blocked) &&
      !vehicles.some(
        (q) =>
          q !== b &&
          q.speed < 0.4 &&
          blocked(q) &&
          Math.abs(q[along] - (out ? b.axis : cross)) < 60,
      )
    );
  };
  let out = preferred,
    hold = false,
    diversion: number[] | undefined;
  if (!available(preferred)) {
    const alternative = [0, right, -right].find(
      (d) => available(d) && (!d || b.axis + d * 100 !== 0),
    );
    hold = alternative === undefined;
    out = alternative ?? 0;
    if (out !== preferred) {
      delete b.detour;
      if (
        !preferred &&
        out &&
        b.axis + out * 100 &&
        cross + b.sign * 100 &&
        Math.abs(cross + b.sign * 100) < cityBounds[key]
      )
        diversion = [b.sign, -out, b.sign];
    }
  }
  b.plan = { cross, out, hold, diversion, review: time + 0.45 };
  return out;
}
export function enterTurn(b: RoadUser, cross: number, out: number) {
  const right = out === (b.vertical ? -b.sign : b.sign);
  b.turn = {
    cross,
    out,
    angle: 0,
    radius: 10 + (right ? -inner : inner),
    entry: b[lateral(b)],
    w: b[b.vertical ? "w" : "d"],
    d: b[b.vertical ? "d" : "w"],
  };
  if (b.plan?.diversion) b.detour = b.plan.diversion;
  else if (b.detour?.[0] === out) b.detour.shift();
  delete b.plan;
}
// Constant-radius arcs meet both lanes tangentially. Keep axis-aligned
// collision extents for driving and supply yaw to the oriented Cannon body.
export function corner(
  b: RoadUser,
  dt: number,
  vehicles: RoadUser[],
  hazards: Block[],
) {
  const a = b.turn!,
    key = forward(b),
    side = lateral(b);
  const width = b.vertical ? "w" : "d",
    length = b.vertical ? "d" : "w";
  const pose = (angle: number) => {
    const s = Math.sin(angle),
      c = Math.cos(angle);
    return {
      [key]: a.cross + b.sign * (a.radius * s - 10),
      [side]: a.entry + a.out * a.radius * (1 - c),
      [width]: a.w * c + a.d * s,
      [length]: a.d * c + a.w * s,
    } as Block;
  };
  const limit = Math.PI / 2;
  const end = Math.min(limit, a.angle + (b.speed * dt + 1.1) / a.radius);
  const q = pose(end);
  const overlaps = (o: Block) =>
    o !== b &&
    Math.abs(o.x - q.x) < (q.w + o.w) / 2 + 0.14 &&
    Math.abs(o.z - q.z) < (q.d + o.d) / 2 + 0.14;
  if (hazards.some(overlaps) || vehicles.some(overlaps)) {
    b.speed = 0;
    return;
  }
  b.speed = Math.min(5.4, b.speed + dt * 2.7);
  const next = Math.min(limit, a.angle + (b.speed * dt) / a.radius);
  b.distance = (b.distance ?? 0) + (next - a.angle) * a.radius;
  a.angle = next;
  Object.assign(b, pose(next));
  b.yaw = heading(b) + (b.vertical ? 1 : -1) * b.sign * a.out * next;
  if (next === limit) {
    b.vertical = !b.vertical;
    b.sign = a.out;
    b.axis = a.cross;
    b[key] = offset(b, inner);
    b[side] = Math.round(b[side]);
    delete b.turn;
    delete b.yaw;
  }
}
