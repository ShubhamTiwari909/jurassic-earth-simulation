import * as T from "three";
import { noise } from "./geo";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Collapse the painted parts under each joint into one vertex-coloured mesh.
// Joints stay separate groups, so animation is unchanged while an animal of
// forty small meshes becomes one draw call per moving part.
// Metres covered by one repeat of the scale pattern.
const scale = 1.6;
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
      const at = g.attributes.position,
        facing = g.attributes.normal,
        uv = g.attributes.uv;
      const { r, g: green, b } = m.material.color,
        n = g.attributes.position.count,
        colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const x = at.getX(i),
          y = at.getY(i),
          z = at.getZ(i),
          up = facing.getY(i);
        // Project the scales from the closest side, then mottle the coat and
        // darken the back as on a living animal.
        const side = Math.abs(facing.getX(i)),
          end = Math.abs(facing.getZ(i));
        if (side >= end && side >= Math.abs(up))
          uv.setXY(i, z / scale, y / scale);
        else if (end >= Math.abs(up)) uv.setXY(i, x / scale, y / scale);
        else uv.setXY(i, x / scale, z / scale);
        const coat =
          (0.86 + 0.34 * noise(x * 3.1 + y * 1.7 + 40, z * 2.3 + y + 40)) *
          (1.04 - 0.24 * Math.max(0, up));
        colors.set([r * coat, green * coat, b * coat], i * 3);
      }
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
