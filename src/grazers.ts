import * as T from "three";
import { fuse } from "./fuse";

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
  const hip = long ? 1.58 : 1.19;
  part(trunk, hide, 0, 0, 0, 0.8, 0.8, 1.53);
  part(trunk, buff, 0, -0.26, 0, 0.72, 0.55, 1.29);
  neck.position.set(0, 0, -1);
  tail.position.set(0, 0.05, 1.05);
  for (let i = 0; i < 9; i++) {
    const r = 0.47 - i * 0.048;
    part(tail, hide, 0, -i * 0.045, i * 0.34, r, r, 0.65, 0.13);
    if (!long && i > 2) {
      const h = 0.72 * Math.sin((i + 1) * 0.31);
      part(
        trunk,
        i % 2 ? 0xc54b26 : 0xea8534,
        (i % 2 ? 1 : -1) * 0.12,
        0.63 - 0.16 * Math.abs(i - 3),
        i * 0.35 - 1,
        0.1,
        h,
        0.28,
        0.16,
      ).rotation.z = i % 2 ? -0.12 : 0.12;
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
  const legs: { limb: T.Group; phase: number }[] = [];
  for (const side of [-1, 1]) {
    part(neck, 0x151418, side * 0.26, y + 0.08, z - 0.1, 0.045, 0.05, 0.047);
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
      legs.push({ limb, phase: side * end });
    }
  }
  const skin = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
    }),
    fused = fuse(root, skin);
  return {
    root,
    trunk,
    animate(t: number, running: boolean, grazing: boolean) {
      const a = t * (long ? 4 : 5);
      trunk.position.y = hip + 0.03 * Math.sin(running ? a * 2 : t);
      neck.rotation.x =
        (grazing ? (long ? -1.25 : -0.36) : 0) + 0.04 * Math.sin(t * 2);
      tail.rotation.y = 0.18 * Math.sin(running ? a : t);
      for (const { limb, phase } of legs)
        limb.rotation.x = running ? 0.41 * phase * Math.sin(a) : 0;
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
