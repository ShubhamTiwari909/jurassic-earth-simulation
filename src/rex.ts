// A Tyrannosaurus of about eleven metres, facing +z with its feet at zero.
import * as T from "three";
import { sculpt } from "./anatomy";
import { skinMaterial } from "./hide";

type Rings = [number, number, number, number][];
const hip = 3.05;
export function tyrannosaur() {
  const root = new T.Group(),
    hide = skinMaterial(),
    dark = new T.MeshStandardMaterial({ color: 0x1c1613, roughness: 0.6 }),
    flesh = new T.MeshStandardMaterial({ color: 0x7a2a2a, roughness: 0.55 }),
    bone = new T.MeshStandardMaterial({ color: 0xe9dfc4, roughness: 0.4 }),
    iris = new T.MeshStandardMaterial({
      color: 0xffb02e,
      emissive: 0xc86a00,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
  // Muscle and bone share the hide. Backs are darker and striped.
  function flank(parent: T.Object3D, rings: Rings, shade = 1, stripes = true) {
    const g = new T.Group();
    const free = sculpt(g, 0xffffff, rings);
    const mesh = g.children[0] as T.Mesh,
      geometry = mesh.geometry.clone(),
      p = geometry.attributes.position,
      n = geometry.attributes.normal,
      uv = geometry.attributes.uv,
      colors: number[] = [],
      back = new T.Color(0x4a3a2a),
      side = new T.Color(0x8a6a45),
      belly = new T.Color(0xc4ab82),
      c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const up = n.getY(i),
        z = p.getZ(i);
      c.copy(side).lerp(up > 0 ? back : belly, Math.min(1, Math.abs(up) * 1.1));
      if (stripes && up > -0.35)
        c.multiplyScalar(
          1 -
            0.42 *
              Math.max(
                0,
                Math.sin(z * 5.2 + Math.sin(z * 2.3) * 2 + up * 1.5),
              ) **
                3,
        );
      c.multiplyScalar(shade);
      colors.push(c.r, c.g, c.b);
      uv.setXY(i, uv.getX(i) * 3, z * 0.9);
    }
    free();
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const out = new T.Mesh(geometry, hide);
    out.castShadow = true;
    parent.add(out);
    return out;
  }
  const joint = (parent: T.Object3D, x: number, y: number, z: number) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const body = joint(root, 0, hip, 0);
  flank(body, [
    [-1.7, 0.05, 0.42, 0.5],
    [-0.9, 0.02, 0.68, 0.85],
    [0, 0, 0.84, 1.04],
    [0.9, 0.02, 0.88, 1.06],
    [1.7, 0.2, 0.72, 0.9],
    [2.35, 0.55, 0.52, 0.68],
    [2.95, 0.95, 0.42, 0.55],
    [3.3, 1.15, 0.36, 0.44],
  ]);
  const tail = joint(body, 0, 0.05, -1.5),
    whip = joint(tail, 0, 0.02, -2);
  flank(tail, [
    [0.3, 0, 0.44, 0.54],
    [-0.8, 0.04, 0.34, 0.42],
    [-2.1, 0.06, 0.22, 0.27],
  ]);
  flank(whip, [
    [0.2, 0.04, 0.24, 0.29],
    [-1.2, 0.1, 0.13, 0.15],
    [-2.8, 0.24, 0.02, 0.03],
  ]);
  const head = joint(body, 0, 1.2, 3.1);
  flank(head, [
    [-0.25, 0, 0.3, 0.36],
    [0.1, 0.1, 0.43, 0.42],
    [0.5, 0.14, 0.42, 0.38],
    [0.95, 0.08, 0.29, 0.32],
    [1.4, 0.03, 0.24, 0.27],
    [1.72, -0.02, 0.17, 0.2],
    [1.82, -0.05, 0.08, 0.1],
    [1.86, -0.06, 0.003, 0.003],
  ]);
  const jaw = joint(head, 0, -0.16, 0.12);
  flank(
    jaw,
    [
      [-0.12, -0.06, 0.26, 0.15],
      [0.4, -0.13, 0.3, 0.13],
      [1, -0.12, 0.21, 0.11],
      [1.5, -0.08, 0.13, 0.09],
      [1.6, -0.06, 0.05, 0.05],
      [1.63, -0.06, 0.003, 0.003],
    ],
    0.9,
    false,
  );
  const tongue = new T.Mesh(new T.CapsuleGeometry(0.12, 0.9, 3, 8), flesh);
  tongue.rotation.x = Math.PI / 2;
  tongue.scale.set(1.2, 1, 0.45);
  tongue.position.set(0, 0, 0.72);
  jaw.add(tongue);
  // Teeth along both jaws.
  const teeth = new T.InstancedMesh(
      new T.ConeGeometry(0.035, 0.2, 5),
      bone,
      26,
    ),
    lower = new T.InstancedMesh(new T.ConeGeometry(0.028, 0.14, 5), bone, 22),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    one = new T.Vector3();
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1,
      u = Math.floor(i / 2) / 12,
      long = 0.75 + 0.6 * Math.sin(u * 9 + 1) ** 2;
    m.compose(
      new T.Vector3(s * (0.3 - 0.17 * u * u), -0.2, 0.52 + 1.22 * u),
      q.setFromEuler(new T.Euler(Math.PI, 0, 0)),
      one.set(1, long, 1),
    );
    teeth.setMatrixAt(i, m);
  }
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1,
      u = Math.floor(i / 2) / 10;
    m.compose(
      new T.Vector3(s * (0.23 - 0.13 * u * u), 0.02, 0.45 + 1.05 * u),
      q.identity(),
      one.set(1, 0.8 + 0.4 * Math.sin(u * 7) ** 2, 1),
    );
    lower.setMatrixAt(i, m);
  }
  head.add(teeth);
  jaw.add(lower);
  const ball = new T.SphereGeometry(1, 10, 8);
  const lump = (
    parent: T.Object3D,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const e = new T.Mesh(ball, material);
    e.position.set(x, y, z);
    e.scale.set(w, h, d);
    parent.add(e);
  };
  const legs: {
    thigh: T.Group;
    shin: T.Group;
    foot: T.Group;
    toes: T.Group;
  }[] = [];
  for (const s of [-1, 1]) {
    lump(head, iris, s * 0.37, 0.27, 0.42, 0.055, 0.07, 0.08);
    lump(head, dark, s * 0.41, 0.27, 0.45, 0.022, 0.05, 0.03);
    lump(head, dark, s * 0.36, 0.38, 0.42, 0.09, 0.05, 0.17);
    lump(head, dark, s * 0.09, 0.12, 1.66, 0.03, 0.03, 0.05);
    // Limbs are sculpted along z and turned to hang down.
    const limb = (parent: T.Object3D, rings: Rings, shade = 1) => {
      const g = new T.Group();
      g.rotation.x = Math.PI / 2;
      parent.add(g);
      flank(g, rings, shade, false);
    };
    const thigh = joint(body, s * 0.68, -0.05, 0.1),
      shin = joint(thigh, 0, -1.25, 0.35),
      foot = joint(shin, 0, -1.05, -0.5),
      toes = joint(foot, 0, -0.62, 0.2);
    limb(thigh, [
      [-0.35, 0, 0.3, 0.45],
      [0.2, 0.02, 0.4, 0.62],
      [0.8, 0.18, 0.3, 0.42],
      [1.38, 0.36, 0.2, 0.25],
    ]);
    limb(
      shin,
      [
        [-0.15, 0, 0.2, 0.24],
        [0.3, -0.12, 0.22, 0.27],
        [0.8, -0.37, 0.14, 0.16],
        [1.17, -0.53, 0.13, 0.15],
      ],
      0.9,
    );
    limb(
      foot,
      [
        [-0.1, 0, 0.13, 0.14],
        [0.35, 0.11, 0.13, 0.13],
        [0.7, 0.22, 0.17, 0.15],
      ],
      0.75,
    );
    for (const a of [-0.45, 0, 0.45]) {
      const toe = joint(toes, 0, -0.06, 0);
      toe.rotation.y = a;
      flank(
        toe,
        [
          [-0.12, 0, 0.12, 0.1],
          [0.3, -0.02, 0.11, 0.085],
          [0.62, -0.05, 0.06, 0.05],
        ],
        0.65,
        false,
      );
      const claw = new T.Mesh(new T.ConeGeometry(0.05, 0.24, 6), dark);
      claw.rotation.x = Math.PI / 2 + 0.25;
      claw.position.set(0, -0.06, 0.72);
      toe.add(claw);
    }
    legs.push({ thigh, shin, foot, toes });
    // The famous small arms.
    const arm = joint(body, s * 0.52, -0.22, 2.05);
    arm.rotation.x = -0.5;
    limb(arm, [
      [-0.05, 0, 0.12, 0.14],
      [0.35, 0.02, 0.09, 0.1],
      [0.62, 0.12, 0.05, 0.05],
    ]);
  }
  return {
    root,
    // `step` counts strides, `gape` opens the jaws and `fall` lays it down.
    pose(o: {
      time: number;
      step: number;
      pace: number;
      gape: number;
      lunge: number;
      fall: number;
      turn: number;
    }) {
      const go = Math.min(1, o.pace / 3),
        a = o.step * Math.PI * 2,
        breathe = Math.sin(o.time * 1.5) * 0.02;
      body.position.y =
        hip - 0.1 * go + 0.08 * go * Math.cos(a * 2) + breathe - o.lunge * 0.2;
      body.rotation.set(
        0.03 * go + o.lunge * 0.22,
        0.05 * go * Math.sin(a),
        0.035 * go * Math.sin(a),
      );
      legs.forEach((l, i) => {
        const b = a + i * Math.PI,
          swing = Math.sin(b),
          lift = Math.max(0, Math.cos(b));
        l.thigh.rotation.x = -0.02 - 0.5 * go * swing - o.lunge * 0.2;
        l.shin.rotation.x = 0.55 * go * lift + 0.05;
        l.foot.rotation.x = 0.35 * go * (0.4 * swing - lift) - 0.05;
        l.toes.rotation.x =
          -(l.thigh.rotation.x + l.shin.rotation.x + l.foot.rotation.x) +
          0.4 * go * lift;
      });
      tail.rotation.set(
        -0.04 + breathe,
        0.12 * Math.sin(o.time * 1.1) - o.turn * 0.35 + 0.1 * go * Math.sin(a),
        0,
      );
      whip.rotation.set(
        0.05,
        0.2 * Math.sin(o.time * 1.1 - 0.9) - o.turn * 0.4,
        0,
      );
      head.rotation.set(
        -0.05 - o.gape * 0.3 + o.lunge * 0.3 - 0.05 * go * Math.cos(a * 2),
        0.12 * Math.sin(o.time * 0.7) * (1 - go) + o.turn * 0.4,
        0,
      );
      jaw.rotation.x = 0.06 + o.gape * 0.62;
      // Falling: over on its side, then still.
      root.rotation.z = o.fall * 1.42;
      root.position.y = -o.fall * 0.15;
    },
    dispose() {
      root.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      for (const x of [hide, dark, flesh, bone, iris]) x.dispose();
    },
  };
}
