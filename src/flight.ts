import * as T from "three";
import { river, ramp } from "./geo";

// A pair of long-tailed pterosaurs hunt along opposite reaches of the
// channel. Wide climbing turns alternate with low glides over the water.
export function flight(i: number, t: number, x: number, z: number) {
  const a = t * 0.32 + Math.PI * i + 0.7;
  const pz = -13 + 26 * Math.sin(a);
  const px = river(pz) + 5.7 * Math.cos(a);
  const near = ramp(12, 3, Math.hypot(px - x, pz - z));
  const turn = Math.sin(a) ** 4;
  const y = 3.3 + turn * 7 + 1.8 * near + 0.45 * Math.sin(t * 1.2 + i);
  return new T.Vector3(px, y, pz);
}

export function fliers(scene: T.Scene, mount = false) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.77,
  });
  const geometry = new T.BufferGeometry();
  const points: number[] = [],
    colors: number[] = [];
  type V = [number, number, number];
  const ink = new T.Color();
  function tri(a: V, b: V, c: V, color: number) {
    points.push(...a, ...b, ...c);
    ink.set(color);
    for (let j = 0; j < 3; j++) colors.push(ink.r, ink.g, ink.b);
  }
  // Local -Z is the snout. Tapered cross sections run to a diamond vane.
  const profile: V[] = [
    [-0.75, 0.038, 0.002],
    [-0.45, 0.095, 0.041],
    [-0.37, 0.1, 0.079],
    [-0.3, 0.067, 0.067],
    [-0.2, 0.017, 0.054],
    [-0.09, 0, 0.117],
    [0.09, 0, 0.108],
    [0.24, 0, 0.045],
    [0.96, 0.065, 0.009],
  ];
  for (let k = 1; k < profile.length; k++) {
    const point = (l: number, j: number): V => {
      const [z, y, r] = profile[l];
      const a = (j * Math.PI) / 5;
      return [r * Math.sin(a), y + r * Math.cos(a), z];
    };
    for (let j = 0; j < 10; j++) {
      const color =
        k === 1
          ? 0xbc6934
          : j >= 3 && j <= 6
            ? 0xead3a3
            : k === 2 && (j === 2 || j === 7)
              ? 0x1a1813
              : 0x493729;
      tri(point(k - 1, j), point(k, j), point(k - 1, j + 1), color);
      tri(point(k, j), point(k, j + 1), point(k - 1, j + 1), color);
    }
  }
  for (const s of [-1, 1])
    tri([0, 0.06, 0.83], [0, 0.058 + 0.1 * s, 0.98], [0, 0.07, 1.13], 0xbc6934);
  const wingStart = points.length / 3;
  for (const s of [-1, 1]) {
    // Shoulder, elbow, wrist and elongated fourth finger. Camber falls
    // away toward the tips and the leading edge stays darker.
    const wing: V[] = [
      [0.045, -0.14, 0.24],
      [0.29, -0.06, 0.21],
      [0.51, -0.21, 0.13],
      [0.84, -0.11, 0.16],
      [1.12, 0.02, 0.19],
      [1.4, 0.235, 0.24],
    ];
    const point = (k: number, f: number): V => {
      const [x, a, b] = wing[k];
      return [
        s * x,
        0.07 * Math.sin(Math.PI * f) * (1 - x / 1.4),
        a + (b - a) * f,
      ];
    };
    for (let k = 1; k < wing.length; k++)
      for (const [a, b] of [
        [0, 0.12],
        [0.12, 0.58],
        [0.58, 1],
      ]) {
        const tint =
          a === 0 || k === 5 ? 0x42372e : k === 4 ? 0x965133 : 0xcd8548;
        tri(point(k - 1, a), point(k, a), point(k, b), tint);
        tri(point(k, b), point(k - 1, b), point(k - 1, a), tint);
      }
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const meshes: T.Mesh[] = [];
  let air: import("./soaring").Air | undefined;
  const pair = (mount ? [0] : [0, 1]).map((i) => {
    const g = geometry.clone();
    const pos = new T.Float32BufferAttribute(points, 3).setUsage(
      T.DynamicDrawUsage,
    );
    g.setAttribute("position", pos);
    const mesh = new T.Mesh(g, material);
    mesh.scale.setScalar(1 - i * 0.16);
    mesh.castShadow = true;
    scene.add(mesh);
    meshes.push(mesh);
    return (t: number, x: number, z: number) => {
      const p = flight(i, t, x, z);
      mesh.visible = Math.hypot(x - p.x, z - p.z) < 115;
      if (!mesh.visible && !mount) return;
      const a = flight(i, t - 0.06, x, z),
        b = flight(i, t + 0.06, x, z);
      const tangent = b.clone().sub(a);
      mesh.position.copy(p);
      mesh.rotation.set(
        Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z)),
        Math.atan2(-tangent.x, -tangent.z),
        -0.87 * Math.sin(t * 0.32 + Math.PI * i + 0.7) ** 4,
        "YXZ",
      );
      const power = ramp(-1, 2, tangent.y / 0.12);
      for (let j = wingStart; j < pos.count; j++) {
        const r = Math.abs(points[3 * j]);
        const beat = air?.wing ?? 13 * t + i;
        const effort = air?.effort ?? (mount ? 0.12 : power);
        const bend = Math.max(0, r - 0.52);
        const angle =
          0.12 +
          (0.045 + 0.59 * effort) * Math.sin(beat - 0.65 * r) +
          bend * (0.11 - 0.27 * effort * Math.cos(beat - 0.9 * r)) +
          (air?.bank ?? 0) * Math.sign(points[3 * j]) * 0.09;
        const edge = points[3 * j + 2];
        const fold =
          (air?.landing ? 0.21 : 0) +
          0.12 * effort * Math.max(0, -Math.sin(beat));
        pos.setZ(j, edge + bend * (fold + effort * 0.14 * Math.cos(beat)));
        pos.setXY(
          j,
          points[3 * j] * Math.cos(angle),
          points[3 * j + 1] +
            r * Math.sin(angle) -
            0.085 * r * edge * (1 + 0.5 * Math.sin(beat - r)),
        );
      }
      g.computeVertexNormals();
      g.computeBoundingSphere();
    };
  });
  return {
    mesh: meshes[0],
    update(t: number, x: number, z: number, state?: import("./soaring").Air) {
      air = state;
      pair.forEach((fn) => fn(t, x, z));
    },
    dispose() {
      for (const m of meshes) {
        m.removeFromParent();
        m.geometry.dispose();
      }
      geometry.dispose();
      material.dispose();
    },
  };
}
