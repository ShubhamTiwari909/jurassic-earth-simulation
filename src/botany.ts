import * as T from "three";
import { surface } from "./texel";
export function frond() {
  const map = surface("pinnate leaf", 128, 256, (u, v, n) => {
    const d = Math.abs(2 * u - 1);
    const phase =
      (v * 27 - d * (0.72 + 0.37 * v) + 0.08 * Math.sin(v * 42)) % 1;
    const rib = d < 0.064;
    const light = rib ? 249 : 172 + 43 * Math.cos(phase * 4) + 25 * n + 14 * v;
    return [
      light,
      light + 9,
      light - 14,
      rib || phase > 0.06 + d * 0.14 ? 255 : 0,
    ];
  });
  const m = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.35,
    roughness: 0.78,
  });
  m.addEventListener("dispose", () => map.dispose());
  return m;
}
export function palmStem() {
  const g = new T.CylinderGeometry(0.33, 0.5, 1, 10, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5;
    p.setX(
      i,
      p.getX(i) * (1 - 0.065 * Math.cos(18 * Math.PI * t)) +
        0.26 * Math.sin(Math.PI * t),
    );
  }
  g.computeVertexNormals();
  const map = surface("leaf scars", 128, 256, (u, v, n) => {
    const ring =
      (v * 21 +
        0.12 * Math.cos(2 * Math.PI * u) +
        0.05 * Math.sin(25.13 * u) +
        1) %
      1;
    const shade =
      ring < 0.095
        ? 92
        : ring < 0.19
          ? 249
          : 182 + 44 * n + 16 * Math.sin(u * 176);
    return [shade + 8, shade, shade - 7];
  });
  const mat = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.015,
  });
  mat.addEventListener("dispose", () => map.dispose());
  return [g, mat] as [T.BufferGeometry, T.Material];
}
