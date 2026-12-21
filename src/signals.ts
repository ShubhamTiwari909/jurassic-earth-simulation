import * as T from "three";
import { parts } from "./parts";
import { signal } from "./fleet";
export function signals(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const poles = parts(root);
  const lamps: T.InstancedMesh[][] = [];
  for (const vertical of [true, false]) {
    const layers = [parts(root, true), parts(root, true), parts(root, true)];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const sign of [-1, 1]) {
          const x = i * 100 + sign * (vertical ? -8.4 : 8.4),
            z = j * 100 + 8.4 * sign;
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
          layers.forEach((l, k) =>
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
    lamps.push(layers.map((l) => l.finish()));
  }
  poles.finish();
  return {
    root,
    update(x: number, z: number, t: number) {
      root.position.set(
        Math.round(x / 100) * 100,
        0,
        Math.round(z / 100) * 100,
      );
      lamps.forEach((group, i) =>
        group.forEach(
          (m, k) =>
            (m.visible = signal(t, i === 0) === ["red", "amber", "green"][k]),
        ),
      );
    },
  };
}
