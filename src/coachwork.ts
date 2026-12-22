import * as T from "three";
import { surface } from "./texel";
const rubber = surface("radial tread", 512, 128, (u, v, n) => {
  const x = Math.abs(v - 0.5) * 2;
  const cut =
    Math.abs(x - 0.145) < 0.018 ||
    Math.abs(x - 0.325) < 0.018 ||
    (u * 48 + x * 0.88) % 1 < 0.165;
  const value =
    x > 0.81
      ? 104 + n * 17
      : x > 0.5
        ? 42 + n * 7 + 12 * Math.cos(x * 105)
        : cut
          ? 16 + n * 6
          : 52 + 13 * n;
  return [value, value + 1, value + 3];
});
export const finishMap = surface("metallic enamel", 128, 128, (u, v, n) => {
  const flake = 226 + n * 29 - 7 * Math.cos(2 * Math.PI * v);
  return [flake, flake, flake];
});
// Revolve bead, sidewall, shoulder and tread around each axle. UVs follow the profile.
export function radial(radius: number, width: number, bike: boolean) {
  const profile = [
    [0, -0.9],
    [0.69, -0.9],
    [0.74, -1],
    [0.89, -1],
    [bike ? 0.975 : 0.995, -0.66],
    [1, 0],
    [bike ? 0.975 : 0.995, 0.66],
    [0.89, 1],
    [0.74, 1],
    [0.69, 0.9],
    [0, 0.9],
  ];
  const geometry = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r * radius, (y * width) / 2)),
    24,
  );
  const material = new T.MeshStandardMaterial({
    map: rubber,
    bumpMap: rubber,
    bumpScale: 0.008,
    roughness: 0.84,
  });
  const tire = new T.Mesh(geometry, material);
  tire.name = "Radial";
  return tire;
}
// Give the nose a fall towards the grille and the cabin a raked windscreen.
export function contour(mesh: T.Mesh, suv: boolean, glass: boolean) {
  const g = mesh.geometry;
  g.computeBoundingBox();
  const { x: w, y: h, z: d } = g.boundingBox!.getSize(new T.Vector3());
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      top = y / h + 0.5,
      side = (2 * x) / w,
      front = 0.5 - z / d;
    if (glass) {
      p.setXYZ(
        i,
        x * (1 - 0.09 * top),
        y,
        z +
          top *
            (front * (suv ? 0.29 : 0.49) - (1 - front) * (suv ? 0.07 : 0.32)),
      );
    } else {
      const fall = (suv ? 0.095 : 0.156) * front ** 2;
      const ridge = 0.047 * Math.exp(-(((Math.abs(side) - 0.72) / 0.16) ** 2));
      p.setXYZ(
        i,
        x * (1 - 0.065 * front ** 3),
        y + top * (ridge - fall),
        z + 0.075 * side ** 2 * front,
      );
    }
  }
  // RoundedBoxGeometry has split UV islands. Transform its smooth normals
  // with the deformed surface instead of introducing flat edges at each bevel.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(n, i);
    if (glass) v.y -= ((v.z * (suv ? 0.29 : 0.49)) / h) * (0.5 - p.getZ(i) / d);
    else v.z -= (v.y * (suv ? 0.19 : 0.312) * (0.5 - p.getZ(i) / d)) / d;
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeBoundingBox();
}
