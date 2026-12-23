import type { Block } from "./types";
import { cityBounds } from "./metro";
import { surface } from "./aerial";

// Freestyle Park and the Sky Club, on the open squares beside the conservatory.
export const bikePark = { x: 50, z: 36 },
  skyClub = { x: -50, z: 36 },
  target = { x: -44, z: 38 };
export type Spot = { x: number; z: number };
const { PI, sin, cos, abs, hypot, max, min, sign } = Math;
const limit = (n: number, m: number) => max(-m, min(m, n));
const wrap = (a: number) => Math.atan2(sin(a), cos(a));

// A slope climbs along dir from its foot to its lip. Decks are flat.
export type Ramp = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  dir?: 1 | -1;
  // Curved kickers throw a rider higher than straight banks.
  curve?: true;
};
const { x: px, z: pz } = bikePark;
export const ramps: Ramp[] = [
  // Banks with a starting deck at both ends.
  ...[-1, 1].flatMap((s): Ramp[] => [
    { x: px + s * 23.5, z: pz, w: 3, d: 22, h: 1.9 },
    { x: px + s * 19.8, z: pz, w: 4.4, d: 22, h: 1.9, dir: s as 1 | -1 },
    // The gap jump, the same in both directions.
    {
      x: px + s * 4.3,
      z: pz - 6,
      w: 3.2,
      d: 4.4,
      h: 1.35,
      dir: -s as 1 | -1,
      curve: true,
    },
    // The table top.
    { x: px + s * 5.6, z: pz + 6, w: 3.2, d: 6, h: 1.2, dir: -s as 1 | -1 },
  ]),
  { x: px, z: pz + 6, w: 8, d: 6, h: 1.2 },
];
// Height of the ramp surface at a point, or 0.
export function rise(x: number, z: number) {
  let h = 0;
  for (const r of ramps) {
    const u = (x - r.x) / r.w + 0.5;
    if (u < 0 || u > 1 || abs(z - r.z) > r.d / 2) continue;
    const s = !r.dir ? 1 : r.dir > 0 ? u : 1 - u;
    h = max(h, r.h * (r.curve ? s ** 1.7 : s));
  }
  return h;
}
const isRamp = (b: Block) =>
  ramps.some((r) => r.x === b.x && r.z === b.z && r.w === b.w);
let solidFor: Block[] | undefined,
  solid: Block[] = [];
// The bike rides over the ramps that stop everybody else.
function walls(blocks: Block[]) {
  if (solidFor !== blocks) {
    solidFor = blocks;
    solid = blocks.filter((b) => !isRamp(b));
  }
  return solid;
}
const top = (b: Block) => (b.base ?? 0) + (b.h ?? 5.1);
// Move a body out of the blocks around it. Returns the outward normal.
function push(q: Spot, y: number, tall: number, r: number, blocks: Block[]) {
  let hit: Spot | undefined;
  for (const b of blocks) {
    const dx = q.x - b.x,
      dz = q.z - b.z,
      ox = b.w / 2 + r - abs(dx),
      oz = b.d / 2 + r - abs(dz);
    if (ox <= 0 || oz <= 0 || top(b) <= y + 0.3 || (b.base ?? 0) >= y + tall)
      continue;
    hit = ox < oz ? { x: sign(dx) || 1, z: 0 } : { x: 0, z: sign(dz) || 1 };
    if (hit.x) q.x += hit.x * ox;
    else q.z += hit.z * oz;
  }
  return hit;
}
const inTown = (q: Spot) => {
  q.x = limit(q.x, cityBounds.x - 1);
  q.z = limit(q.z, cityBounds.z - 1);
};

export type Trick = { name: string; points: number };
export type Ride = { trick?: Trick; bail?: true; bump?: true };
// People, cars and other things in the way of a bike.
export type Thing = Spot & { r: number };
export class Bmx {
  // Direction of travel. Everything about the pose is measured from it.
  heading: number;
  speed = 0;
  y: number;
  vy = 0;
  air = 0;
  // Turns in the air since take-off, and the leftover after a landing.
  spin = 0;
  flip = 0;
  twist = 0;
  // Slope under the wheels, lean into a bend, pedals and wheels.
  slope = 0;
  lean = 0;
  crank = 0;
  roll = 0;
  effort = 0;
  private climb = 0;
  // Keys held at take-off keep pedalling. Only a new press starts a trick.
  private held = { forward: 0, turn: 0 };
  constructor(
    public x: number,
    public z: number,
    yaw: number,
    y = 0,
  ) {
    this.heading = yaw;
    this.y = y;
  }
  get flying() {
    return this.air > 0;
  }
  hop() {
    if (this.air) return false;
    this.vy = max(0, this.climb) + 3.9;
    this.leave();
    return true;
  }
  private leave() {
    this.air = 1e-6;
    this.spin = this.flip = 0;
    this.y += 0.01;
  }
  private floor(x: number, z: number, blocks: Block[]) {
    return max(rise(x, z), surface(x, z, this.y + 0.35, walls(blocks)));
  }
  step(
    dt: number,
    forward: number,
    turn: number,
    blocks: Block[],
    things: Thing[] = [],
  ): Ride {
    const smooth = (rate: number) => 1 - Math.exp(-rate * dt),
      { held } = this;
    let news: Ride = {};
    if (!this.air) Object.assign(held, { forward, turn });
    else {
      if (forward * held.forward <= 0) held.forward = 0;
      if (turn * held.turn <= 0) held.turn = 0;
      if (held.forward) forward = 0;
      if (held.turn) turn = 0;
    }
    if (!this.air) {
      const v = this.speed;
      this.effort += (max(0, forward) - this.effort) * smooth(6);
      const push =
        forward > 0
          ? forward * 5.4 * max(0, 1 - v / 10.5)
          : v > 0.3
            ? forward * 9
            : forward * 2.4 * max(0, 1 + v / 1.4);
      this.speed +=
        (push -
          9.81 * 0.8 * sin(this.slope) -
          0.05 * v -
          (forward ? 0 : 0.25 * sign(v))) *
        dt;
      if (!forward && abs(this.speed) < 0.06 && abs(this.slope) < 0.05)
        this.speed = 0;
      this.speed = max(-3, min(15, this.speed));
      const go = min(1, abs(v) / 1.5) * (v < 0 ? -1 : 1);
      this.heading -= (turn * dt * 2.7 * go) / (1 + abs(v) * 0.1);
      this.lean += (limit(turn * v * 0.055, 0.5) - this.lean) * smooth(8);
      if (forward > 0) this.crank += this.speed * dt * 1.9;
      this.twist *= 1 - smooth(9);
    } else {
      // A body turns as fast as the rider throws it, and levels out by itself.
      this.air += dt;
      this.lean *= 1 - smooth(4);
      this.effort *= 1 - smooth(4);
      if (turn) this.spin -= turn * dt * 7.6;
      else {
        const near = Math.round(this.spin / PI) * PI;
        if (abs(this.spin - near) < 0.95)
          this.spin += (near - this.spin) * smooth(8);
      }
      if (forward) this.flip -= forward * dt * 7.4;
      else {
        const near = Math.round(this.flip / (2 * PI)) * 2 * PI;
        if (abs(this.flip - near) < 1.3)
          this.flip += (near - this.flip) * smooth(7);
      }
    }
    this.roll += (this.speed * dt) / 0.26;
    const s = sin(this.heading),
      c = cos(this.heading),
      q = {
        x: this.x - s * this.speed * dt,
        z: this.z - c * this.speed * dt,
      };
    inTown(q);
    let hit = push(q, this.y, 1.5, 0.4, walls(blocks));
    // The high side of a ramp is a wall too.
    if (!hit && rise(q.x, q.z) > this.y + 0.42) {
      hit = { x: s, z: c };
      q.x = this.x;
      q.z = this.z;
    }
    for (const t of things) {
      const dx = q.x - t.x,
        dz = q.z - t.z,
        d = hypot(dx, dz) || 1;
      if (d > t.r + 0.4 || this.y > 1.6) continue;
      hit = { x: dx / d, z: dz / d };
      q.x = t.x + hit.x * (t.r + 0.4);
      q.z = t.z + hit.z * (t.r + 0.4);
    }
    if (hit) {
      // Scrape along a wall, or stop at it.
      const into = (s * hit.x + c * hit.z) * sign(this.speed || 1),
        blow = into * abs(this.speed);
      if (blow > 6.5) return { bail: true };
      if (blow > 0.2) {
        this.speed *= into > 0.7 ? -0.2 : 1 - into * 0.6;
        if (blow > 1.5) news = { bump: true };
        if (into <= 0.7)
          this.heading += limit(
            wrap(Math.atan2(-hit.x, -hit.z) + PI - this.heading),
            0.05,
          );
      }
    }
    const moved = hypot(q.x - this.x, q.z - this.z),
      ground = this.floor(q.x, q.z, blocks);
    this.x = q.x;
    this.z = q.z;
    if (!this.air) {
      const free = this.y + this.climb * dt - 5 * dt * dt,
        slow = abs(this.speed) < 4 && this.y - ground < 0.12;
      if (free > ground + 0.004 && !slow) {
        this.vy = this.climb;
        this.leave();
        this.y = free;
        return news;
      }
      this.climb = moved > 1e-5 ? (ground - this.y) / dt : 0;
      const goal =
          moved > 1e-5 ? Math.atan2(ground - this.y, moved) : this.slope,
        way = this.speed < 0 ? -goal : goal;
      this.slope += (way - this.slope) * smooth(22);
      if (!moved) this.slope = this.tilt(blocks);
      this.y = ground;
      return news;
    }
    this.vy -= 9.81 * 0.86 * dt;
    this.y += this.vy * dt;
    if (this.y > ground) {
      const nose = Math.atan2(this.vy, max(4, abs(this.speed)));
      this.slope += (nose * 0.6 - this.slope) * smooth(5);
      return news;
    }
    this.y = ground;
    return this.land(blocks) ?? news;
  }
  // Pitch of the ground along the bike.
  private tilt(blocks: Block[]) {
    const s = sin(this.heading) * 0.45,
      c = cos(this.heading) * 0.45;
    return Math.atan2(
      this.floor(this.x - s, this.z - c, blocks) -
        this.floor(this.x + s, this.z + c, blocks),
      0.9,
    );
  }
  private land(blocks: Block[]): Ride | undefined {
    const time = this.air,
      half = Math.round(this.spin / PI),
      flips = Math.round(this.flip / (2 * PI)),
      over = this.flip - flips * 2 * PI,
      off = this.spin - half * PI,
      slope = this.tilt(blocks);
    this.air = 0;
    // The part of the fall that does not run down the slope hurts.
    const blow = -this.vy + this.speed * Math.tan(slope);
    if (abs(over) > 1 || abs(off) > 1 || blow > 12) return { bail: true };
    this.twist = off + (half % 2 ? PI : 0);
    this.slope = slope;
    this.climb = 0;
    this.speed *= 1 - 0.25 * max(abs(over), abs(off));
    this.spin = this.flip = 0;
    this.vy = 0;
    const names: string[] = [];
    let points = 0;
    if (flips) {
      names.push(
        (abs(flips) > 1 ? "Double " : "") +
          (flips > 0 ? "backflip" : "front flip"),
      );
      points += 100 * abs(flips) ** 1.5;
    }
    if (half) {
      names.push(String(abs(half) * 180));
      points += 30 * abs(half) ** 1.4;
    }
    if (flips && half) points *= 1.5;
    if (!points && time < 0.85) return;
    if (!names.length) names.push("Big air");
    points += time * 20;
    const name = names.join(" ");
    return {
      trick: {
        name: name[0].toUpperCase() + name.slice(1),
        points: Math.round(points / 5) * 5,
      },
    };
  }
}

export const ceiling = 320;
export class Jetpack {
  vx = 0;
  vz = 0;
  vy = 3.5;
  // Thrust between 0 and 1.6, and how the body hangs in the straps.
  power = 1;
  lean = 0;
  side = 0;
  // Height above whatever is below.
  clear = 0;
  constructor(public y: number) {}
  step(
    dt: number,
    p: Spot & { yaw: number },
    forward: number,
    right: number,
    lift: number,
    blocks: Block[],
  ): "flying" | "landed" {
    const smooth = (rate: number) => 1 - Math.exp(-rate * dt),
      s = sin(p.yaw),
      c = cos(p.yaw),
      n = max(1, hypot(forward, right)),
      f = forward / n,
      r = right / n,
      fast = 21;
    this.vx += ((r * c - f * s) * fast - this.vx) * smooth(1.5);
    this.vz += ((-r * s - f * c) * fast - this.vz) * smooth(1.5);
    const near = max(0, min(1, (ceiling - this.y) / 12)),
      goal = lift > 0 ? 11 * lift * near : lift < 0 ? 10 * lift : -2.4;
    this.vy += (goal - this.vy) * smooth(2.6);
    this.power += (max(0.25, 1 + 0.6 * lift) - this.power) * smooth(8);
    this.lean += (f * 0.5 - this.lean) * smooth(4);
    this.side += (r * 0.32 - this.side) * smooth(4);
    const q = { x: p.x + this.vx * dt, z: p.z + this.vz * dt };
    inTown(q);
    const hit = push(q, this.y, 1.8, 0.45, blocks);
    if (hit?.x) this.vx = 0;
    if (hit?.z) this.vz = 0;
    p.x = q.x;
    p.z = q.z;
    const next = this.y + this.vy * dt;
    // Do not fly up through a floor or a bridge.
    const roof = blocks.some(
      (b) =>
        (b.base ?? 0) >= this.y + 1.7 &&
        (b.base ?? 0) < next + 1.8 &&
        abs(p.x - b.x) < b.w / 2 + 0.3 &&
        abs(p.z - b.z) < b.d / 2 + 0.3,
    );
    if (roof) this.vy = min(0, this.vy);
    else this.y = next;
    const floor = surface(p.x, p.z, this.y + 0.6, blocks);
    this.clear = this.y - floor;
    if (this.clear > 0) return "flying";
    this.y = floor;
    this.clear = 0;
    if (this.vy > 0) return "flying";
    return "landed";
  }
}

export const exit = { x: target.x - 70, z: target.z + 390, y: 800 };
// Rings to fall through, on a gentle curve towards the target.
export const hoops = [0, 1, 2, 3, 4].map((i) => ({
  x: exit.x + 5 + 11 * i + 5 * sin(i * 1.4),
  z: exit.z - 69 - 35 * i,
  y: 675 - 105 * i,
  r: 14,
}));
export class Skydive {
  heading: number;
  y = exit.y;
  vy = 0;
  speed = 6;
  bank = 0;
  dive = 0;
  age = 0;
  // Seconds since the parachute was pulled.
  canopy: number | undefined;
  clear = 700;
  next = 0;
  passed = 0;
  constructor(yaw: number) {
    this.heading = yaw;
  }
  open() {
    if (this.canopy !== undefined) return false;
    this.canopy = 0;
    return true;
  }
  step(
    dt: number,
    p: Spot,
    forward: number,
    turn: number,
    blocks: Block[],
  ): "falling" | "ring" | "opened" | "landed" | "crashed" {
    const smooth = (rate: number) => 1 - Math.exp(-rate * dt),
      from = this.y;
    this.age += dt;
    this.dive += (limit(forward, 1) - this.dive) * smooth(3);
    let state: "falling" | "ring" | "opened" = "falling";
    const { canopy, dive } = this;
    if (canopy === undefined) {
      const fall = 40 + (dive > 0 ? 18 : 9) * dive;
      this.bank += (limit(turn, 1) * 0.6 - this.bank) * smooth(4);
      this.heading -= this.bank * dt * 1.7;
      this.vy += (dt * 9.81 * (1 - (this.vy / fall) ** 2) || 0) * -1;
      // Leaving a dive takes a moment.
      if (-this.vy > fall) this.vy += (-fall - this.vy) * smooth(1.2);
      this.speed += (14 - 7 * abs(dive) - this.speed) * smooth(0.9);
    } else {
      this.canopy = canopy + dt;
      const open = min(1, this.canopy / 1.6),
        sink = 5 + (dive > 0 ? 2.6 : 2.3) * dive + 1.5 * this.bank ** 2;
      this.bank += (limit(turn, 1) * 0.55 * open - this.bank) * smooth(2.2);
      this.heading -= this.bank * dt * 1.7;
      this.vy += (-sink - this.vy) * smooth(0.4 + 2.2 * open);
      this.speed +=
        (9.5 + (dive > 0 ? 3 : 5.5) * dive - this.speed) * smooth(1.4);
    }
    const q = {
      x: p.x - sin(this.heading) * this.speed * dt,
      z: p.z - cos(this.heading) * this.speed * dt,
    };
    inTown(q);
    const hit = push(q, this.y, 1.8, 0.45, blocks);
    p.x = q.x;
    p.z = q.z;
    this.y += this.vy * dt;
    const ring = hoops[this.next];
    if (ring && this.y <= ring.y && from > ring.y) {
      this.next++;
      if (hypot(p.x - ring.x, p.z - ring.z) < ring.r) {
        this.passed++;
        state = "ring";
      }
    }
    const floor = surface(
      p.x,
      p.z,
      this.y + 0.6 - min(0, this.vy * dt),
      blocks,
    );
    this.clear = this.y - floor;
    if (canopy === undefined && this.clear < 125) {
      this.open();
      state = "opened";
    }
    if (hit && canopy !== undefined && this.clear > 2) return "crashed";
    if (this.clear > 0) return state;
    this.y = floor;
    return "landed";
  }
}
// Pay for the distance from the middle of the target.
export function landing(p: Spot, rings: number) {
  const off = hypot(p.x - target.x, p.z - target.z),
    pay = off < 2 ? 80 : off < 5 ? 50 : off < 9 ? 30 : off < 14 ? 15 : 0;
  return { off, pay: pay + rings * 6 };
}
