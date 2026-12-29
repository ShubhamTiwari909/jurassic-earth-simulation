// People inside cars, as simple figures behind the glass. All of them together
// take two draw calls.
import * as T from "three";
import { mesher, satin } from "./bodywork";
import { sit } from "./garage";

const most = 48,
  shirts = [0x2f4a63, 0x7a3b36, 0xd8d2c4, 0x3d4a3a, 0x222429, 0x8a6d3f],
  faces = [0xe0ab86, 0xb67c58, 0x8a5a3c, 0xf0c6a4, 0x6a4630];
// Two motorcycles and the bus have their own riders, or none that show.
const closed = [0, 1, 5, 6, 7, 8],
  rows = [1, 7, 8];
// Seats count from the driver: beside, behind the driver, behind the guest.
export function seat(model: number, n: number) {
  if (!closed.includes(model) || n > (rows.includes(model) ? 3 : 1)) return;
  const back = n > 1;
  return {
    x: (n % 2 ? 1 : -1) * (back ? 0.36 : 0.4),
    // The height of the eyes.
    y: model === 1 ? 1.52 : model === 6 ? 1.02 : 1.255,
    z: (back ? 1.22 : 0.42) + sit(model) - 0.1,
  };
}
export function sitters(scene: T.Scene) {
  const cloth = mesher(),
    skin = mesher();
  // The origin lies between the eyes.
  cloth.add(new T.CapsuleGeometry(0.165, 0.26, 3, 10), 0xffffff, [0, -0.43, 0]);
  for (const s of [-1, 1]) {
    cloth.add(
      new T.CapsuleGeometry(0.05, 0.3, 2, 6),
      0xffffff,
      [s * 0.2, -0.38, -0.14],
      [0.95, 0, 0],
    );
    skin.add(new T.SphereGeometry(0.045, 6, 5), 0xffffff, [
      s * 0.18,
      -0.27,
      -0.31,
    ]);
  }
  skin.add(new T.SphereGeometry(0.105, 12, 10), 0xffffff, [0, 0, 0]);
  skin.add(
    new T.CylinderGeometry(0.045, 0.05, 0.12, 8),
    0xe6e6e6,
    [0, -0.13, 0.01],
  );
  // Hair takes on a dark shade of the face.
  skin.add(
    new T.SphereGeometry(0.114, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    0x2a2320,
    [0, 0.012, 0.018],
    [0.35, 0, 0],
  );
  const parts = [cloth, skin].map((m) => {
      const { geometry, material } = m.finish(satin()),
        mesh = new T.InstancedMesh(geometry, material, most);
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
      return mesh;
    }),
    place = new T.Matrix4(),
    ink = new T.Color();
  let n = 0;
  return {
    clear() {
      n = 0;
    },
    add(body: T.Object3D, model: number, i: number, id: number) {
      const at = seat(model, i);
      if (!at || n >= most) return;
      body.updateWorldMatrix(true, false);
      place.makeTranslation(at.x, at.y, at.z).premultiply(body.matrixWorld);
      const k = Math.abs(Math.floor(id));
      parts.forEach((m, j) => {
        m.setMatrixAt(n, place);
        m.setColorAt(
          n,
          ink.setHex(
            j ? faces[(k * 3) % faces.length] : shirts[k % shirts.length],
          ),
        );
      });
      n++;
    },
    show() {
      for (const m of parts) {
        m.count = n;
        m.visible = n > 0;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    },
  };
}
