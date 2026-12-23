import * as T from "three";
import { joints } from "./falls";
import motion from "./undead-motion.json";

// Skeleton shared by every infected body, parents first. The recordings store
// one world rotation per bone, measured from the T pose of the models.
export const bones = [
  "Hips",
  "Abdomen",
  "Torso",
  "Chest",
  "Neck",
  "Head",
  "ShoulderL",
  "UpperArmL",
  "LowerArmL",
  "HandL",
  "UpperLegL",
  "LowerLegL",
  "FootL",
  "ShoulderR",
  "UpperArmR",
  "LowerArmR",
  "HandR",
  "UpperLegR",
  "LowerLegR",
  "FootR",
] as const;
export type Bone = (typeof bones)[number];
export const bone = Object.fromEntries(bones.map((b, i) => [b, i])) as Record<
  Bone,
  number
>;
const parent = [
  -1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 0, 10, 11, 3, 13, 14, 15, 0, 17, 18,
];
export const frames = motion.frames;
export const width = bones.length * 3;
export const clips = [
  "shamble",
  "trudge",
  "reach",
  "stagger",
  "drag",
  "lope",
  "run",
  "idle",
  "attack",
  "crawl",
  "climb",
] as const;
export type Clip = (typeof clips)[number];
type Pose = { root: T.Vector3; turns: T.Quaternion[] };

function unpack(text: string) {
  const raw = atob(text),
    bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Int16Array(bytes.buffer);
}
const order = motion.bones.map((b) => bone[b as Bone]);
function recorded(name: keyof typeof motion.clips): Pose[] {
  const roots = unpack(motion.clips[name].roots),
    turns = unpack(motion.clips[name].turns);
  return Array.from({ length: frames }, (_, f) => {
    const pose: Pose = {
      root: new T.Vector3().fromArray(roots, f * 3).divideScalar(1000),
      turns: [],
    };
    order.forEach((b, i) => {
      const at = (f * order.length + i) * 4;
      pose.turns[b] = new T.Quaternion(
        turns[at] / 32767,
        turns[at + 1] / 32767,
        turns[at + 2] / 32767,
        turns[at + 3] / 32767,
      ).normalize();
    });
    return pose;
  });
}
const trunk = bones.map((_, i) => i).filter((i) => i > 0 && !legs(i));
function legs(i: number) {
  return /Leg|Foot/.test(bones[i]);
}
const q = new T.Quaternion(),
  e = new T.Euler();
// Turn some bones together in world space. Everything below follows.
function twist(p: Pose, which: number[], x: number, y = 0, z = 0) {
  q.setFromEuler(e.set(x, y, z));
  for (const i of which) p.turns[i].premultiply(q);
}
const arm = (s: "L" | "R") => [
  bone[("UpperArm" + s) as Bone],
  bone[("LowerArm" + s) as Bone],
  bone[("Hand" + s) as Bone],
];

// Between a walk and a sprint. Cycles are lined up by their leg swing first.
function lope(): Pose[] {
  const walk = recorded("trudge"),
    run = recorded("run"),
    thigh = [bone.UpperLegL, bone.UpperLegR];
  let shift = 0,
    best = Infinity;
  for (let s = 0; s < frames; s++) {
    let sum = 0;
    for (let f = 0; f < frames; f++)
      for (const i of thigh)
        sum += walk[f].turns[i].angleTo(run[(f + s) % frames].turns[i]);
    if (sum < best) [best, shift] = [sum, s];
  }
  return walk.map((a, f) => {
    const b = run[(f + shift) % frames];
    return {
      root: a.root.lerp(b.root, 0.5),
      turns: a.turns.map((t, i) => t.slerp(b.turns[i], 0.5)),
    };
  });
}
// Both hands rake down while the body lunges in to bite.
function attack(): Pose[] {
  const base = recorded("reach"),
    planted = base[10];
  return Array.from({ length: frames }, (_, f) => {
    const t = f / frames,
      back =
        Math.sin(Math.PI * Math.min(1, t / 0.32)) ** 2 * (t < 0.32 ? 1 : 0),
      hit = Math.sin(Math.PI * T.MathUtils.clamp((t - 0.22) / 0.6, 0, 1)) ** 2,
      p: Pose = {
        root: planted.root.clone(),
        turns: planted.turns.map((a) => a.clone()),
      };
    p.root.z += 0.1 * hit - 0.05 * back;
    twist(p, trunk, 0.42 * hit - 0.2 * back, 0.14 * Math.sin(t * 6.283));
    twist(p, arm("L"), 0.62 * hit - 0.95 * back, -0.12 * hit);
    twist(p, arm("R"), 0.5 * hit - 0.8 * back, 0.16 * hit);
    twist(p, [bone.Neck, bone.Head], -0.5 * hit + 0.12 * back);
    return p;
  });
}
function poses(clip: Exclude<Clip, "crawl" | "climb">) {
  if (clip === "lope") return lope();
  if (clip === "attack") return attack();
  return recorded(clip);
}
const distance = (name: keyof typeof motion.clips) => motion.clips[name].travel;
// Leg lengths the recordings cover in one cycle. Standing clips cover none.
const travel: Record<Clip, number> = {
  shamble: distance("shamble"),
  trudge: distance("trudge"),
  reach: distance("reach"),
  stagger: distance("stagger"),
  drag: distance("drag"),
  lope: (distance("trudge") + distance("run")) / 2,
  run: distance("run"),
  idle: 0,
  attack: 0,
  crawl: 0,
  climb: 0,
};
export const seconds = { idle: 2.2, attack: 0.95 };

// Rest positions of the joints and the soles, in metres.
export type Frame = {
  joints: T.Vector3[];
  soles: { bone: number; at: T.Vector3 }[];
};
export const legLength = (f: Frame) =>
  f.joints[bone.UpperLegL].y - f.joints[bone.FootL].y;
const at = bones.map(() => new T.Vector3()),
  v = new T.Vector3();
function solve(frame: Frame, turns: T.Quaternion[], root: T.Vector3) {
  at[0].copy(root);
  for (let i = 1; i < bones.length; i++)
    at[i]
      .subVectors(frame.joints[i], frame.joints[parent[i]])
      .applyQuaternion(turns[parent[i]])
      .add(at[parent[i]]);
}
const m = new T.Matrix4();
// Three rows of a matrix that moves a vertex from the T pose to this pose.
function write(
  frame: Frame,
  turns: T.Quaternion[],
  out: Float32Array,
  offset: number,
) {
  for (let i = 0; i < bones.length; i++) {
    m.makeRotationFromQuaternion(turns[i]);
    v.copy(frame.joints[i]).applyQuaternion(turns[i]);
    const a = m.elements,
      t = [at[i].x - v.x, at[i].y - v.y, at[i].z - v.z];
    for (let r = 0; r < 3; r++) {
      out[offset++] = a[r];
      out[offset++] = a[r + 4];
      out[offset++] = a[r + 8];
      out[offset++] = t[r];
    }
  }
}
export const rowSize = width * 4;
const library = new Map<Clip, Pose[]>();
const contacts = (frame: Frame, turns: T.Quaternion[]) =>
  frame.soles.map((s) =>
    new T.Vector3()
      .subVectors(s.at, frame.joints[s.bone])
      .applyQuaternion(turns[s.bone])
      .add(at[s.bone]),
  );
// Bend a knee until its sole clears the ground. Hip and foot angle stay put.
function clearGround(frame: Frame, turns: T.Quaternion[]) {
  const soles = contacts(frame, turns);
  for (const leg of [bone.UpperLegL, bone.UpperLegR]) {
    const foot = leg + 2,
      deep = -Math.min(
        ...soles.filter((_, i) => frame.soles[i].bone === foot).map((p) => p.y),
      );
    if (deep < 0.0005) continue;
    const hip = at[leg],
      thigh = at[leg + 1].clone().sub(hip),
      shin = at[foot].clone().sub(at[leg + 1]),
      line = at[foot].clone().sub(hip);
    line.y += deep;
    const a = thigh.length(),
      b = shin.length(),
      c = Math.min(line.length(), (a + b) * 0.9999),
      along = (a * a + c * c - b * b) / (2 * c);
    line.normalize();
    // Knees only fold forwards.
    const out = thigh.clone().addScaledVector(line, -thigh.dot(line));
    if (out.length() < 0.02) out.z += 0.05;
    out.addScaledVector(line, -out.dot(line)).normalize();
    const knee = line
      .clone()
      .multiplyScalar(along)
      .addScaledVector(out, Math.sqrt(Math.max(0, a * a - along * along)));
    const ankle = line.multiplyScalar(c).sub(knee);
    q.setFromUnitVectors(thigh.normalize(), knee.clone().normalize());
    turns[leg].premultiply(q);
    q.setFromUnitVectors(shin.normalize(), ankle.normalize());
    turns[leg + 1].premultiply(q);
  }
}
// Bake every clip for one body. Row = clip * frames + frame. Returns the metres
// each clip covers in one cycle.
export function bake(frame: Frame, out: Float32Array, offset: number) {
  const leg = legLength(frame),
    hips = frame.joints[0].y,
    root = new T.Vector3();
  return clips.map((clip, c) => {
    if (clip === "crawl" || clip === "climb") {
      for (let n = 0; n < frames; n++) {
        const p = (clip === "crawl" ? crawl : climb)(frame, n);
        solve(frame, p.turns, p.root);
        write(frame, p.turns, out, offset + (c * frames + n) * rowSize);
      }
      return clip === "crawl" ? crawlStride : climbStride;
    }
    if (!library.has(clip)) library.set(clip, poses(clip));
    const list = library.get(clip)!,
      feet = list.map((p) => {
        solve(frame, p.turns, root.set(0, hips, 0));
        return contacts(frame, p.turns);
      }),
      lift = feet.map((l) => -Math.min(...l.map((p) => p.y))),
      shift = list.map((p) => p.root.clone().multiplyScalar(leg));
    let stride = travel[clip] * leg,
      height = lift;
    if (stride && clip !== "run") {
      // The recorded legs had other proportions. Let the foot that carries the
      // weight push the body along. That foot is low and moves backwards under
      // the hips, while the other one swings past it.
      const path = [new T.Vector3()],
        carried: number[] = [],
        ground: Record<number, number[]> = {};
      for (const foot of [bone.FootL, bone.FootR])
        ground[foot] = feet.map((l) =>
          Math.min(
            ...l.filter((_, i) => frame.soles[i].bone === foot).map((p) => p.y),
          ),
        );
      for (let n = 0; n < frames; n++) {
        const a = feet[n],
          b = feet[(n + 1) % frames],
          push = new T.Vector3();
        let total = 0,
          rise = 0;
        a.forEach((p, i) => {
          const high = p.y + lift[n] + b[i].y + lift[(n + 1) % frames],
            back = (p.z - b[i].z) / (stride / frames),
            w = Math.exp(-high / 0.02 + Math.min(2, back) * 9);
          total += w;
          rise += w * ground[frame.soles[i].bone][n];
          push.addScaledVector(p, w).addScaledVector(b[i], -w);
        });
        carried.push(-rise / total);
        path.push(path[n].clone().addScaledVector(push, 1 / total));
      }
      height = carried.map(
        (h, n) =>
          (carried[(n + frames - 1) % frames] +
            2 * h +
            carried[(n + 1) % frames]) /
          4,
      );
      const end = path[frames],
        middle = new T.Vector3();
      stride = end.z;
      path.pop();
      path.forEach((p, n) => {
        p.addScaledVector(end, -n / frames);
        middle.addScaledVector(p, 1 / frames);
      });
      path.forEach((p, n) => {
        shift[n].x = p.x - middle.x;
        shift[n].z = p.z - middle.z;
      });
    }
    // A walker always has a foot on the ground. A sprinter leaves it.
    const air = clip === "run" ? 1 : clip === "lope" ? 0.4 : 0,
      lowest = Math.min(...shift.map((p, n) => p.y - height[n]));
    list.forEach((p, n) => {
      root.set(
        shift[n].x,
        hips + (1 - air) * height[n] + air * (shift[n].y - lowest),
        shift[n].z,
      );
      const turns = p.turns.map((t) => t.clone());
      solve(frame, turns, root);
      clearGround(frame, turns);
      solve(frame, turns, root);
      write(frame, turns, out, offset + (c * frames + n) * rowSize);
    });
    return stride;
  });
}

const x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  d = new T.Vector3(),
  right = new T.Vector3(1, 0, 0),
  down = new T.Vector3(0, -1, 0);
const loose = bones.map(() => new T.Quaternion());
function basis(out: T.Quaternion) {
  y.normalize();
  x.addScaledVector(y, -x.dot(y)).normalize();
  z.crossVectors(x, y);
  out.setFromRotationMatrix(m.makeBasis(x, y, z));
}
function aim(out: T.Quaternion, rest: T.Vector3, base: T.Quaternion) {
  q.copy(base).invert();
  d.normalize().applyQuaternion(q);
  out.setFromUnitVectors(rest, d).premultiply(base);
}
// Where the points of a fall sit on this body at rest.
const carried = joints.map((name) => bone[name as Bone]);
export const grips = (frame: Frame) => carried.map((b) => frame.joints[b]);
const lower = new T.Quaternion(),
  upper = new T.Quaternion(),
  middle = new T.Vector3(),
  collar = new T.Vector3();
// How far a pair of points and the line above them have turned since the rest.
function turned(
  out: T.Quaternion,
  left: T.Vector3,
  rightSide: T.Vector3,
  from: T.Vector3,
  to: T.Vector3,
) {
  x.subVectors(left, rightSide);
  y.subVectors(to, from);
  basis(out);
}
const still = new T.Quaternion(),
  restMiddle = new T.Vector3(),
  restCollar = new T.Vector3();
function frameTurn(
  out: T.Quaternion,
  p: T.Vector3[],
  g: T.Vector3[],
  pair: 0 | 2,
  head: boolean,
) {
  const [a, b] = head ? [collar, p[4]] : [middle, collar],
    [ra, rb] = head ? [restCollar, g[4]] : [restMiddle, restCollar];
  turned(still, g[pair], g[pair + 1], ra, rb);
  turned(out, p[pair], p[pair + 1], a, b);
  out.multiply(still.invert());
}
// Pose a body from the thirteen points of a fall. Points are in body space.
export function limp(
  frame: Frame,
  p: T.Vector3[],
  out: Float32Array,
  offset: number,
) {
  const g = grips(frame);
  middle.addVectors(p[0], p[1]).multiplyScalar(0.5);
  collar.addVectors(p[2], p[3]).multiplyScalar(0.5);
  restMiddle.addVectors(g[0], g[1]).multiplyScalar(0.5);
  restCollar.addVectors(g[2], g[3]).multiplyScalar(0.5);
  frameTurn(lower, p, g, 0, false);
  frameTurn(upper, p, g, 2, false);
  loose[bone.Hips].copy(lower);
  // The spine shares the twist between the hips and the shoulders.
  loose[bone.Abdomen].slerpQuaternions(lower, upper, 0.33);
  loose[bone.Torso].slerpQuaternions(lower, upper, 0.7);
  for (const b of [bone.Chest, bone.ShoulderL, bone.ShoulderR])
    loose[b].copy(upper);
  frameTurn(loose[bone.Neck], p, g, 2, true);
  loose[bone.Head].copy(loose[bone.Neck]);
  for (const s of [0, 1]) {
    const arm = s ? bone.UpperArmR : bone.UpperArmL,
      leg = s ? bone.UpperLegR : bone.UpperLegL;
    right.set(s ? -1 : 1, 0, 0);
    d.subVectors(p[5 + s], p[2 + s]);
    aim(loose[arm], right, upper);
    d.subVectors(p[7 + s], p[5 + s]);
    aim(loose[arm + 1], right, loose[arm]);
    loose[arm + 2].copy(loose[arm + 1]);
    d.subVectors(p[9 + s], p[s]);
    aim(loose[leg], down, lower);
    d.subVectors(p[11 + s], p[9 + s]);
    aim(loose[leg + 1], down, loose[leg]);
    loose[leg + 2].copy(loose[leg + 1]);
  }
  d.subVectors(frame.joints[0], restMiddle).applyQuaternion(lower).add(middle);
  solve(frame, loose, d);
  // Limbs are thicker than the points that carry them.
  const low = 0.05 - Math.min(...at.map((a) => a.y));
  if (low > 0) for (const a of at) a.y += low;
  write(frame, loose, out, offset);
}
// Joint positions held in one row, so a fall starts from the pose on screen.
export function held(
  frame: Frame,
  data: Float32Array,
  row: number,
  out: T.Vector3[],
) {
  carried.forEach((b, i) => {
    const o = row * rowSize + b * 12,
      g = frame.joints[b];
    const at3 = (r: number) =>
      data[o + r] * g.x +
      data[o + r + 1] * g.y +
      data[o + r + 2] * g.z +
      data[o + r + 3];
    out[i].set(at3(0), at3(4), at3(8));
  });
  return out;
}

const pitch = (angle: number, turn = 0) =>
  new T.Quaternion().setFromEuler(new T.Euler(angle, turn, 0, "YXZ"));
export const crawlStride = 0.76,
  climbStride = 1.1;
// Bend an arm or leg so that its end meets a point. `pole` is where the elbow
// or knee points.
function bend(
  frame: Frame,
  turns: T.Quaternion[],
  limb: number,
  rest: T.Vector3,
  base: T.Quaternion,
  end: T.Vector3,
  pole: T.Vector3,
) {
  const a = frame.joints[limb].distanceTo(frame.joints[limb + 1]),
    b = frame.joints[limb + 1].distanceTo(frame.joints[limb + 2]),
    line = end.clone().sub(at[limb]),
    c = Math.min(line.length(), (a + b) * 0.995),
    along = (a * a + c * c - b * b) / (2 * c);
  line.normalize();
  pole.addScaledVector(line, -pole.dot(line)).normalize();
  const joint = line
    .clone()
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
  d.copy(joint);
  aim(turns[limb], rest, base);
  d.copy(line).multiplyScalar(c).sub(joint);
  aim(turns[limb + 1], rest, turns[limb]);
}
// How far a planted hand or foot has fallen behind, from 1 to 0 and back.
function cycle(u: number) {
  const swing = Math.max(0, (u % 1) * 2 - 1);
  return {
    swing,
    lead: u % 1 < 0.5 ? 1 - (u % 1) * 2 : swing * swing * (3 - 2 * swing),
  };
}
// Up a ladder or wall. Opposite hand and foot move together.
function climb(frame: Frame, n: number) {
  const t = n / frames,
    sway = Math.sin(t * Math.PI * 2),
    turns = bones.map(() => new T.Quaternion()),
    lower = pitch(0.16, sway * 0.12),
    chest = pitch(0.12, -sway * 0.14);
  turns[bone.Hips] = lower;
  turns[bone.Abdomen] = pitch(0.16, sway * 0.04);
  turns[bone.Torso] = pitch(0.14, -sway * 0.06);
  for (const b of [bone.Chest, bone.ShoulderL, bone.ShoulderR])
    turns[b] = chest.clone();
  turns[bone.Neck] = pitch(-0.25, -sway * 0.08);
  turns[bone.Head] = pitch(-0.55);
  const root = new T.Vector3(sway * 0.03, frame.joints[0].y, -0.2);
  solve(frame, turns, root);
  for (const s of [1, -1]) {
    const hand = cycle(t + (s > 0 ? 0 : 0.5)),
      foot = cycle(t + (s > 0 ? 0.5 : 0));
    const lift = (a: { swing: number }) => Math.sin(Math.PI * a.swing);
    const palm = new T.Vector3(
        s * 0.2,
        1.32 + (hand.lead * climbStride) / 2,
        0.2 - 0.1 * lift(hand),
      ),
      sole = new T.Vector3(
        s * 0.13,
        0.12 + (foot.lead * climbStride) / 2,
        0.1 - 0.12 * lift(foot),
      );
    right.set(s, 0, 0);
    const arm = s > 0 ? bone.UpperArmL : bone.UpperArmR,
      leg = s > 0 ? bone.UpperLegL : bone.UpperLegR;
    bend(frame, turns, arm, right, chest, palm, new T.Vector3(s, -0.7, -0.5));
    turns[arm + 2].copy(turns[arm + 1]);
    bend(frame, turns, leg, down, lower, sole, new T.Vector3(s * 0.45, 0, 1));
    turns[leg + 2] = pitch(0.1);
  }
  return { root, turns };
}

// Shot legs trail behind while the arms haul the body along, hand over hand.
// Each hand stays on one spot for half the cycle.
function crawl(frame: Frame, n: number) {
  const t = n / frames,
    sway = Math.sin(t * Math.PI * 2),
    turns = bones.map(() => new T.Quaternion()),
    chest = pitch(1.3, sway * 0.2);
  turns[bone.Hips] = pitch(1.5, -sway * 0.12);
  turns[bone.Abdomen] = pitch(1.44, -sway * 0.03);
  turns[bone.Torso] = pitch(1.36, sway * 0.1);
  for (const b of [bone.Chest, bone.ShoulderL, bone.ShoulderR])
    turns[b] = chest.clone();
  turns[bone.Neck] = pitch(0.75, sway * 0.12);
  turns[bone.Head] = pitch(0.2, sway * 0.06);
  for (const s of [1, -1]) {
    const leg = s > 0 ? bone.UpperLegL : bone.UpperLegR;
    turns[leg] = pitch(1.53, -sway * 0.1 + s * 0.09);
    turns[leg + 1] = pitch(1.6 + 0.05 * s, s * 0.06 + sway * 0.05);
    turns[leg + 2] = pitch(2.75, s * 0.4);
  }
  const root = new T.Vector3(0, 0.15, 0);
  solve(frame, turns, root);
  for (const s of [1, -1]) {
    const arm = s > 0 ? bone.UpperArmL : bone.UpperArmR,
      long =
        frame.joints[arm].distanceTo(frame.joints[arm + 1]) +
        frame.joints[arm + 1].distanceTo(frame.joints[arm + 2]),
      { swing, lead } = cycle(t + (s > 0 ? 0 : 0.5)),
      // Both hands work around the resting place of the shoulders.
      hand = new T.Vector3(
        s * 0.2,
        0.05 + 0.15 * Math.sin(Math.PI * swing),
        0.41 + (long - 0.42) * 0.6 + (lead * crawlStride) / 2,
      );
    right.set(s, 0, 0);
    bend(
      frame,
      turns,
      arm,
      right,
      chest,
      hand,
      new T.Vector3(s * 0.8, 0.6, -0.3),
    );
    // Palm down, fingers forward.
    turns[arm + 2].setFromEuler(new T.Euler(0, -s * (Math.PI / 2 - 0.25), 0));
  }
  return { root, turns };
}
