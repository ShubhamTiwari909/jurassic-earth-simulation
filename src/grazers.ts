import { dorsalPlate, sculpt, stride } from "./anatomy";
import * as T from "three";
import { fuse } from "./fuse";
import { skinMaterial } from "./hide";

// Local forward is -Z. The neck bends at the shoulder and the four legs
// alternate in diagonal pairs. Use fewer shared geometries for distant herds.
export function grazer(scene: T.Scene, long: boolean) {
  const root = new T.Group(),
    trunk = new T.Group(),
    neck = new T.Group(),
    tail = new T.Group();
  scene.add(root);
  root.add(trunk);
  trunk.add(neck, tail);
  const sphere = new T.SphereGeometry(1, 12, 9),
    spike = new T.ConeGeometry(1, 2, 5);
  const hide = long ? 0x507e88 : 0x86543b,
    buff = 0xe5bf81;
  const materials = new Map<number, T.MeshStandardMaterial>();
  function part(
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
    point = false,
  ) {
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color }));
    const mesh = new T.Mesh(point ? spike : sphere, materials.get(color)!);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.x = tilt;
    parent.add(mesh);
    return mesh;
  }
  const plate = dorsalPlate();
  const hip = long ? 1.58 : 1.19;
  const torso = sculpt(trunk, hide, [
    [-1.52, 0.03, 0, 0],
    [-1.19, -0.04, 0.46, 0.47],
    [-0.75, -0.03, 0.68, 0.68],
    [-0.12, 0.045, 0.815, 0.81],
    [0.48, 0.108, 0.79, 0.81],
    [0.96, 0.08, 0.64, 0.59],
    [1.38, 0.05, 0.36, 0.31],
    [1.52, 0, 0, 0],
  ]);
  const gait = stride();
  part(trunk, buff, 0, -0.26, 0, 0.72, 0.55, 1.29);
  neck.position.set(0, 0, -1);
  tail.position.set(0, 0.05, 1.05);
  for (let i = 0; i < 9; i++) {
    const r = 0.47 - i * 0.048;
    part(tail, hide, 0, -i * 0.045, i * 0.34, r, r, 0.65, 0.13);
    if (!long && i > 0) {
      const h = 0.78 * Math.sin((i + 1) * 0.31);
      const shield = part(
        trunk,
        i % 2 ? 0xc54b26 : 0xea8534,
        (i % 2 ? 1 : -1) * 0.12,
        0.63 - 0.16 * Math.abs(i - 3),
        i * 0.35 - 1,
        0.1,
        h,
        0.28,
        0.16,
      );
      shield.geometry = plate;
      shield.rotation.z = i % 2 ? -0.12 : 0.12;
    }
  }
  for (let i = 0; i < 6; i++) {
    const f = i / 5;
    part(
      neck,
      hide,
      0,
      long ? f * 1.95 : -f * 0.36,
      -f * (long ? 1.45 : 1.1),
      0.43 - f * 0.23,
      long ? 0.58 : 0.3,
      0.41,
      long ? -0.55 : 0.25,
    );
  }
  const y = long ? 2.08 : -0.35,
    z = long ? -1.73 : -1.24;
  part(neck, hide, 0, y, z, 0.29, 0.29, 0.48);
  part(neck, buff, 0, y - 0.09, z - 0.28, 0.23, 0.16, 0.32);
  const jaw = new T.Group();
  neck.add(jaw);
  jaw.position.set(0, y - 0.17, z - 0.15);
  part(jaw, 0x472c20, 0, 0.013, -0.173, 0.208, 0.032, 0.275);
  part(jaw, buff, 0, -0.042, -0.173, 0.199, 0.088, 0.268);
  const legs: { limb: T.Group; phase: number }[] = [];
  for (const side of [-1, 1]) {
    part(neck, 0xe69c37, side * 0.264, y + 0.08, z - 0.1, 0.049, 0.054, 0.055);
    part(
      neck,
      0x151418,
      side * 0.299,
      y + 0.08,
      z - 0.106,
      0.019,
      0.039,
      0.024,
    );
    part(neck, 0xffefd2, side * 0.315, y + 0.1, z - 0.11, 0.008, 0.009, 0.008);
    part(
      neck,
      0x533928,
      side * 0.187,
      y + 0.003,
      z - 0.425,
      0.033,
      0.034,
      0.065,
    );
    part(neck, hide, side * 0.221, y + 0.146, z - 0.075, 0.079, 0.045, 0.159);
    if (!long)
      for (const j of [0, 1])
        part(
          tail,
          buff,
          side * 0.29,
          0.1,
          2.18 + j * 0.42,
          0.105,
          0.53,
          0.105,
          0.32,
          true,
        ).rotation.z = -side * 0.78;
    for (const end of [-1, 1]) {
      const limb = new T.Group();
      root.add(limb);
      limb.position.set(side * 0.49, hip, end * 0.83);
      part(limb, hide, 0, -hip * 0.31, 0, 0.31, hip * 0.53, 0.35);
      part(limb, hide, 0, -hip * 0.72, 0, 0.204, hip * 0.29, 0.226);
      part(limb, 0x51433a, 0, -hip + 0.1, -0.05, 0.23, 0.14, 0.29);
      for (const toe of [-1, 0, 1])
        part(
          limb,
          0xb29a74,
          0.115 * toe,
          -hip + 0.075,
          -0.282 + 0.044 * Math.abs(toe),
          0.067,
          0.062,
          0.091,
        );
      legs.push({ limb, phase: side * end });
    }
  }
  const skin = skinMaterial(),
    fused = fuse(root, skin);
  torso();
  plate.dispose();
  return {
    root,
    trunk,
    animate(
      t: number,
      running: boolean,
      grazing: boolean,
      distance?: number,
      bite = 0,
    ) {
      const { phase: a, amount } = gait(t, running, long ? 4.8 : 6, distance);
      trunk.rotation.z = 0.034 * amount * Math.sin(a);
      jaw.rotation.x =
        -0.29 * bite - (grazing ? 0.13 + 0.105 * Math.sin(t * 6) : 0.02);
      neck.rotation.y = 0.091 * Math.sin(t * 1.4);
      trunk.position.y = hip + 0.03 * Math.sin(running ? a * 2 : t);
      neck.rotation.x =
        (grazing ? (long ? -1.25 : -0.36) : 0) +
        0.04 * Math.sin(t * 2) -
        0.18 * bite;
      tail.rotation.y = 0.18 * Math.sin(running ? a : t);
      for (const { limb, phase } of legs) {
        limb.rotation.x = amount * 0.41 * phase * Math.sin(a);
        limb.position.y =
          hip * Math.cos(limb.rotation.x) +
          amount * 0.137 * Math.max(0, phase * Math.cos(a));
      }
    },
    dispose() {
      root.removeFromParent();
      materials.forEach((m) => m.dispose());
      fused.forEach((g) => g.dispose());
      skin.dispose();
      sphere.dispose();
      spike.dispose();
    },
  };
}
