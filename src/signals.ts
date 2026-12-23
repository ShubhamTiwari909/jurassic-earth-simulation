import * as T from "three";
import { parts } from "./parts";
import { signal } from "./fleet";

// The conservatory stands on the central crossing, where no traffic runs.
export const signalled = (x: number, z: number) => x !== 0 || z !== 0;
const hidden = new T.Matrix4().makeScale(0, 0, 0);

export function signals(
  scene: T.Scene,
  // Junctions that a mode has built over.
  gone: (x: number, z: number) => boolean = () => false,
) {
  const root = new T.Group();
  scene.add(root);
  // Every batch lists its parts junction by junction, in this order.
  const junctions: [number, number][] = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) junctions.push([i * 100, j * 100]);
  const poles = parts(root);
  const batches: { mesh: T.InstancedMesh; home: T.Matrix4[] }[] = [];
  function track(mesh: T.InstancedMesh) {
    const home = Array.from({ length: mesh.count }, (_, i) => {
      const m = new T.Matrix4();
      mesh.getMatrixAt(i, m);
      return m;
    });
    batches.push({ mesh, home });
    return mesh;
  }
  const layers = [true, false].map(() => [
    parts(root, true),
    parts(root, true),
    parts(root, true),
  ]);
  for (const [cx, cz] of junctions)
    for (const vertical of [true, false])
      for (const sign of [-1, 1]) {
        const x = cx + sign * (vertical ? -8.4 : 8.4),
          z = cz + 8.4 * sign;
        poles.box(x, 2.5, z, 0.16, 5, 0.16, 0x364146);
        poles.box(
          x,
          4.5,
          z,
          vertical ? 0.64 : 0.44,
          1.72,
          vertical ? 0.44 : 0.64,
          0x171f23,
        );
        layers[vertical ? 0 : 1].forEach((l, k) =>
          l.box(
            x - (vertical ? 0 : 0.24 * sign),
            5 - 0.5 * k,
            z - (vertical ? 0.24 * sign : 0),
            vertical ? 0.39 : 0.08,
            0.39,
            vertical ? 0.08 : 0.39,
            [0xff3021, 0xffad10, 0x15ff85][k],
          ),
        );
      }
  const lamps = layers.map((group) => group.map((l) => track(l.finish())));
  track(poles.finish());
  let anchor = "";
  return {
    root,
    update(x: number, z: number, t: number) {
      const X = Math.round(x / 100) * 100,
        Z = Math.round(z / 100) * 100;
      root.position.set(X, 0, Z);
      if (anchor !== (anchor = [X, Z].join()))
        for (const { mesh, home } of batches) {
          const each = home.length / junctions.length;
          home.forEach((m, i) => {
            const [a, b] = junctions[Math.floor(i / each)];
            mesh.setMatrixAt(
              i,
              signalled(X + a, Z + b) && !gone(X + a, Z + b) ? m : hidden,
            );
          });
          mesh.instanceMatrix.needsUpdate = true;
        }
      lamps.forEach((group, i) =>
        group.forEach(
          (m, k) =>
            (m.visible = signal(t, i === 0) === ["red", "amber", "green"][k]),
        ),
      );
    },
  };
}
