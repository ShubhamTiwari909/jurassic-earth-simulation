import { drive, models, motion, obstructed } from "./driving";
import type { Block } from "./types";

// Computer drivers for the street circuits. They steer the same car physics as
// the player along a racing line and never move by any other means.
type Point = { x: number; z: number };
type Drive = Point & { yaw: number; v: ReturnType<typeof motion> };
export const drivers = [
  { name: "Mara", paint: 0x2fbf71 },
  { name: "Kenji", paint: 0xf2c230 },
  { name: "Odessa", paint: 0x8a5cf0 },
];
// Share of the car's grip, engine and nerve that each level uses.
export const levels = [
  { name: "Easy", grip: 0.57, power: 0.78, brake: 0.46 },
  { name: "Medium", grip: 0.68, power: 0.88, brake: 0.55 },
  { name: "Hard", grip: 0.86, power: 1, brake: 0.7 },
];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (n: number, m: number) => Math.max(-m, Math.min(m, n));

// Outside, apex, outside: one point every two metres around the lap.
const step = 2,
  wide = 3.2;
export type Spot = Point & { yaw: number; bend: number; straight: boolean };
export function racingLine(nodes: Point[], start: Point) {
  const n = nodes.length,
    raw: (Point & { straight: boolean })[] = [];
  const dir = (a: Point, b: Point) => {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    return { x: (b.x - a.x) / d, z: (b.z - a.z) / d };
  };
  const legs = nodes.map((a, i) => dir(a, nodes[(i + 1) % n]));
  // Positive turns right. The outside of a right turn is on the left.
  const turns = nodes.map((_, i) => {
    const a = legs[(i + n - 1) % n],
      b = legs[i];
    return Math.sign(a.x * b.z - a.z * b.x);
  });
  const radius = 27;
  // Arc through corner i between two lines offset to the outside.
  const arcs = nodes.map((q, i) => {
    const a = legs[(i + n - 1) % n],
      b = legs[i],
      s = turns[i],
      // Right-hand normal of a leg is (-z, x). Outside is away from the turn.
      ox = q.x + (a.z * s + b.z * s) * wide,
      oz = q.z - (a.x * s + b.x * s) * wide;
    return {
      in: { x: ox - a.x * radius, z: oz - a.z * radius },
      out: { x: ox + b.x * radius, z: oz + b.z * radius },
      centre: {
        x: ox - a.x * radius + b.x * radius,
        z: oz - a.z * radius + b.z * radius,
      },
    };
  });
  const add = (x: number, z: number, straight: boolean) =>
    raw.push({ x, z, straight });
  const path = (a: Point, b: Point) => {
    const d = Math.hypot(b.x - a.x, b.z - a.z),
      m = Math.max(1, Math.round(d / step));
    for (let k = 0; k < m; k++) {
      const u = k / m,
        e = u * u * (3 - 2 * u);
      // Ease across the road between corners instead of cutting straight over.
      const alongX = Math.abs(b.x - a.x) > Math.abs(b.z - a.z);
      add(
        a.x + (b.x - a.x) * (alongX ? u : e),
        a.z + (b.z - a.z) * (alongX ? e : u),
        true,
      );
    }
  };
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    path(arcs[i].out, arcs[next].in);
    const { in: p, out: q, centre: c } = arcs[next],
      from = Math.atan2(p.z - c.z, p.x - c.x),
      sweep = wrap(Math.atan2(q.z - c.z, q.x - c.x) - from),
      m = Math.round((Math.abs(sweep) * radius) / step);
    for (let k = 0; k < m; k++) {
      const a = from + (sweep * k) / m;
      add(c.x + Math.cos(a) * radius, c.z + Math.sin(a) * radius, false);
    }
  }
  // Begin the lap at the start line.
  let first = 0;
  raw.forEach((q, i) => {
    if (
      Math.hypot(q.x - start.x, q.z - start.z) <
      Math.hypot(raw[first].x - start.x, raw[first].z - start.z)
    )
      first = i;
  });
  const m = raw.length,
    at = (i: number) => raw[(i + first + m) % m];
  return raw.map((_, i): Spot => {
    const a = at(i - 2),
      b = at(i + 2),
      p = at(i),
      into = Math.atan2(a.x - p.x, a.z - p.z),
      out = Math.atan2(p.x - b.x, p.z - b.z);
    return {
      ...p,
      yaw: Math.atan2(a.x - b.x, a.z - b.z),
      bend: Math.abs(wrap(out - into)) / Math.hypot(b.x - p.x, b.z - p.z),
    };
  });
}

// Speed limit at every point: corner grip, then room to brake for what follows.
export function pace(line: Spot[], grip: number, brake: number) {
  const top = line.map((q) =>
    Math.min(70, Math.sqrt((grip * 9.81) / (q.bend + 1e-4))),
  );
  for (let k = line.length * 2 - 1; k >= 0; k--) {
    const i = k % line.length,
      j = (i + 1) % line.length;
    top[i] = Math.min(top[i], Math.sqrt(top[j] ** 2 + 2 * brake * 9.81 * step));
  }
  return top;
}

export type Rival = Drive & {
  id: number;
  name: string;
  paint: number;
  // Nearest point of the racing line.
  spot: number;
  lap: number;
  gate: number;
  side: number;
  stuck: number;
  total: number;
  done: boolean;
};
// Separate two cars that overlap and share the blow. Returns the closing speed.
export function bump(
  a: Drive,
  b: Drive,
  model: number,
  blocks: Block[] = [],
): number {
  const { w, d } = models[model],
    dx = b.x - a.x,
    dz = b.z - a.z;
  if (dx * dx + dz * dz > (w + d) ** 2) return 0;
  // Separating axes of the two boxes.
  let depth = Infinity,
    nx = 0,
    nz = 0;
  for (const c of [a, b])
    for (const turn of [0, Math.PI / 2]) {
      const ax = Math.cos(c.yaw + turn),
        az = -Math.sin(c.yaw + turn),
        half = (q: Drive) =>
          (Math.abs(ax * Math.cos(q.yaw) - az * Math.sin(q.yaw)) * w +
            Math.abs(ax * Math.sin(q.yaw) + az * Math.cos(q.yaw)) * d) /
          2,
        gap = dx * ax + dz * az,
        over = half(a) + half(b) - Math.abs(gap);
      if (over <= 0) return 0;
      if (over < depth) {
        depth = over;
        nx = ax * Math.sign(gap || 1);
        nz = az * Math.sign(gap || 1);
      }
    }
  // Move each car half way out, or one of them all the way beside a wall.
  const shift = (c: Drive, k: number) => {
    const to = { x: c.x + nx * depth * k, z: c.z + nz * depth * k, yaw: c.yaw };
    if (obstructed(to, model, blocks)) return false;
    c.x = to.x;
    c.z = to.z;
    return true;
  };
  const left = shift(a, -0.51),
    right = shift(b, 0.51);
  if (!left && right) shift(b, 0.5);
  if (left && !right) shift(a, -0.5);
  const along = (c: Drive) => -Math.sin(c.yaw) * nx - Math.cos(c.yaw) * nz,
    ua = along(a),
    ub = along(b),
    closing = a.v.speed * ua - b.v.speed * ub;
  if (closing <= 0) return 0;
  // Equal masses, mostly inelastic. Side contact turns the noses apart.
  const push = closing * 0.58;
  a.v.speed -= push * ua;
  b.v.speed += push * ub;
  const twist = (c: Drive, s: number) => {
    const across = Math.cos(c.yaw) * nx - Math.sin(c.yaw) * nz,
      next = {
        ...c,
        yaw: c.yaw + clamp(across * s * closing * 0.012, 0.05),
      };
    if (!obstructed(next, model, blocks)) c.yaw = next.yaw;
  };
  twist(a, 1);
  twist(b, -1);
  return closing;
}

export function field(
  track: {
    nodes: Point[];
    start: Point;
    gates: (Point & { yaw: number })[];
    yaw: number;
  },
  model: number,
  level: number,
  laps: number,
) {
  const skill = levels[level],
    line = racingLine(track.nodes, track.start),
    n = line.length;
  // Grid slots ahead of the player, who starts last.
  const slots = [
    [16, 2.6],
    [9, -2.6],
    [24, -2.6],
  ];
  const s = Math.sin(track.yaw),
    c = Math.cos(track.yaw);
  const cars = drivers.map(
    (who, id): Rival & { top: number[]; form: number } => {
      const [ahead, side] = slots[id],
        // Drivers of one level still differ a little.
        form = 1 - id * 0.035;
      return {
        ...who,
        id,
        x: track.start.x - s * ahead + c * side,
        z: track.start.z - c * ahead - s * side,
        yaw: track.yaw,
        v: motion(),
        spot: 0,
        lap: 0,
        gate: 0,
        side: 0,
        stuck: 0,
        total: 0,
        done: false,
        form,
        top: pace(line, skill.grip * form ** 2, skill.brake * form),
      };
    },
  );
  // Follow the nearest point forwards so crossing streets cannot confuse it.
  function locate(p: Point, from: number, span = 14) {
    let best = from,
      near = Infinity;
    for (let k = -4; k <= span; k++) {
      const i = (from + k + n) % n,
        d = (line[i].x - p.x) ** 2 + (line[i].z - p.z) ** 2;
      if (d < near) {
        near = d;
        best = i;
      }
    }
    return best;
  }
  for (const a of cars) a.spot = locate(a, 0, 20);
  const near = (p: Point, blocks: Block[]) =>
    blocks.filter(
      (b) =>
        Math.abs(b.x - p.x) < b.w / 2 + 9 && Math.abs(b.z - p.z) < b.d / 2 + 9,
    );
  return {
    line,
    cars,
    // gap is how far the player leads each car, in metres.
    step(
      dt: number,
      player: Drive,
      blocks: Block[],
      rain: number,
      gap: (r: Rival) => number,
    ) {
      let hit = 0;
      const all: Drive[] = [player, ...cars];
      for (const a of cars) {
        a.spot = locate(a, a.spot);
        const v = a.v.speed,
          heading = { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) },
          right = { x: Math.cos(a.yaw), z: -Math.sin(a.yaw) };
        // Pull out around a slower car, or lift when there is no way past.
        let want = 0,
          hold = Infinity;
        for (const b of all) {
          if (b === a) continue;
          const ahead = (b.x - a.x) * heading.x + (b.z - a.z) * heading.z,
            beside = (b.x - a.x) * right.x + (b.z - a.z) * right.z;
          if (Math.abs(ahead) < 6 && Math.abs(beside) < 3.4) {
            want += beside > 0 ? -1.3 : 1.3;
            continue;
          }
          if (ahead < 0 || ahead > 10 + v * 0.8 || Math.abs(beside) > 2.5)
            continue;
          want = beside > 0 ? -3 : 3;
          if (ahead < 5.5 + v * 0.25 && Math.abs(beside) < 1.9)
            hold = Math.min(hold, Math.max(2, b.v.speed - 0.5));
        }
        const spot = line[a.spot];
        a.side += clamp(clamp(want, 3.4) - a.side, 2.6 * dt);
        // Aim further ahead at speed. Keep every aim point on the road.
        const look = Math.round((5.5 + Math.abs(v) * 0.42) / step),
          q = line[(a.spot + look) % n],
          side = q.straight ? a.side : clamp(a.side, 1.3),
          goal = keep(
            {
              x: q.x + Math.cos(q.yaw) * side,
              z: q.z - Math.sin(q.yaw) * side,
            },
            q,
            track.nodes,
          );
        const turn = wrap(a.yaw - Math.atan2(a.x - goal.x, a.z - goal.z)),
          far = Math.hypot(goal.x - a.x, goal.z - a.z) || 1;
        // Ease off when well clear of the player and push on when behind.
        const lead = clamp(gap(a) / 160, 1),
          mood = 1 + (lead > 0 ? 0.05 : 0.09) * lead;
        const wet = 1 - rain * 0.2;
        let limit = Math.min(a.top[a.spot] * mood * Math.sqrt(wet), hold);
        if (a.done) limit = Math.min(limit, 13);
        if (Math.abs(turn) > 0.6) limit = Math.min(limit, 8);
        // Reverse out when nosed into something.
        const back = a.stuck > 1.2 && a.stuck < 2.6;
        const throttle = back
            ? -0.6
            : v > limit + 0.6
              ? -1
              : v > limit
                ? 0
                : skill.power * a.form * Math.min(1, mood),
          wheel = Math.atan((2 * models[model].base * Math.sin(turn)) / far),
          full = 0.59 / (1 + 0.0028 * v * v);
        drive(
          a,
          model,
          a.v,
          throttle,
          clamp((back ? -wheel : wheel) / full, 1),
          false,
          rain,
          dt,
          near(a, blocks),
          false,
          false,
          false,
          true,
        );
        a.stuck = Math.abs(a.v.speed) < 1.2 || back ? a.stuck + dt : 0;
        // A marshal lifts the car back on to the line, never on to another car.
        if (
          a.stuck > 5 &&
          all.every(
            (b) => b === a || Math.hypot(b.x - spot.x, b.z - spot.z) > 7,
          )
        ) {
          Object.assign(a, { x: spot.x, z: spot.z, yaw: spot.yaw, stuck: 0 });
          Object.assign(a.v, motion());
        }
        if (!a.done) a.total += dt;
      }
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) {
          const m = bump(all[i], all[j], model, blocks);
          if (!i) hit = Math.max(hit, m);
        }
      return hit;
    },
    finish(a: Rival) {
      if (a.lap >= laps) a.done = true;
    },
  };
}
// Clamp a point to the drivable width of the nearest leg.
function keep(p: Point, q: Spot, nodes: Point[]) {
  if (!q.straight) return p;
  let best = p,
    near = Infinity;
  nodes.forEach((a, i) => {
    const b = nodes[(i + 1) % nodes.length],
      alongX = a.z === b.z;
    const lo = alongX ? Math.min(a.x, b.x) : Math.min(a.z, b.z),
      hi = alongX ? Math.max(a.x, b.x) : Math.max(a.z, b.z),
      u = alongX ? p.x : p.z,
      off = alongX ? p.z - a.z : p.x - a.x;
    if (u < lo || u > hi || Math.abs(off) > near) return;
    near = Math.abs(off);
    best = alongX
      ? { x: p.x, z: a.z + clamp(off, 5) }
      : { x: a.x + clamp(off, 5), z: p.z };
  });
  return best;
}
