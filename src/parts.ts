import * as T from "three";
// Batch static painted components into one draw call per moving assembly.
export function parts(parent: T.Object3D, unlit = false) {
  const matrices: T.Matrix4[] = [],
    colors: T.Color[] = [];
  const part = new T.Object3D();
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    tilt = 0,
    roll = 0,
    yaw = 0,
  ) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(tilt, yaw, roll);
    part.updateMatrix();
    matrices.push(part.matrix.clone());
    colors.push(new T.Color(color));
  }
  function finish() {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      unlit
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({ roughness: 0.8 }),
      matrices.length,
    );
    matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, colors[i]);
    });
    parent.add(mesh);
    return mesh;
  }
  return { box, finish };
}
