import { Vector3 } from "three";
import type { Blow, Style } from "./blow";
import { topAt, type Block } from "./heights";

// Thirteen points carry a falling body: both hips and shoulders, the head, and
// the elbows, hands, knees and feet, left side first. +X is left, +Z forward.
export const joints = [
  "UpperLegL",
  "UpperLegR",
  "UpperArmL",
  "UpperArmR",
  "Head",
  "LowerArmL",
  "LowerArmR",
  "HandL",
  "HandR",
  "LowerLegL",
  "LowerLegR",
  "FootL",
  "FootR",
] as const;
// Used when the detailed bodies are missing.
export const standing = [
  [0.1, 0.96, 0.05],
  [-0.1, 0.96, 0.05],
  [0.15, 1.43, 0.05],
  [-0.15, 1.43, 0.05],
  [0, 1.68, 0.06],
  [0.2, 1.2, 0.12],
  [-0.2, 1.18, 0.1],
  [0.2, 1.05, 0.34],
  [-0.2, 1.08, 0.32],
  [0.12, 0.53, 0.1],
  [-0.12, 0.53, 0.06],
  [0.12, 0.08, 0.05],
  [-0.12, 0.08, -0.02],
].map(([x, y, z]) => new Vector3(x, y, z));
const bones = [
  [0, 1],
  [2, 3],
  [0, 2],
  [1, 3],
  [0, 3],
  [1, 2],
  [2, 4],
  [3, 4],
  [2, 5],
  [3, 6],
  [5, 7],
  [6, 8],
  [0, 9],
  [1, 10],
  [9, 11],
  [10, 12],
];
// Pairs that may move apart but never closer than this, in metres.
const apart = [
  [0, 11, 0.32],
  [1, 12, 0.32],
  [2, 7, 0.2],
  [3, 8, 0.2],
  [9, 10, 0.13],
  [11, 12, 0.12],
  [2, 9, 0.44],
  [3, 10, 0.44],
  [4, 9, 0.46],
  [4, 10, 0.46],
  [2, 11, 0.62],
  [3, 12, 0.62],
  [2, 12, 0.62],
  [3, 11, 0.62],
  [4, 11, 0.8],
  [4, 12, 0.8],
  [4, 7, 0.17],
  [4, 8, 0.17],
  [4, 0, 0.55],
  [4, 1, 0.55],
];
// A body keeps some of its pose for a moment. These pairs hold it.
const braces = [
  [0, 11],
  [1, 12],
  [2, 9],
  [3, 10],
  [2, 7],
  [3, 8],
  [4, 0],
  [4, 1],
];
const radius = [
  0.12, 0.12, 0.1, 0.1, 0.11, 0.055, 0.055, 0.045, 0.045, 0.065, 0.065, 0.06,
  0.06,
];
export type Solid = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  yaw?: number;
  // Underside, for floors and planks, and the direction of a ramp.
  lo?: number;
  ramp?: Block["ramp"];
};
export type Start = {
  points: Vector3[];
  // Lengths come from this relaxed pose of the same body.
  rest: Vector3[];
  scale: number;
  yaw: number;
  // Metres a second the walker was moving at.
  speed: number;
  kind: number;
  id: number;
  coat: number;
  boss?: number;
  member?: boolean;
  spore?: boolean;
  solids?: Solid[];
  // Ground height, where it is not level.
  bed?: (x: number, z: number) => number;
};
const d = new Vector3(),
  side = new Vector3(),
  up = new Vector3(),
  ahead = new Vector3();
export const lifetime = 20;
export class Fall {
  points = joints.map(() => new Vector3());
  last = joints.map(() => new Vector3());
  age = Infinity;
  scale = 1;
  coat = 0;
  kind = 0;
  id = 0;
  boss?: number;
  member = false;
  spore = false;
  style: Style = "crumple";
  // Asleep bodies cost nothing until they fade.
  asleep = true;
  fresh = false;
  private lengths = bones.map(() => 0);
  private kept = braces.map(() => 0);
  private solids: Solid[] = [];
  private hold = 0;
  private stiff = 0;
  private support = 0;
  private still = 0;
  private landed = false;
  // Height of whatever the body last touched.
  private ground = 0;
  private bed?: Start["bed"];

  start(from: Start, blow: Blow, style: Style, random = Math.random) {
    const { scale, yaw } = from,
      s = Math.sin(yaw),
      c = Math.cos(yaw),
      some = (a: number, b: number) => a + (b - a) * random();
    Object.assign(this, {
      age: 0,
      scale,
      style,
      kind: from.kind,
      id: from.id,
      coat: from.coat,
      boss: from.boss,
      member: !!from.member,
      spore: !!from.spore,
      solids: from.solids ?? [],
      bed: from.bed,
      asleep: false,
      fresh: true,
      still: 0,
      landed: false,
      ground: 0,
      hold: 0,
      stiff: 0,
      support: 0,
    });
    this.points.forEach((p, i) => p.copy(from.points[i]));
    this.lengths = bones.map(
      ([i, j]) => from.rest[i].distanceTo(from.rest[j]) * scale,
    );
    this.kept = braces.map(([i, j]) =>
      this.points[i].distanceTo(this.points[j]),
    );
    const { dx, dz } = blow,
      sign = Math.sign(blow.side) || (random() < 0.5 ? -1 : 1),
      middle = this.points[0].clone().add(this.points[1]).multiplyScalar(0.5),
      top = this.points[4].y || 1;
    // Velocity along the blow, forwards and up, with more at the top of the
    // body, plus a turn around the upright axis and a roll along the blow.
    const set = (
      along: number,
      forward: number,
      rise: number,
      legs: number,
      turn = 0,
      roll = 0,
      // Falling to one side.
      lean = 0,
    ) =>
      this.points.forEach((p, i) => {
        const high = Math.min(1, Math.max(0, p.y / top)),
          share = legs + (1 - legs) * high,
          rx = p.x - middle.x,
          rz = p.z - middle.z,
          ry = p.y - middle.y;
        d.set(
          (dx * along + dz * lean * high) * share +
            s * forward * share +
            rz * turn +
            dx * ry * roll,
          rise * share - (rx * dx + rz * dz) * roll,
          (dz * along - dx * lean * high) * share +
            c * forward * share -
            rx * turn +
            dz * ry * roll,
        );
        this.last[i].copy(p).addScaledVector(d, -1 / 60);
      });
    const walk = from.speed * 0.7;
    if (style === "crumple")
      set(
        some(0.2, 0.7),
        walk * 0.5,
        0,
        0,
        some(-1, 1),
        0,
        sign * some(0.5, 1.1),
      );
    else if (style === "knees") {
      set(some(-0.1, 0.25), walk * 0.4, 0, 0, some(-0.6, 0.6));
      this.support = some(0.65, 1);
    } else if (style === "back") {
      set(some(2.1, 3), 0, 0.2, 0, some(-1.2, 1.2));
      this.hold = some(0.35, 0.7);
      this.stiff = 0.35;
    } else if (style === "forward") {
      set(-0.4, walk + some(1.3, 2), 0, 0, some(-1, 1));
      this.hold = some(0.2, 0.45);
      this.stiff = 0.25;
    } else if (style === "spin") {
      set(some(0.9, 1.6), 0, 0.3, 0.2, sign * some(5, 8));
      this.hold = 0.3;
      this.stiff = 0.15;
    } else if (style === "thrown") {
      const push = Math.min(8, blow.power);
      set(some(2.2, 2.8) + push * 0.42, 0, some(1.3, 2), 0.55, some(-2, 2));
      this.hold = 0.2;
      this.stiff = 0.12;
    } else if (style === "flung" || style === "tumble") {
      const push =
        blow.cause === "car"
          ? Math.min(14, blow.power) * 0.62
          : 2.5 + 4.5 * blow.power;
      set(
        push,
        0,
        style === "flung" ? 2.2 + push * 0.42 : 1.5 + push * 0.3,
        1,
        some(-3, 3),
        style === "tumble" ? some(3, 6) : some(1.4, 3),
      );
    } else if (style === "roll")
      set(some(0.6, 1.2), 0, 0.9, 1, some(-1, 1), some(2, 3.4));
    else set(some(0.1, 0.5), 0, 0, 1, some(-0.6, 0.6));
  }
  private contact(p: Vector3, prev: Vector3, r: number) {
    let touched = false;
    const bed = this.bed?.(p.x, p.z) ?? 0;
    if (p.y < bed + r) {
      p.y = bed + r;
      this.ground = bed;
      touched = true;
    }
    for (const b of this.solids) {
      const c = Math.cos(b.yaw ?? 0),
        s = Math.sin(b.yaw ?? 0),
        x = p.x - b.x,
        z = p.z - b.z,
        lx = x * c - z * s,
        lz = x * s + z * c,
        ox = b.w / 2 + r - Math.abs(lx),
        oz = b.d / 2 + r - Math.abs(lz),
        high = b.ramp ? topAt(b, p.x, p.z) : b.h,
        low = b.ramp ? high - 0.3 : (b.lo ?? 0),
        oy = high + r - p.y,
        // Room left before the underside of a raised block.
        deep = low > 0 ? p.y - low + r : Infinity;
      if (ox <= 0 || oz <= 0 || oy <= 0 || deep <= 0) continue;
      if (deep < oy && deep < ox && deep < oz) {
        p.y -= deep;
        continue;
      }
      if (oy <= ox && oy <= oz) {
        p.y += oy;
        this.ground = high;
        touched = true;
      } else {
        const px = ox < oz ? ox * (Math.sign(lx) || 1) : 0,
          pz = ox < oz ? 0 : oz * (Math.sign(lz) || 1);
        p.x += px * c + pz * s;
        p.z += pz * c - px * s;
      }
    }
    if (touched) {
      prev.x += (p.x - prev.x) * 0.36;
      prev.z += (p.z - prev.z) * 0.36;
      if (prev.y > p.y) prev.y = p.y + (prev.y - p.y) * 0.15;
    }
  }
  private pull(i: number, j: number, length: number, strength: number) {
    const a = this.points[i],
      b = this.points[j];
    d.subVectors(b, a);
    d.multiplyScalar(
      0.5 * strength * (1 - length / Math.max(0.0001, d.length())),
    );
    a.add(d);
    b.sub(d);
  }
  private hinges() {
    const p = this.points;
    side.subVectors(p[0], p[1]);
    up.addVectors(p[2], p[3]).sub(p[0]).sub(p[1]);
    ahead.crossVectors(side, up).normalize();
    // Knees never bend backwards.
    for (const hip of [0, 1]) {
      const knee = p[9 + hip],
        foot = p[11 + hip];
      d.addVectors(p[hip], foot).multiplyScalar(-0.5).add(knee);
      const wrong = -d.dot(ahead);
      if (wrong <= 0) continue;
      knee.addScaledVector(ahead, wrong * 0.5);
      p[hip].addScaledVector(ahead, -wrong * 0.25);
      foot.addScaledVector(ahead, -wrong * 0.25);
    }
  }
  step() {
    this.age += 1 / 60;
    if (this.asleep) return;
    const held = this.age < this.support;
    // Once down, a body has no strength left to rise again.
    this.landed ||=
      Math.min(this.points[0].y, this.points[1].y) <
      this.ground + 0.24 * this.scale;
    let fastest = 0;
    this.points.forEach((p, i) => {
      const prev = this.last[i];
      d.subVectors(p, prev).multiplyScalar(0.993);
      if (this.landed) {
        d.multiplyScalar(0.975);
        if (d.y > 0) d.y *= 0.3;
      }
      if (held && i < 5) {
        d.x *= 0.94;
        d.z *= 0.94;
      }
      prev.copy(p);
      p.add(d);
      // Sinking to the knees: the trunk stays up while the legs give way.
      p.y -= (9.81 / 3600) * (held && i < 5 ? 0.3 : 1);
    });
    const brace =
      this.age < this.hold ? this.stiff * (1 - this.age / this.hold) : 0;
    for (let k = 0; k < 6; k++) {
      bones.forEach(([i, j], n) => this.pull(i, j, this.lengths[n], 1));
      if (brace)
        braces.forEach(([i, j], n) => this.pull(i, j, this.kept[n], brace));
      for (const [i, j, least] of apart)
        if (this.points[i].distanceTo(this.points[j]) < least * this.scale)
          this.pull(i, j, least * this.scale, 0.3);
      this.hinges();
      this.points.forEach((p, i) =>
        this.contact(p, this.last[i], radius[i] * this.scale),
      );
    }
    this.points.forEach((p, i) => {
      fastest = Math.max(fastest, p.distanceToSquared(this.last[i]));
    });
    this.fresh = true;
    this.still = fastest < 0.0022 ** 2 ? this.still + 1 : 0;
    if (this.still > 18 || this.age > 7) this.asleep = true;
  }
}
// Pairs of points joined by the simple stand-in limbs.
const limbs = [
  [2, 5, 0.09],
  [3, 6, 0.09],
  [5, 7, 0.08],
  [6, 8, 0.08],
  [0, 9, 0.12],
  [1, 10, 0.12],
  [9, 11, 0.1],
  [10, 12, 0.1],
];
const upright = new Vector3(0, 1, 0);
export const capacity = 40;
export function falls() {
  const pool = Array.from({ length: capacity }, () => new Fall());
  let carry = 0;
  return {
    pool,
    // Take a free body, or the oldest one.
    next(limit: number) {
      const used = pool
        .filter((a) => a.age < lifetime)
        .sort((a, b) => b.age - a.age);
      // Bodies over the limit start to fade, oldest first.
      for (const a of used.slice(0, Math.max(0, used.length + 1 - limit)))
        a.age = lifetime;
      return (
        pool.find((a) => a.age >= lifetime + 1.5) ??
        pool.reduce((a, b) => (b.age > a.age ? b : a))
      );
    },
    clear() {
      for (const a of pool) a.age = Infinity;
    },
    tick(dt: number) {
      carry += dt;
      while (carry >= 1 / 60) {
        carry -= 1 / 60;
        for (const a of pool) if (a.age < lifetime + 1.5) a.step();
      }
    },
    draw(part: import("three").Object3D, emit: (color: number) => void) {
      for (const a of pool) {
        if (a.age >= lifetime + 1.5) continue;
        const p = a.points,
          sink = Math.max(0, a.age - lifetime) * 0.4;
        const limb = (from: Vector3, to: Vector3, r: number, color: number) => {
          d.subVectors(to, from);
          part.position.lerpVectors(from, to, 0.5);
          part.position.y -= sink;
          part.scale.set(r * a.scale, d.length() * 0.6, r * a.scale);
          part.quaternion.setFromUnitVectors(upright, d.normalize());
          emit(color);
        };
        side.addVectors(p[0], p[1]).multiplyScalar(0.5);
        up.addVectors(p[2], p[3]).multiplyScalar(0.5);
        const hips = side.clone(),
          neck = up.clone();
        limb(hips, neck, 0.24, a.coat);
        limb(neck, p[4], 0.13, 0x848b68);
        limbs.forEach(([i, j, r], n) =>
          limb(p[i], p[j], r, n < 4 ? a.coat : 0x28303a),
        );
      }
    },
  };
}
