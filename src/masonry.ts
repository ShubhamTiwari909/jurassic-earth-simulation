import * as T from "three";
import { surface } from "./texel";

// One metre per repeat. Keep the bedding horizontal even on tall podiums.
export function ashlar() {
  const map = surface("honed travertine", 256, 256, (u, v, n) => {
    const row = Math.floor(v * 4);
    const x = (u * 2 + row * 0.5) % 1,
      y = (v * 4) % 1;
    const seam = Math.min(x, 1 - x, (1 - y) * 0.5, y * 0.5);
    const vein =
      2 *
      Math.PI *
      (v * 21 + Math.sin(u * 6.283) * 0.32 + Math.cos(u * 25.133) * 0.09);
    const pores = n < 0.04 ? 47 : 0;
    const stone =
      201 +
      18 * n +
      12 * Math.sin(vein) +
      7 * Math.cos(vein * 2) +
      9 * Math.sin(row * 13 + (Math.floor(u * 2 + row * 0.5) % 2) * 5) -
      pores;
    const c = seam < 0.009 ? 107 : seam < 0.017 ? 249 : stone;
    return [c + 9, c + 4, c - 5];
  });
  const mat = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.009,
    roughness: 0.81,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <uv_vertex>",
      `
 #include <uv_vertex>
 vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec2 metres=abs(normal.y)>.5?span.xz:vec2(abs(normal.x)>.5?span.z:span.x,span.y);
 vMapUv=uv*metres;
 vBumpMapUv=vMapUv;
 `,
    );
  };
  mat.addEventListener("dispose", () => map.dispose());
  return mat;
}
// Recesses are cut inward to preserve the authored street clearances.
export function pier() {
  const g = new T.BoxGeometry(1, 1, 1, 24, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setZ(i, z * (1 - 0.096 * Math.sin(6 * Math.PI * x) ** 2));
  }
  g.computeVertexNormals();
  return g;
}

export function valance() {
  const g = new T.BoxGeometry(1, 1, 1, 12, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 0) p.setY(i, -0.25 - 0.25 * Math.cos(Math.PI * p.getX(i)));
  }
  g.computeVertexNormals();
  const map = surface("dyed canvas", 128, 64, (u, v, n) => {
    const value =
      222 +
      n * 16 +
      9 * Math.cos(u * Math.PI * 64) +
      8 * Math.cos(v * Math.PI * 32) -
      35 * (v < 0.065 || u < 0.04 || u > 0.96 ? 1 : 0);
    return [value, value, value];
  });
  const material = new T.MeshStandardMaterial({ map, roughness: 0.95 });
  material.addEventListener("dispose", () => map.dispose());
  return [g, material] as [T.BufferGeometry, T.Material];
}
