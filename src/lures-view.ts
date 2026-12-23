// Thrown bottles, radios on the ground and the lights of a car alarm.
import * as T from "three";
import { parts } from "./parts";
import type { Lure, Thrown } from "./senses";

export function luresView(scene: T.Scene) {
  const make = (kind: Thrown["kind"]) => {
    const root = new T.Group(),
      { box, finish } = parts(root);
    if (kind === "bottle") {
      box(0, 0, 0, 0.075, 0.17, 0.075, 0x3c6b3a);
      box(0, 0.13, 0, 0.032, 0.1, 0.032, 0x3c6b3a);
    } else {
      box(0, 0.12, 0, 0.36, 0.22, 0.12, 0x9c2f28);
      box(-0.09, 0.11, 0.065, 0.13, 0.13, 0.02, 0x17191a);
      box(0.09, 0.15, 0.065, 0.13, 0.05, 0.02, 0xe0d9b8);
      box(0, 0.26, 0, 0.3, 0.025, 0.03, 0x17191a);
      box(0.15, 0.38, -0.03, 0.012, 0.32, 0.012, 0xb9b3a2, 0, 0, -0.3);
    }
    finish().castShadow = true;
    root.visible = false;
    scene.add(root);
    return root;
  };
  const bottles = [0, 1, 2, 3].map(() => make("bottle")),
    radios = [0, 1, 2].map(() => make("radio"));
  const shards = new T.InstancedMesh(
    new T.TetrahedronGeometry(0.05),
    new T.MeshStandardMaterial({ color: 0x4f8a4c, roughness: 0.25 }),
    48,
  );
  shards.frustumCulled = false;
  shards.count = 0;
  scene.add(shards);
  const lamp = new T.MeshBasicMaterial({ color: 0xffa22e }),
    blink = Array.from({ length: 8 }, () => {
      const m = new T.Mesh(new T.BoxGeometry(0.22, 0.12, 0.12), lamp);
      m.visible = false;
      scene.add(m);
      return m;
    });
  const at = new T.Object3D();
  return (
    thrown: Thrown[],
    lures: Lure[],
    alarms: Map<{ x: number; y: number; z: number; yaw: number }, number>,
    clock: number,
  ) => {
    for (const m of [...bottles, ...radios, ...blink]) m.visible = false;
    let b = 0,
      r = 0,
      n = 0;
    for (const a of thrown) {
      const m = a.kind === "bottle" ? bottles[b++] : radios[r++];
      if (!m) continue;
      m.visible = true;
      m.position.set(a.x, a.y, a.z);
      m.rotation.set(clock * 9, clock * 4, 0);
    }
    for (const l of lures) {
      if (l.kind === "radio" && radios[r]) {
        const m = radios[r++];
        m.visible = true;
        m.position.set(l.x, l.y + 0.012 * Math.abs(Math.sin(clock * 9)), l.z);
        m.rotation.set(0, l.x * 3, 0);
      }
      if (l.kind === "bottle")
        for (let i = 0; i < 12 && n < 48; i++) {
          const a = i * 2.4,
            d = 0.12 + ((i * 0.37) % 1) * 0.6;
          at.position.set(
            l.x + Math.sin(a) * d,
            l.y + 0.02,
            l.z + Math.cos(a) * d,
          );
          at.rotation.set(a, a * 2, 0);
          at.updateMatrix();
          shards.setMatrixAt(n++, at.matrix);
        }
    }
    shards.count = n;
    if (n) shards.instanceMatrix.needsUpdate = true;
    let k = 0;
    if (Math.sin(clock * 11) > 0)
      for (const a of alarms.keys())
        for (const [sx, sz] of [
          [-0.75, -2.2],
          [0.75, -2.2],
          [-0.75, 2.2],
          [0.75, 2.2],
        ]) {
          const m = blink[k++];
          if (!m) break;
          m.visible = true;
          m.position.set(
            a.x + sx * Math.cos(a.yaw) + sz * Math.sin(a.yaw),
            a.y + 0.72,
            a.z - sx * Math.sin(a.yaw) + sz * Math.cos(a.yaw),
          );
          m.rotation.y = a.yaw;
        }
  };
}
