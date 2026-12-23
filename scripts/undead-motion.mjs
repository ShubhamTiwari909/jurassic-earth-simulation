// Turns CMU motion capture into the looping walks in src/undead-motion.json.
// usage: node scripts/undead-motion.mjs <folder with the .bvh files>
// Files: 104_41, 104_42, 20_08, 91_24, 91_25 and 09_01 from the archive named
// in docs/CURRENT_PROGRESS.md. No raw recordings are kept in the repository.
import { readFileSync, writeFileSync } from "node:fs";
import * as T from "three";

const folder = process.argv[2],
  frames = 32;
// Recorded joint for every bone of the game's human models.
const map = {
  Hips: "Hips",
  Abdomen: "LowerBack",
  Torso: "Spine",
  Chest: "Spine1",
  Neck: "Neck1",
  Head: "Head",
};
for (const [s, side] of [
  ["L", "Left"],
  ["R", "Right"],
])
  Object.assign(map, {
    ["Shoulder" + s]: side + "Shoulder",
    ["UpperArm" + s]: side + "Arm",
    ["LowerArm" + s]: side + "ForeArm",
    ["Hand" + s]: side + "Hand",
    ["UpperLeg" + s]: side + "UpLeg",
    ["LowerLeg" + s]: side + "Leg",
    ["Foot" + s]: side + "Foot",
  });
// Clip, recording, and the shortest and longest cycle to look for in seconds.
const clips = [
  ["shamble", "104_41", 1.2, 3.2],
  ["trudge", "104_42", 1, 2.6],
  ["reach", "20_08", 0.7, 1.6],
  ["stagger", "91_24", 1, 3],
  ["drag", "91_25", 1, 3],
  ["run", "09_01", 0.62, 0.85],
  ["idle", "104_41", 0, 0],
];
function read(file) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/),
    joints = [],
    stack = [];
  let i = 0;
  for (; !/^MOTION/.test(lines[i]); i++) {
    const w = lines[i].trim().split(/\s+/),
      top = stack[stack.length - 1];
    if (w[0] === "ROOT" || w[0] === "JOINT") {
      joints.push({ name: w[1], parent: top ?? -1 });
      stack.push(joints.length - 1);
    } else if (w[0] === "End") stack.push(-9);
    else if (w[0] === "}") stack.pop();
    else if (w[0] === "OFFSET" && top !== -9)
      joints[top].offset = new T.Vector3(...w.slice(1).map(Number));
  }
  const count = Number(lines[i + 1].split(":")[1]);
  return {
    joints,
    data: lines
      .slice(i + 3, i + 3 + count)
      .map((l) => l.trim().split(/\s+/).map(Number)),
  };
}
const axes = [
  new T.Vector3(0, 0, 1),
  new T.Vector3(0, 1, 0),
  new T.Vector3(1, 0, 0),
];
const out = {};
for (const [name, file, shortest, longest] of clips) {
  const { joints, data } = read(folder + "/" + file + ".bvh"),
    at = new Map(joints.map((j, i) => [j.name, i])),
    bones = Object.keys(map);
  const leg =
    joints[at.get("LeftLeg")].offset.length() +
    joints[at.get("LeftFoot")].offset.length();
  // Legs rest slightly apart in the recordings. The models stand straight.
  const align = bones.map((b) => {
    const child = b.startsWith("UpperLeg")
      ? "Leg"
      : b.startsWith("LowerLeg")
        ? "Foot"
        : "";
    if (!child) return new T.Quaternion();
    const side = b.endsWith("L") ? "Left" : "Right";
    return new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, -1, 0),
      joints[at.get(side + child)].offset.clone().normalize(),
    );
  });
  const turn = new T.Quaternion();
  const poses = data.map((row) => {
    const world = [];
    joints.forEach((j, i) => {
      const q = (world[i] = new T.Quaternion());
      if (j.parent >= 0) q.copy(world[j.parent]);
      for (let k = 0; k < 3; k++)
        q.multiply(
          turn.setFromAxisAngle(axes[k], (row[3 + i * 3 + k] * Math.PI) / 180),
        );
    });
    return {
      root: new T.Vector3(row[0], row[1], row[2]).divideScalar(leg),
      turns: bones.map((b, i) => world[at.get(map[b])].multiply(align[i])),
    };
  });
  const apart = (a, b) =>
    poses[a].turns.reduce((s, q, i) => {
      const angle = q.angleTo(poses[b].turns[i]);
      return s + angle * angle;
    }, 0);
  // Pick the stretch whose end matches its start best while moving steadily.
  let best = { cost: Infinity, from: 20, length: 130 };
  if (longest)
    for (
      let length = Math.round(shortest * 120);
      length <= longest * 120;
      length += 2
    )
      for (let from = 16; from + length < poses.length - 10; from += 2) {
        const a = poses[from].root,
          m = poses[from + (length >> 1)].root,
          b = poses[from + length].root,
          first = Math.hypot(m.x - a.x, m.z - a.z),
          second = Math.hypot(b.x - m.x, b.z - m.z),
          total = Math.hypot(b.x - a.x, b.z - a.z);
        if (total < 0.42 || total < 0.985 * (first + second)) continue;
        const cost =
          apart(from, from + length) +
          apart(from + 8, from + length + 8) +
          0.6 * Math.abs(first - second) +
          0.03 * (length / 120);
        if (cost < best.cost) best = { cost, from, length };
      }
  const { from, length } = best,
    a = poses[from].root,
    b = poses[from + length].root;
  const heading = longest ? Math.atan2(b.x - a.x, b.z - a.z) : 0,
    q0 = poses[from].turns[0],
    facing = new T.Vector3(0, 0, 1).applyQuaternion(q0);
  const face = new T.Quaternion().setFromAxisAngle(
      axes[1],
      -(longest ? heading : Math.atan2(facing.x, facing.z)),
    ),
    travel = Math.hypot(b.x - a.x, b.z - a.z);
  const ease = 14;
  const sample = (t) => {
    const x = Math.min(poses.length - 2, from + t),
      i = Math.floor(x),
      f = x - i;
    return {
      root: poses[i].root.clone().lerp(poses[i + 1].root, f),
      turns: poses[i].turns.map((q, k) =>
        q.clone().slerp(poses[i + 1].turns[k], f),
      ),
    };
  };
  const step = b.clone().sub(a),
    roots = [],
    turns = [];
  for (let n = 0; n < frames; n++) {
    const t = (n / frames) * length,
      p = sample(t);
    // Blend the last moments into the ones before the start to close the loop.
    const w = Math.max(0, (t - length + ease) / ease);
    if (w > 0) {
      const back = sample(t - length);
      if (longest) back.root.add(step);
      p.root.lerp(back.root, w * 0.5 + w * w * 0.5);
      p.turns.forEach((q, k) => q.slerp(back.turns[k], w * 0.5 + w * w * 0.5));
    }
    p.root.sub(a);
    if (longest) p.root.addScaledVector(step, -n / frames);
    p.root.applyQuaternion(face);
    p.root.y += a.y;
    roots.push(...p.root.toArray().map((v) => Math.round(v * 1000)));
    for (const q of p.turns) {
      q.premultiply(face);
      if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      turns.push(...q.toArray().map((v) => Math.round(v * 32767)));
    }
  }
  const pack = (list) =>
    Buffer.from(Int16Array.from(list).buffer).toString("base64");
  out[name] = {
    seconds: Number((length / 120).toFixed(3)),
    // Distance covered in one cycle, in leg lengths.
    travel: Number((longest ? travel : 0).toFixed(3)),
    roots: pack(roots),
    turns: pack(turns),
  };
  console.log(
    name,
    file,
    "frames",
    from,
    "+",
    length,
    "mismatch",
    best.cost.toFixed(3),
    "metres/s",
    ((travel * 0.86 * 120) / length).toFixed(2),
  );
}
writeFileSync(
  new URL("../src/undead-motion.json", import.meta.url),
  JSON.stringify({ frames, bones: Object.keys(map), clips: out }),
);
