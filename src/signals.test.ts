import { expect, test } from "vitest";
import * as T from "three";
import { signals } from "./signals";

function poles(x: number, z: number) {
  const scene = new T.Scene(),
    lights = signals(scene),
    found: string[] = [];
  lights.update(x, z, 0);
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!(o instanceof T.InstancedMesh)) return;
    const m = new T.Matrix4(),
      p = new T.Vector3();
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      if (!m.determinant()) continue;
      p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
      found.push(
        [Math.round(p.x / 100) * 100, Math.round(p.z / 100) * 100].join(),
      );
    }
  });
  return new Set(found);
}

test("junctions have signals but the conservatory does not", () => {
  for (const [x, z] of [
    [0, 0],
    [100, 0],
    [-100, 100],
  ]) {
    const seen = poles(x, z);
    expect(seen.has("0,0")).toBe(false);
    expect(seen.size).toBe(8);
  }
  expect(poles(300, 200).size).toBe(9);
});

test("signals return after leaving the conservatory", () => {
  const scene = new T.Scene(),
    lights = signals(scene);
  lights.update(0, 0, 0);
  lights.update(500, 500, 0);
  scene.traverse((o) => {
    if (!(o instanceof T.InstancedMesh)) return;
    const m = new T.Matrix4();
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      expect(m.determinant()).toBeGreaterThan(0);
    }
  });
});
