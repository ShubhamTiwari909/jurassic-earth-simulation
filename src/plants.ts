// Instanced plants shared by the fern clearing and the far shore.
import * as T from "three";

export type Plant = {
  x: number;
  y: number;
  z: number;
  s: [number, number, number];
  yaw: number;
  tilt?: number;
  color: number;
};
export const greens = [0x3f6b2c, 0x55803a, 0x2f5a34, 0x6b8d3c];
const o = new T.Object3D(),
  color = new T.Color();
// Split by region so distant thickets are culled.
export function scatter(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  list: Plant[],
  size = 110,
) {
  const cells = new Map<string, Plant[]>(),
    made: T.InstancedMesh[] = [];
  for (const a of list) {
    const key = [Math.floor(a.x / size), Math.floor(a.z / size)].join(),
      cell = cells.get(key);
    if (cell) cell.push(a);
    else cells.set(key, [a]);
  }
  for (const group of cells.values()) {
    const mesh = new T.InstancedMesh(geometry, material, group.length);
    group.forEach((a, i) => {
      o.position.set(a.x, a.y, a.z);
      o.rotation.set(a.tilt ?? 0, a.yaw, 0, "YXZ");
      o.scale.set(...a.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, color.setHex(a.color));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
    made.push(mesh);
  }
  return made;
}
// A fern is eight arching two-segment fronds in one mesh.
export function fern() {
  const g = new T.BufferGeometry(),
    at: number[] = [];
  for (let k = 0; k < 8; k++) {
    const c = Math.cos(k * 0.785),
      s = Math.sin(k * 0.785);
    const p = (r: number, y: number, w: number) => [
      r * c - w * s,
      y,
      r * s + w * c,
    ];
    const [a, m1, m2, e] = [
      p(0.05, 0.05, 0),
      p(0.55, 0.52, 0.13),
      p(0.55, 0.52, -0.13),
      p(1.1, 0.3, 0),
    ];
    at.push(...a, ...m2, ...m1, ...m1, ...m2, ...e);
  }
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  return g;
}
