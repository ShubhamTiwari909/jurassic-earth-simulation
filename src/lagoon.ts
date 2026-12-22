import { model } from "./assets";
import * as T from "three";
import { river, height } from "./geo";
import type { Pose } from "./navigation";
export const bank = [river(-300) - 13, -300] as const;
export function dive(p: Pose) {
  if (p.depth !== undefined)
    return {
      label: "Surface at bank",
      run() {
        delete p.depth;
        p.x = bank[0];
        p.z = bank[1];
        p.pitch = 0;
      },
    };
  if (Math.hypot(p.x - bank[0], p.z - bank[1]) < 7)
    return {
      label: "Dive into Blue Reach",
      run() {
        p.x = river(-300);
        p.z = -300;
        p.depth = 4;
        p.pitch = 0;
        p.yaw = 0;
      },
    };
}
export function swim(p: Pose, dx: number, dz: number, dt: number) {
  const z = Math.max(-351, Math.min(-249, p.z + dz));
  p.z = z;
  p.x = Math.max(river(z) - 4, Math.min(river(z) + 4, p.x + dx));
  p.depth = Math.max(
    1,
    Math.min(
      -height("earth", p.x, p.z) - 1,
      p.depth! - Math.sin(p.pitch) * dt * 4,
    ),
  );
}
export function lagoon(scene: T.Scene) {
  const group = new T.Group();
  scene.add(group);
  const geo = new T.SphereGeometry(1, 14, 10);
  const mats = [0x296975, 0x9cd2c3, 0xf9b445, 0x082b35, 0x74b342].map(
    (color) => new T.MeshStandardMaterial({ color }),
  );
  function oval(
    parent: T.Object3D,
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const o = new T.Mesh(geo, mats[i]);
    parent.add(o);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  let requested = false,
    disposed = false;
  const animals = Array.from({ length: 28 }, (_, i) => {
    const body = new T.Group();
    group.add(body);
    const large = i < 3;
    oval(body, large ? 0 : 2, 0, 0, 0, 0.47, 0.43, 1.5);
    oval(body, 1, 0, -0.17, 0, 0.39, 0.33, 1.29);
    oval(body, 0, 0, 0.02, -1.45, 0.25, 0.22, 0.81);
    oval(body, 0, 0, 0.44, 0.22, 0.065, 0.42, 0.32).rotation.x = 0.45;
    const tail = oval(body, 0, 0, 0, 1.52, 0.11, 0.59, 0.33);
    const fins = [-1, 1].map((s) => {
      oval(body, 3, s * 0.22, 0.08, -1.37, 0.072, 0.08, 0.105);
      const fin = oval(body, 0, s * 0.56, -0.17, -0.28, 0.54, 0.065, 0.24);
      fin.rotation.y = -s * 0.52;
      return fin;
    });
    body.scale.setScalar(large ? 1.22 : 0.13);
    return { body, tail, fins };
  });
  const grass = new T.InstancedMesh(geo, mats[4], 170),
    helper = new T.Object3D();
  for (let i = 0; i < 170; i++) {
    const z = -353 + i * 0.63,
      x = river(z) + (i % 2 ? 1 : -1) * (3 + 2 * Math.sin(i * 33));
    helper.position.set(x, height("earth", x, z) + 0.5, z);
    helper.scale.set(0.1, 1 + 0.54 * Math.cos(i), 0.19);
    helper.rotation.z = Math.sin(i) * 0.3;
    helper.updateMatrix();
    grass.setMatrixAt(i, helper.matrix);
  }
  group.add(grass);
  const light = new T.PointLight(0x95f4ff, 65, 22);
  group.add(light);
  return {
    update(p: Pose) {
      group.visible = p.depth !== undefined;
      if (!group.visible) return;
      if (!requested) {
        requested = true;
        model("reef")
          .then(({ root }) => {
            if (disposed) return;
            const box = new T.Box3().setFromObject(root);
            root.position.sub(box.getCenter(new T.Vector3()));
            for (const { body } of animals.slice(3)) {
              body.clear();
              const pivot = new T.Group();
              pivot.add(root.clone());
              pivot.scale.setScalar(4 / box.getSize(new T.Vector3()).z);
              body.add(pivot);
            }
          })
          .catch(() => console.warn("Using simple fish"));
      }
      light.position.set(p.x, -1, p.z);
      if (scene.fog instanceof T.FogExp2) {
        scene.fog.color.setHex(0x155261);
        scene.fog.density = 0.074;
      }
      animals.forEach(({ body, tail, fins }, i) => {
        const t = p.time * (i < 3 ? 0.16 : 0.31) + i * 2.09;
        const z =
          -300 +
          (i < 3 ? 21 : 12) * Math.sin(t) +
          (i < 3 ? 0 : 8 * Math.sin(i));
        const x = river(z) + 2.7 * Math.cos(t);
        const dz = Math.cos(t) * (i < 3 ? 21 : 12),
          dx = (river(z + 0.1) - river(z - 0.1)) * 5 * dz - 2.7 * Math.sin(t);
        body.position.set(x, -4.5 + 1.8 * Math.sin(t * 2 + i), z);
        body.rotation.y =
          Math.atan2(-dx, -dz) + (i >= 3 ? 0.13 * Math.sin(p.time * 6 + i) : 0);
        tail.rotation.y = 0.65 * Math.sin(p.time * 5 + i);
        fins.forEach(
          (f, j) =>
            (f.rotation.z = (j ? 1 : -1) * 0.3 * Math.sin(p.time * 3 + i)),
        );
      });
    },
    dispose() {
      disposed = true;
      group.removeFromParent();
      grass.dispose();
      geo.dispose();
      mats.forEach((m) => m.dispose());
    },
  };
}
