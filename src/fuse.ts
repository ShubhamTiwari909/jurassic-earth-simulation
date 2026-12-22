import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Collapse the painted parts under each joint into one vertex-coloured mesh.
// Joints stay separate groups, so animation is unchanged while an animal of
// forty small meshes becomes one draw call per moving part.
export function fuse(root: T.Object3D, material: T.Material) {
  const made: T.BufferGeometry[] = [];
  const joints: T.Object3D[] = [];
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) joints.push(o);
  });
  for (const joint of joints) {
    const parts = joint.children.filter(
      (o): o is T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> =>
        o instanceof T.Mesh && !o.children.length,
    );
    if (!parts.length) continue;
    const geometries = parts.map((m) => {
      m.updateMatrix();
      const g = (
        m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      ).applyMatrix4(m.matrix);
      const { r, g: green, b } = m.material.color,
        n = g.attributes.position.count,
        colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) colors.set([r, green, b], i * 3);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      return g;
    });
    const merged = mergeGeometries(geometries)!;
    geometries.forEach((g) => g.dispose());
    parts.forEach((m) => m.removeFromParent());
    const mesh = new T.Mesh(merged, material);
    mesh.castShadow = mesh.receiveShadow = true;
    joint.add(mesh);
    made.push(merged);
  }
  return made;
}
