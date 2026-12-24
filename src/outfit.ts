import * as T from "three";
import type { Look } from "./life";

// Dresses one explorer: clothes and hair by colour, hats and haircuts as small
// shapes on the head, and a trained build as morph targets.
type Paint = "jacket" | "trim" | "legs" | "boots" | "hair";
const cloth: Record<string, Paint> = {
  Green: "jacket",
  LightGreen: "trim",
  // The trousers and the patches on them.
  Brown: "legs",
  Brown2: "legs",
  Black: "boots",
  Hair: "hair",
};
const parts = {
  arms: ["UpperArm", "LowerArm"],
  chest: ["Chest", "Torso", "Shoulder"],
  thighs: ["UpperLeg", "LowerLeg"],
};
// How far a fully trained part grows, in metres.
const growth = { arms: 0.044, chest: 0.062, thighs: 0.034 };
export function dresser(root: T.Object3D) {
  root.updateMatrixWorld(true);
  const paints: { m: T.MeshStandardMaterial; key: Paint; was: T.Color }[] = [],
    mine: { dispose(): void }[] = [],
    grown: T.SkinnedMesh[] = [],
    hair: T.Mesh[] = [],
    pack: T.Object3D[] = [];
  const cloned = new Map<T.Material, T.MeshStandardMaterial>();
  root.traverse((o) => {
    if (o.name === "Backpack") pack.push(o);
    if (!(o instanceof T.SkinnedMesh)) return;
    const key = cloth[o.material.name],
      bag = o.name === "Backpack" || o.parent?.name === "Backpack";
    // The straps of the backpack are of the same leather.
    if (key && !(bag && key === "legs")) {
      let m = cloned.get(o.material);
      if (!m) {
        m = (o.material as T.MeshStandardMaterial).clone();
        cloned.set(o.material, m);
        mine.push(m);
        paints.push({ m, key, was: m.color.clone() });
      }
      o.material = m;
      if (key === "hair") hair.push(o);
    }
    if (!bag) swell(o);
  });
  // Push the skin outwards from its bone, by how much it belongs to that bone.
  function swell(o: T.SkinnedMesh) {
    const g = o.geometry,
      at = g.getAttribute("position"),
      index = g.getAttribute("skinIndex"),
      weight = g.getAttribute("skinWeight");
    if (!index || !weight) return;
    const names = o.skeleton.bones.map((b) => b.name),
      rest = o.skeleton.bones[0].matrixWorld
        .clone()
        .multiply(o.skeleton.boneInverses[0])
        .multiply(o.bindMatrix),
      back = rest.clone().invert();
    const point = new T.Vector3(),
      a = new T.Vector3(),
      b = new T.Vector3(),
      out = new T.Vector3();
    let any = false;
    const morphs = (["arms", "chest", "thighs"] as const).map((part) => {
      const move = new Float32Array(at.count * 3);
      for (let i = 0; i < at.count; i++) {
        point.fromBufferAttribute(at, i).applyMatrix4(rest);
        out.set(0, 0, 0);
        for (let k = 0; k < 4; k++) {
          const w = weight.getComponent(i, k),
            bone = o.skeleton.bones[index.getComponent(i, k)],
            name = names[index.getComponent(i, k)] ?? "";
          if (!w || !parts[part].some((n) => name.startsWith(n))) continue;
          a.setFromMatrixPosition(bone.matrixWorld);
          const child = bone.children.find((c) => c instanceof T.Bone);
          if (child) b.setFromMatrixPosition(child.matrixWorld);
          else b.copy(a).setY(a.y + 0.1);
          b.sub(a);
          // The nearest point of the bone, away from both of its joints.
          const long = b.lengthSq() || 1,
            u = T.MathUtils.clamp(point.clone().sub(a).dot(b) / long, 0, 1);
          const away = point.clone().sub(a).addScaledVector(b, -u);
          if (part === "chest") away.y *= 0.2;
          const bulge =
            part === "chest" ? 1 : 0.35 + 0.65 * Math.sin(Math.PI * u);
          const lower = name.startsWith("Lower") ? 0.55 : 1;
          if (away.lengthSq() > 1e-8)
            out.addScaledVector(away.normalize(), w * bulge * lower);
        }
        if (!out.lengthSq()) continue;
        any = true;
        out.multiplyScalar(growth[part]).add(point).applyMatrix4(back);
        move[i * 3] = out.x - at.getX(i);
        move[i * 3 + 1] = out.y - at.getY(i);
        move[i * 3 + 2] = out.z - at.getZ(i);
      }
      return new T.BufferAttribute(move, 3);
    });
    if (!any) return;
    // Other users of the model keep the plain shape.
    o.geometry = g.clone();
    o.geometry.morphAttributes.position = morphs;
    o.geometry.morphTargetsRelative = true;
    o.updateMorphTargets();
    mine.push(o.geometry);
    grown.push(o);
  }
  // Shapes that sit on the head. The size follows the head of the model.
  const head = root.getObjectByName("Head"),
    box = new T.Box3(),
    skull = new T.Vector3();
  let extras: T.Group[] = [];
  const stuff = (color = 0xffffff, rough = 0.85) => {
    const m = new T.MeshStandardMaterial({ color, roughness: rough });
    mine.push(m);
    return m;
  };
  const tint = stuff(),
    felt = stuff(),
    shade = stuff(0x101317, 0.2);
  function build() {
    if (!head) return;
    const point = new T.Vector3();
    root.traverse((o) => {
      if (!(o instanceof T.SkinnedMesh)) return;
      if (!o.name.includes("Head") && !o.parent?.name.includes("Head")) return;
      const at = o.geometry.getAttribute("position");
      for (let i = 0; i < at.count; i++)
        box.expandByPoint(o.localToWorld(o.getVertexPosition(i, point)));
    });
    if (box.isEmpty()) return;
    const size = box.getSize(new T.Vector3());
    box.getCenter(skull);
    // Where the skull is widest, and its radius.
    const r = size.x * 0.5,
      top = box.max.y;
    const mesh = (
      into: T.Group,
      g: T.BufferGeometry,
      m: T.Material,
      x: number,
      y: number,
      z: number,
    ) => {
      const s = new T.Mesh(g, m);
      s.position.set(x, y, z);
      s.castShadow = true;
      mine.push(g);
      into.add(s);
      return s;
    };
    const group = () => {
      const g = new T.Group();
      g.position.set(skull.x, top - r, skull.z);
      root.add(g);
      return g;
    };
    const mohawk = group();
    for (let i = 0; i < 9; i++) {
      const a = -0.95 + i * 0.33,
        s = mesh(
          mohawk,
          new T.ConeGeometry(r * 0.3, r * 1.15, 4),
          tint,
          0,
          Math.cos(a) * r * 1.42,
          -Math.sin(a) * r * 1.42,
        );
      s.rotation.x = -a;
      s.scale.x = 0.55;
    }
    const afro = group();
    mesh(
      afro,
      new T.IcosahedronGeometry(r * 1.42, 2),
      tint,
      0,
      r * 0.42,
      -r * 0.28,
    );
    const knot = group();
    mesh(
      knot,
      new T.SphereGeometry(r * 1.03, 16, 10, 0, 7, 0, 1.45),
      tint,
      0,
      0,
      -r * 0.06,
    );
    mesh(
      knot,
      new T.IcosahedronGeometry(r * 0.4, 1),
      tint,
      0,
      r * 1.2,
      -r * 0.4,
    );
    const cap = group();
    mesh(
      cap,
      new T.SphereGeometry(r * 1.16, 18, 9, 0, 7, 0, 1.4),
      felt,
      0,
      r * 0.06,
      -r * 0.05,
    );
    const peak = mesh(
      cap,
      new T.CylinderGeometry(
        r * 0.85,
        r * 0.85,
        r * 0.08,
        18,
        1,
        false,
        -1.57,
        3.14,
      ),
      felt,
      0,
      r * 0.24,
      r * 0.8,
    );
    peak.rotation.x = 0.16;
    const beanie = group();
    mesh(
      beanie,
      new T.SphereGeometry(r * 1.17, 18, 9, 0, 7, 0, 1.45).scale(1, 1.15, 1),
      felt,
      0,
      r * 0.05,
      -r * 0.05,
    );
    mesh(
      beanie,
      new T.TorusGeometry(r * 1.13, r * 0.15, 8, 22).rotateX(Math.PI / 2),
      felt,
      0,
      r * 0.2,
      -r * 0.05,
    );
    const straw = group();
    mesh(
      straw,
      new T.CylinderGeometry(r * 2, r * 2.1, r * 0.07, 26),
      felt,
      0,
      r * 0.42,
      0,
    );
    mesh(
      straw,
      new T.CylinderGeometry(r * 0.86, r * 1.1, r * 0.85, 20),
      felt,
      0,
      r * 0.82,
      0,
    );
    const glasses = group();
    for (const s of [-1, 1])
      mesh(
        glasses,
        new T.BoxGeometry(r * 0.72, r * 0.42, r * 0.12),
        shade,
        s * r * 0.44,
        -r * 0.08,
        box.max.z - skull.z + r * 0.02,
      );
    mesh(
      glasses,
      new T.BoxGeometry(r * 2.06, r * 0.1, r * 1.1),
      shade,
      0,
      r * 0.06,
      r * 0.45,
    );
    extras = [mohawk, afro, knot, cap, beanie, straw, glasses];
    // From here on they follow the head.
    root.updateMatrixWorld(true);
    for (const e of extras) head.attach(e);
  }
  build();
  return {
    wear(l: Look) {
      for (const { m, key, was } of paints)
        if (l[key] < 0) m.color.copy(was);
        else {
          m.color.setHex(l[key]);
          if (m.name === "Brown2") m.color.multiplyScalar(0.72);
        }
      const natural = paints.find((q) => q.key === "hair")?.m.color;
      if (natural) tint.color.copy(natural);
      felt.color.setHex([0, 0x24548c, 0xa22a20, 0xd9bd84, 0][l.hat] ?? 0);
      for (const h of hair) h.visible = l.cut === 0;
      for (const o of pack) o.visible = l.pack;
      extras.forEach((e, i) => {
        e.visible =
          i < 3
            ? l.cut === i + 2 && (l.hat === 0 || l.hat === 4)
            : l.hat === i - 2;
      });
      for (const o of grown)
        o.morphTargetInfluences = [l.arms, l.chest, l.thighs];
    },
    dispose() {
      for (const m of mine) m.dispose();
    },
  };
}
