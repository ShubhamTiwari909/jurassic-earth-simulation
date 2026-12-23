import * as T from "three";
import { bone, bones, type Bone, type Frame } from "./undead-pose";

// What a surface is made of. The shader paints each part differently.
export const matter = {
  skin: 0,
  top: 1,
  legs: 2,
  shoe: 3,
  hair: 4,
  eye: 5,
  brow: 6,
  sore: 7,
  armor: 8,
  suit: 9,
  bone: 10,
} as const;
type Vertex = {
  p: T.Vector3;
  n: T.Vector3;
  hold: [number, number, number];
  part: number;
};
export type Shape = { list: Vertex[]; faces: number[] };
export type Model = {
  shape: Shape;
  joints: T.Vector3[];
  eye: T.Vector3;
};

const fingers = /^(Index|Middle|Ring|Pinky|Thumb)\d([LR])$/;
function owner(name: string) {
  const f = fingers.exec(name);
  if (f) return bone[("Hand" + f[2]) as Bone];
  return bone[name as Bone] ?? 0;
}
function material(mesh: string, name: string) {
  if (/Eyebrow|Hair_Brown/.test(name)) return matter.brow;
  if (/Hair/.test(name)) return matter.hair;
  if (/Head/.test(mesh) && /^(Eye|Brown)$/.test(name)) return matter.eye;
  if (/Skin/.test(name)) return matter.skin;
  if (/Feet/.test(mesh)) return matter.shoe;
  return /Legs/.test(mesh) ? matter.legs : matter.top;
}
function normals(shape: Shape) {
  // Share normals between touching parts, so clothing seams stay smooth.
  const sums = new Map<string, T.Vector3>(),
    key = (p: T.Vector3) =>
      Math.round(p.x * 900) +
      "," +
      Math.round(p.y * 900) +
      "," +
      Math.round(p.z * 900),
    keys = shape.list.map((a) => key(a.p)),
    u = new T.Vector3(),
    v = new T.Vector3();
  for (let i = 0; i < shape.faces.length; i += 3) {
    const [a, b, c] = shape.faces.slice(i, i + 3);
    u.subVectors(shape.list[b].p, shape.list[a].p);
    v.subVectors(shape.list[c].p, shape.list[a].p);
    u.cross(v);
    for (const k of [keys[a], keys[b], keys[c]]) {
      const s = sums.get(k);
      if (s) s.add(u);
      else sums.set(k, u.clone());
    }
  }
  shape.list.forEach((a, i) => {
    const s = sums.get(keys[i]);
    if (s) a.n.copy(s).normalize();
  });
}
// Keep the two strongest bones of a set of weights.
function strongest(weights: Map<number, number>): Vertex["hold"] {
  const [a, b] = [...weights].sort((i, j) => j[1] - i[1]);
  if (!a) return [0, 0, 1];
  return b ? [a[0], b[0], a[1] / (a[1] + b[1])] : [a[0], a[0], 1];
}
// Merge vertices that fall into the same cell. Small cells weld the flat
// shaded models, large ones make the versions seen from far away.
export function weld(shape: Shape, cell: number): Shape {
  const cells = new Map<string, number>(),
    groups: {
      at: T.Vector3;
      count: number;
      from: Vertex;
      w: Map<number, number>;
    }[] = [];
  const to = shape.list.map((a) => {
    // Never join the two legs.
    const k = [
      a.part,
      a.p.y < 0.9 && a.p.x > 0,
      Math.round(a.p.x / cell),
      Math.round(a.p.y / cell),
      Math.round(a.p.z / cell),
    ].join();
    let i = cells.get(k);
    if (i === undefined) {
      i = groups.length;
      cells.set(k, i);
      groups.push({ at: new T.Vector3(), count: 0, from: a, w: new Map() });
    }
    const g = groups[i];
    g.at.add(a.p);
    g.count++;
    const [b, c, f] = a.hold;
    g.w.set(b, (g.w.get(b) ?? 0) + f);
    g.w.set(c, (g.w.get(c) ?? 0) + 1 - f);
    return i;
  });
  const faces: number[] = [];
  for (let i = 0; i < shape.faces.length; i += 3) {
    const a = to[shape.faces[i]],
      b = to[shape.faces[i + 1]],
      c = to[shape.faces[i + 2]];
    if (a !== b && b !== c && a !== c) faces.push(a, b, c);
  }
  const out = {
    list: groups.map((g) => ({
      p: g.at.divideScalar(g.count),
      n: g.from.n.clone(),
      hold: strongest(g.w),
      part: g.from.part,
    })),
    faces,
  };
  normals(out);
  return out;
}
export function read(root: T.Object3D): Model {
  root.updateMatrixWorld(true);
  const turn = new T.Quaternion(),
    joints = bones.map(() => new T.Vector3());
  root.traverse((b) => {
    if (!(b instanceof T.Bone)) return;
    const i = bones.indexOf(b.name as Bone);
    if (i >= 0) b.getWorldPosition(joints[i]);
  });
  // Curl the fingers into a loose claw before they join the hand.
  root.traverse((b) => {
    const f = b instanceof T.Bone && fingers.exec(b.name);
    if (!f || f[1] === "Thumb") return;
    const world = b.parent!.getWorldQuaternion(new T.Quaternion());
    turn.setFromAxisAngle(
      new T.Vector3(0, 0, 1),
      (f[2] === "L" ? -1 : 1) * (f[1] === "Pinky" ? 0.5 : 0.36),
    );
    b.quaternion.premultiply(
      world.clone().invert().multiply(turn).multiply(world),
    );
    b.updateMatrixWorld(true);
  });
  const shape: Shape = { list: [], faces: [] },
    eye = new T.Vector3();
  let eyes = 0;
  root.traverse((mesh) => {
    if (!(mesh instanceof T.SkinnedMesh)) return;
    const g = mesh.geometry as T.BufferGeometry,
      { skinIndex, skinWeight, position } = g.attributes,
      base = shape.list.length,
      part = material(
        mesh.name + (mesh.parent?.name ?? ""),
        (mesh.material as T.Material).name,
      );
    mesh.skeleton.update();
    for (let i = 0; i < position.count; i++) {
      const p = new T.Vector3().fromBufferAttribute(position, i);
      mesh.applyBoneTransform(i, p);
      p.applyMatrix4(mesh.matrixWorld);
      const w = new Map<number, number>();
      for (let k = 0; k < 4; k++) {
        const share = skinWeight.getComponent(i, k);
        if (share <= 0) continue;
        const o = owner(mesh.skeleton.bones[skinIndex.getComponent(i, k)].name);
        w.set(o, (w.get(o) ?? 0) + share);
      }
      if (part === matter.eye && p.x > 0) {
        eye.add(p);
        eyes++;
      }
      shape.list.push({
        p,
        n: new T.Vector3(0, 1, 0),
        hold: strongest(w),
        part,
      });
    }
    const index = g.index!;
    for (let i = 0; i < index.count; i++)
      shape.faces.push(base + index.getX(i));
  });
  return {
    shape: weld(shape, 0.0008),
    joints,
    eye: eye.divideScalar(eyes || 1),
  };
}

export type Look = {
  name: string;
  from: "commuter" | "local";
  // Moves vertices and joints alike. Joints come with part -1.
  warp?: (p: T.Vector3, part: number, joints: T.Vector3[]) => void;
  dress?: (b: Tailor) => void;
  // Mouth size, sores that glow, and how filthy the clothes are.
  mouth?: number;
  gait?: "bent" | "stiff" | "low";
};
export type Tailor = ReturnType<typeof tailor>;
const hold = (b: number): Vertex["hold"] => [b, b, 1];
function tailor(shape: Shape, joints: T.Vector3[], eye: T.Vector3) {
  const near = (a: Vertex, ...names: Bone[]) =>
    names.some((n) => bone[n] === a.hold[0]);
  function add(
    g: T.BufferGeometry,
    at: T.Vector3Like,
    size: [number, number, number],
    b: Bone,
    part: number,
    turn: [number, number, number] = [0, 0, 0],
  ) {
    const m = new T.Matrix4().compose(
        new T.Vector3().copy(at as T.Vector3),
        new T.Quaternion().setFromEuler(new T.Euler(...turn)),
        new T.Vector3(...size),
      ),
      base = shape.list.length,
      { position } = g.attributes;
    for (let i = 0; i < position.count; i++)
      shape.list.push({
        p: new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(m),
        n: new T.Vector3(0, 1, 0),
        hold: hold(bone[b]),
        part,
      });
    const { index } = g;
    for (let i = 0; i < (index?.count ?? position.count); i++)
      shape.faces.push(base + (index ? index.getX(i) : i));
    g.dispose();
  }
  return {
    joints,
    eye,
    near,
    ball: (
      at: T.Vector3Like,
      size: [number, number, number],
      b: Bone,
      part: number,
    ) => add(new T.SphereGeometry(1, 8, 6), at, size, b, part),
    slab: (
      at: T.Vector3Like,
      size: [number, number, number],
      b: Bone,
      part: number,
      turn: [number, number, number] = [0, 0, 0],
    ) => add(new T.BoxGeometry(1, 1, 1), at, size, b, part, turn),
    spike: (
      at: T.Vector3Like,
      size: [number, number, number],
      b: Bone,
      part: number,
      turn: [number, number, number],
    ) => add(new T.ConeGeometry(1, 2, 7), at, size, b, part, turn),
    // Repaint existing surfaces.
    paint(part: number, test: (a: Vertex) => boolean) {
      for (const a of shape.list) if (test(a)) a.part = part;
    },
    remove(test: (a: Vertex) => boolean) {
      const kept: number[] = [];
      for (let i = 0; i < shape.faces.length; i += 3) {
        const f = shape.faces.slice(i, i + 3);
        if (!f.every((k) => test(shape.list[k]))) kept.push(...f);
      }
      shape.faces.length = 0;
      for (const f of kept) shape.faces.push(f);
    },
    // Lay a second skin over some surfaces: long trousers, vests and hoods.
    shell(part: number, push: number, test: (a: Vertex) => boolean) {
      normals(shape);
      const copy = new Map<number, number>(),
        end = shape.faces.length;
      for (let i = 0; i < end; i += 3) {
        const f = shape.faces.slice(i, i + 3);
        if (!f.every((k) => test(shape.list[k]))) continue;
        for (const k of f) {
          let c = copy.get(k);
          if (c === undefined) {
            const a = shape.list[k];
            c = shape.list.length;
            copy.set(k, c);
            shape.list.push({
              p: a.p.clone().addScaledVector(a.n, push),
              n: a.n.clone(),
              hold: [...a.hold],
              part,
            });
          }
          shape.faces.push(c);
        }
      }
    },
    each(change: (a: Vertex) => void) {
      for (const a of shape.list) change(a);
    },
  };
}
const { skin, top, legs, hair, sore, armor, suit, bone: spur } = matter;
const smooth = T.MathUtils.smoothstep;
const trousers = (b: Tailor, part: number = legs) =>
  b.shell(part, 0.014, (a) => a.part === skin && a.p.y > 0.07 && a.p.y < 0.62);
// Lengthen both arms from the shoulder outwards.
const reachFar = (p: T.Vector3, j: T.Vector3[], by: number) => {
  const s = j[bone.UpperArmL].x,
    out = Math.abs(p.x) - s;
  if (out > 0 && p.y > 1.2) p.x += Math.sign(p.x) * out * by;
};
// Widen the trunk without moving the arms' joints out of their sleeves.
const bulk = (p: T.Vector3, part: number, wide: number, deep: number) => {
  if (part < 0) return;
  const k = smooth(p.y, 0.85, 1.05) * (1 - smooth(p.y, 1.44, 1.5));
  const side = 1 - smooth(Math.abs(p.x), 0.16, 0.24);
  p.x *= 1 + wide * k * side;
  p.z = 0.05 + (p.z - 0.05) * (1 + deep * k * side);
};
const thick = (p: T.Vector3, part: number, j: T.Vector3[], by: number) => {
  if (part < 0 || Math.abs(p.x) < 0.2 || p.y < 1.2) return;
  const y = j[bone.UpperArmL].y,
    k =
      smooth(Math.abs(p.x), 0.2, 0.28) *
      (1 - smooth(Math.abs(p.x), 0.52, 0.58));
  p.y = y + (p.y - y) * (1 + by * k);
  p.z = 0.07 + (p.z - 0.07) * (1 + by * k);
};
const head = (p: T.Vector3, j: T.Vector3[], by: number) => {
  const n = j[bone.Neck];
  const k = smooth(p.y, n.y, n.y + 0.08);
  p.x *= 1 + by * k;
  p.z = n.z + (p.z - n.z) * (1 + by * k);
  p.y += (p.y - n.y) * by * k;
};
const swell = (p: { x: number; y: number }) =>
  Math.exp(-(((p.y - 1.12) / 0.19) ** 2)) *
  (1 - smooth(Math.abs(p.x), 0.2, 0.27));
function growths(b: Tailor, count: number, size: number, part: number) {
  // Deterministic, so every body of a kind matches its distant version.
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      y = 1.02 + ((i * 0.7549) % 1) * 0.42,
      r = size * (0.6 + ((i * 0.37) % 1) * 0.7),
      deep = a % 6.283 > 3.14 ? 0.13 : 0.16;
    b.ball(
      { x: 0.17 * Math.cos(a), y, z: 0.05 + deep * Math.sin(a) },
      [r, r * 1.15, r],
      y > 1.28 ? "Chest" : y > 1.12 ? "Torso" : "Abdomen",
      part,
    );
  }
}
export const looks: Look[] = [
  { name: "Drifter", from: "commuter", dress: (b) => trousers(b) },
  { name: "Drifter", from: "local" },
  {
    // A riot guard: broad, padded and slow.
    name: "Warden",
    from: "commuter",
    gait: "stiff",
    warp(p, part, j) {
      bulk(p, part, 0.2, 0.3);
      thick(p, part, j, 0.3);
    },
    dress(b) {
      trousers(b);
      b.shell(
        armor,
        0.022,
        (a) =>
          a.part === top &&
          Math.abs(a.p.x) < 0.2 &&
          a.p.y > 1.0 &&
          a.p.y < 1.45,
      );
      b.shell(
        armor,
        0.016,
        (a) => a.part === legs && a.p.y > 0.36 && a.p.y < 0.6,
      );
      for (const s of [-1, 1]) {
        const arm = s > 0 ? "UpperArmL" : "UpperArmR";
        b.ball(
          { x: s * 0.215, y: 1.475, z: 0.05 },
          [0.085, 0.055, 0.088],
          arm,
          armor,
        );
        b.ball(
          { x: s * 0.45, y: 1.455, z: 0.075 },
          [0.085, 0.045, 0.05],
          s > 0 ? "LowerArmL" : "LowerArmR",
          armor,
        );
      }
      b.remove((a) => a.part === hair);
      b.shell(
        armor,
        0.02,
        (a) =>
          a.part === skin &&
          a.hold[0] === bone.Head &&
          (a.p.y > b.eye.y + 0.045 || (a.p.z < 0.03 && a.p.y > b.eye.y - 0.06)),
      );
    },
  },
  {
    // A torn hazard suit with the hood split open.
    name: "Hazmat",
    from: "commuter",
    warp(p, part) {
      bulk(p, part, 0.1, 0.24);
    },
    dress(b) {
      trousers(b, suit);
      b.remove((a) => a.part === hair);
      b.paint(suit, (a) => a.part === top || a.part === legs);
      b.shell(
        suit,
        0.03,
        (a) =>
          a.part === skin &&
          b.near(a, "Head", "Neck") &&
          (a.p.z < b.eye.z - 0.045 || a.p.y > b.eye.y + 0.075),
      );
      for (const s of [-1, 1])
        b.ball(
          { x: s * 0.075, y: 1.24, z: -0.13 },
          [0.062, 0.17, 0.06],
          "Torso",
          armor,
        );
    },
  },
  {
    // Long black hair, a swollen throat and a jaw torn wide open.
    name: "Siren",
    from: "local",
    mouth: 2,
    warp(p, part, j) {
      if (part === hair) {
        const y = j[bone.Head].y + 0.06;
        if (p.y < y) p.y = y + (p.y - y) * 3.1;
        p.z -= 0.02 * smooth(y - p.y, 0, 0.3);
      }
      reachFar(p, j, 0.08);
    },
    dress(b) {
      b.each((a) => {
        if (a.part === hair && a.p.y < 1.5)
          a.hold = [bone.Chest, bone.Head, 0.75];
      });
      b.ball({ x: 0, y: 1.515, z: 0.085 }, [0.056, 0.05, 0.05], "Neck", sore);
      b.ball(
        { x: 0.035, y: 1.47, z: 0.1 },
        [0.036, 0.034, 0.03],
        "Chest",
        sore,
      );
    },
  },
  {
    // Starved and stretched, with hooked fingers.
    name: "Pouncer",
    from: "commuter",
    gait: "low",
    warp(p, part, j) {
      bulk(p, part, -0.16, -0.12);
      thick(p, part, j, -0.24);
      reachFar(p, j, 0.27);
      const hand = j[bone.HandL].x + 0.05;
      if (part >= 0 && Math.abs(p.x) > hand && p.y > 1.2)
        p.x += Math.sign(p.x) * (Math.abs(p.x) - hand) * 0.6;
    },
    dress(b) {
      b.paint(skin, (a) => a.part === top);
      b.remove((a) => a.part === hair);
    },
  },
  {
    // Bloated with gas and ready to burst through a torn hoodie.
    name: "Blister",
    from: "commuter",
    warp(p, part, j) {
      if (part < 0) return;
      const k = swell(p);
      p.x *= 1 + 0.52 * k;
      p.z += (p.z > 0.02 ? 0.2 : -0.05) * k;
      thick(p, part, j, 0.22);
    },
    dress(b) {
      trousers(b);
      b.remove((a) => a.part === hair);
      b.paint(
        skin,
        (a) => a.part === top && a.p.z > 0.1 && a.p.y < 1.27 && a.p.y > 0.86,
      );
      for (let i = 0; i < 15; i++) {
        const a = -1.2 + (i % 5) * 0.58 + (i % 2) * 0.2,
          y = 0.98 + ((i * 0.618) % 1) * 0.34,
          k = swell({ x: 0, y }),
          r = 0.022 + ((i * 0.37) % 1) * 0.034;
        b.ball(
          {
            x: Math.sin(a) * (0.15 + 0.08 * k),
            y,
            z: 0.03 + Math.cos(a) * (0.11 + 0.18 * k),
          },
          [r, r, r],
          y > 1.15 ? "Torso" : "Abdomen",
          sore,
        );
      }
      b.ball({ x: -0.06, y: 1.52, z: 0.08 }, [0.04, 0.045, 0.04], "Neck", sore);
    },
  },
  {
    name: "Iron Maw",
    from: "commuter",
    gait: "stiff",
    mouth: 1.8,
    warp(p, part, j) {
      bulk(p, part, 0.36, 0.46);
      thick(p, part, j, 0.62);
      head(p, j, -0.12);
    },
    dress(b) {
      trousers(b);
      b.remove((a) => a.part === hair);
      b.shell(
        armor,
        0.024,
        (a) =>
          a.part === top &&
          a.p.y > 1.0 &&
          a.p.y < 1.4 &&
          Math.abs(a.p.x) < 0.26,
      );
      for (const s of [-1, 1]) {
        const arm = s > 0 ? "UpperArmL" : "UpperArmR";
        b.ball(
          { x: s * 0.25, y: 1.49, z: 0.05 },
          [0.12, 0.08, 0.12],
          arm,
          armor,
        );
        for (let i = 0; i < 3; i++)
          b.spike(
            { x: s * (0.2 + i * 0.05), y: 1.58 - i * 0.02, z: 0.05 },
            [0.018, 0.055, 0.018],
            arm,
            spur,
            [0, 0, -s * (0.2 + i * 0.3)],
          );
        // Iron jaw plates.
        b.ball(
          { x: s * 0.05, y: b.eye.y - 0.115, z: b.eye.z - 0.02 },
          [0.03, 0.036, 0.05],
          "Head",
          armor,
        );
      }
    },
  },
  {
    name: "Spore Queen",
    from: "local",
    gait: "bent",
    mouth: 1.4,
    warp(p, part, j) {
      reachFar(p, j, 0.12);
      bulk(p, part, 0.1, 0.3);
    },
    dress(b) {
      b.paint(spur, (a) => a.part === hair);
      growths(b, 26, 0.05, sore);
      // Shelves of fungus grow out of the skull in place of a face's outline.
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
          y = 0.02 + ((i * 0.618) % 1) * 0.12,
          r = Math.sqrt(Math.max(0, 1 - ((y - 0.03) / 0.14) ** 2)),
          size = 0.034 + ((i * 0.37) % 1) * 0.03;
        if (Math.cos(a) > 0.35 && y < 0.09) continue;
        b.ball(
          {
            x: Math.sin(a) * 0.1 * r,
            y: b.eye.y + y,
            z: 0.03 + Math.cos(a) * 0.115 * r,
          },
          [size, size * 0.42, size],
          "Head",
          i % 3 ? spur : sore,
        );
      }
      b.paint(skin, (a) => a.part === top && a.p.y < 1.2);
    },
  },
  {
    name: "Ravager",
    from: "commuter",
    gait: "low",
    mouth: 1.7,
    warp(p, part, j) {
      bulk(p, part, 0.24, 0.16);
      thick(p, part, j, 0.42);
      reachFar(p, j, 0.3);
      head(p, j, -0.1);
    },
    dress(b) {
      b.paint(skin, (a) => a.part === top);
      b.remove((a) => a.part === hair);
      for (let i = 0; i < 6; i++)
        b.spike(
          { x: 0, y: 1.06 + i * 0.075, z: -0.1 - 0.012 * Math.sin(i) },
          [0.02, 0.05 + 0.012 * Math.sin(i * 0.7), 0.02],
          i > 3 ? "Chest" : i > 1 ? "Torso" : "Abdomen",
          spur,
          [-1.9, 0, 0],
        );
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          b.spike(
            { x: s * (0.4 + i * 0.07), y: 1.5, z: 0.06 },
            [0.014, 0.045, 0.014],
            s > 0 ? "LowerArmL" : "LowerArmR",
            spur,
            [0, 0, s * 0.5],
          );
    },
  },
  {
    // A wall of a man in a torn vest, all shoulders and fists.
    name: "Brute",
    from: "commuter",
    gait: "bent",
    mouth: 1.3,
    warp(p, part, j) {
      bulk(p, part, 0.6, 0.55);
      thick(p, part, j, 1.15);
      head(p, j, -0.16);
      const hand = j[bone.HandL].x;
      if (part >= 0 && Math.abs(p.x) > hand && p.y > 1.2) {
        const y = j[bone.HandL].y;
        p.y = y + (p.y - y) * 1.6;
        p.x += Math.sign(p.x) * (Math.abs(p.x) - hand) * 0.35;
      }
    },
    dress(b) {
      trousers(b);
      b.remove((a) => a.part === hair);
      // The sleeves are gone.
      b.paint(skin, (a) => a.part === top && Math.abs(a.p.x) > 0.2);
      for (const s of [-1, 1])
        b.ball(
          { x: s * 0.19, y: 1.53, z: 0.02 },
          [0.11, 0.075, 0.1],
          "Chest",
          skin,
        );
    },
  },
  {
    // Police armour with a helmet, a visor and a shield on the arm.
    name: "Riot officer",
    from: "commuter",
    gait: "stiff",
    warp(p, part) {
      bulk(p, part, 0.16, 0.26);
    },
    dress(b) {
      trousers(b);
      b.remove((a) => a.part === hair);
      b.shell(
        armor,
        0.026,
        (a) => a.part === top && Math.abs(a.p.x) < 0.22 && a.p.y > 0.98,
      );
      b.shell(
        armor,
        0.02,
        (a) => a.part === legs && a.p.y > 0.24 && a.p.y < 0.62,
      );
      const { y, z } = b.eye;
      b.ball(
        { x: 0, y: y + 0.055, z: z - 0.09 },
        [0.125, 0.125, 0.145],
        "Head",
        armor,
      );
      b.slab(
        { x: 0, y: y + 0.035, z: z + 0.062 },
        [0.17, 0.05, 0.012],
        "Head",
        armor,
      );
      for (const s of [-1, 1])
        b.ball(
          { x: s * 0.215, y: 1.48, z: 0.05 },
          [0.09, 0.06, 0.09],
          s > 0 ? "UpperArmL" : "UpperArmR",
          armor,
        );
      b.slab(
        { x: 0.63, y: 1.27, z: 0.02 },
        [0.03, 0.86, 0.5],
        "LowerArmL",
        armor,
      );
      b.slab(
        { x: 0.65, y: 1.4, z: 0.02 },
        [0.012, 0.09, 0.36],
        "LowerArmL",
        spur,
      );
    },
  },
  {
    // Overalls, a hard hat and a lamp that still burns.
    name: "Miner",
    from: "local",
    gait: "bent",
    dress(b) {
      trousers(b, suit);
      b.paint(suit, (a) => a.part === top || a.part === legs);
      b.remove((a) => a.part === hair);
      const { y, z } = b.eye;
      b.ball(
        { x: 0, y: y + 0.075, z: z - 0.085 },
        [0.118, 0.098, 0.14],
        "Head",
        armor,
      );
      b.ball(
        { x: 0, y: y + 0.05, z: z - 0.07 },
        [0.145, 0.012, 0.18],
        "Head",
        armor,
      );
      b.ball(
        { x: 0, y: y + 0.105, z: z + 0.045 },
        [0.036, 0.036, 0.024],
        "Head",
        sore,
      );
      b.slab({ x: 0, y: 1.02, z: 0.03 }, [0.36, 0.05, 0.28], "Abdomen", armor);
    },
  },
];
export type Body = {
  look: Look;
  frame: Frame;
  eye: T.Vector3;
  levels: Shape[];
};
// Cell sizes in metres, from close bodies to those at the end of the street.
export const cells = [0, 0.034, 0.062, 0.1];
export function tailored(look: Look, model: Model): Body {
  const shape: Shape = {
      list: model.shape.list.map((a) => ({
        p: a.p.clone(),
        n: a.n.clone(),
        hold: [...a.hold],
        part: a.part,
      })),
      faces: model.shape.faces.slice(),
    },
    joints = model.joints.map((p) => p.clone()),
    eye = model.eye.clone();
  if (look.warp) {
    const original = model.joints;
    for (const a of shape.list) look.warp(a.p, a.part, original);
    for (const p of joints) look.warp(p, -1, original);
    look.warp(eye, matter.eye, original);
  }
  look.dress?.(tailor(shape, joints, eye));
  const soles: Frame["soles"] = [];
  for (const b of [bone.FootL, bone.FootR]) {
    const list = shape.list.filter((a) => a.hold[0] === b),
      low = Math.min(...list.map((a) => a.p.y)),
      zs = list.map((a) => a.p.z);
    for (const z of [Math.min(...zs) + 0.02, Math.max(...zs) - 0.02])
      soles.push({ bone: b, at: new T.Vector3(joints[b].x, low, z) });
  }
  normals(shape);
  return {
    look,
    frame: { joints, soles },
    eye,
    levels: cells.map((c) => (c ? weld(shape, c) : shape)),
  };
}
export function geometry(shape: Shape) {
  // Drop vertices that no triangle uses.
  const used = new Map<number, number>(),
    index = shape.faces.map((f) => {
      let i = used.get(f);
      if (i === undefined) used.set(f, (i = used.size));
      return i;
    });
  const n = used.size,
    position = new Float32Array(n * 3),
    normal = new Float32Array(n * 3),
    joint = new Float32Array(n * 4);
  for (const [from, i] of used) {
    const a = shape.list[from];
    a.p.toArray(position, i * 3);
    a.n.toArray(normal, i * 3);
    joint.set([...a.hold, a.part], i * 4);
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(position, 3));
  g.setAttribute("normal", new T.BufferAttribute(normal, 3));
  g.setAttribute("joint", new T.BufferAttribute(joint, 4));
  g.setIndex(index);
  return g;
}
