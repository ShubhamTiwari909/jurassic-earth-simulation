import * as T from "three";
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
const upper = bones.map((_, i) => i).filter((i) => i > 0 && !legs(i));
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
    twist(p, upper, 0.42 * hit - 0.2 * back, 0.14 * Math.sin(t * 6.283));
    twist(p, arm("L"), 0.62 * hit - 0.95 * back, -0.12 * hit);
    twist(p, arm("R"), 0.5 * hit - 0.8 * back, 0.16 * hit);
    twist(p, [bone.Neck, bone.Head], -0.5 * hit + 0.12 * back);
    return p;
  });
}
function poses(clip: Clip) {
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
// Pose a body from the eleven points of a fall. Points are in body space.
export function limp(
  frame: Frame,
  p: T.Vector3[],
  out: Float32Array,
  offset: number,
) {
  y.subVectors(p[1], p[0]);
  x.subVectors(p[4], p[3]).add(p[8]).sub(p[7]);
  const trunk = loose[0];
  basis(trunk);
  for (const i of [
    bone.Abdomen,
    bone.Torso,
    bone.Chest,
    bone.ShoulderL,
    bone.ShoulderR,
  ])
    loose[i].copy(trunk);
  y.subVectors(p[2], p[1]);
  x.set(1, 0, 0).applyQuaternion(trunk);
  basis(loose[bone.Neck]);
  loose[bone.Head].copy(loose[bone.Neck]);
  for (const [s, elbow, hand, knee, boot, sign] of [
    ["L", 4, 6, 8, 10, 1],
    ["R", 3, 5, 7, 9, -1],
  ] as const) {
    const arm = bone[`UpperArm${s}`],
      leg = bone[`UpperLeg${s}`];
    right.set(sign, 0, 0);
    d.set(sign * 0.15, 0, 0)
      .applyQuaternion(trunk)
      .add(p[1])
      .sub(p[elbow])
      .negate();
    aim(loose[arm], right, trunk);
    d.subVectors(p[hand], p[elbow]);
    aim(loose[arm + 1], right, trunk);
    loose[arm + 2].copy(loose[arm + 1]);
    d.set(sign * 0.11, 0, 0)
      .applyQuaternion(trunk)
      .add(p[0])
      .sub(p[knee])
      .negate();
    aim(loose[leg], down, trunk);
    d.subVectors(p[boot], p[knee]);
    aim(loose[leg + 1], down, trunk);
    loose[leg + 2].copy(loose[leg + 1]);
  }
  solve(frame, loose, d.copy(p[0]));
  // Limbs are thicker than the points that carry them.
  const low = 0.08 - Math.min(...at.map((a) => a.y));
  if (low > 0) for (const a of at) a.y += low;
  write(frame, loose, out, offset);
}
