import * as T from "three";
import { height, river } from "./geo";
import type { World } from "./types";

// Profiles run along the spine. Each ring carries its center and two radii.
type Ring = [number, number, number, number, number];
const tau = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const land = (x: number, z: number) => height("earth", x, z);

function skinMaterial() {
  const bytes = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const n =
      175 +
      Math.floor(80 * (0.5 + 0.5 * Math.sin(i * 22.82) * Math.cos(i * 8.124)));
    bytes.set([n, n, n, 255], i * 4);
  }
  const map = new T.DataTexture(bytes, 128, 128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.028,
    vertexColors: true,
    roughness: 0.86,
  });
}

// A single vertex buffer holds all five deforming surfaces per animal.
function animal(
  material: T.MeshStandardMaterial,
  eyeMaterial: T.MeshStandardMaterial,
  index: number,
  z: number,
  size: number,
  offset: number,
) {
  const root = new T.Group();
  root.scale.setScalar(size);
  const geo = new T.BufferGeometry();
  const bodyRings = 79,
    legRings = 15,
    sides = 20;
  const positions = new T.BufferAttribute(
    new Float32Array((bodyRings + 4 * legRings) * (sides + 1) * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const colors: number[] = [],
    indices: number[] = [],
    uv: number[] = [];
  const base = new T.Color([0x9e7953, 0x79857a, 0xbb8751, 0x7c7064][index]);
  for (let limb = 0; limb <= 4; limb++) {
    const rings = limb ? legRings : bodyRings;
    for (let i = 0; i < rings; i++)
      for (let j = 0; j <= sides; j++) {
        const u = i / (rings - 1),
          v = j / sides;
        const dorsal = Math.cos(tau * v);
        const stripe = Math.sin(
          u * 112 + Math.sin(u * 37) * 2 + Math.cos(tau * v) * 4,
        );
        const color = base
          .clone()
          .lerp(new T.Color(0xe7cf9f), limb ? 0 : clamp(-dorsal) * 0.65);
        color.multiplyScalar(
          limb
            ? 0.74 - 0.25 * u
            : 1 - 0.28 * dorsal - 0.38 * ease(stripe) * ease(dorsal + 0.6),
        );
        const a = colors.length / 3,
          b = a + sides + 1;
        colors.push(color.r, color.g, color.b);
        uv.push(u * (limb ? 1 : 6), v * (limb ? 1 : 3));
        if (j < sides && i < rings - 1)
          indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
  }
  geo.setIndex(indices);
  geo.setAttribute("position", positions);
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const skin = new T.Mesh(geo, material);
  skin.castShadow = skin.receiveShadow = true;
  root.add(skin);
  const skull = new T.Group();
  const sphere = new T.SphereGeometry(1, 10, 8);
  for (const sign of [-1, 1]) {
    for (const [x, y, r, w] of [
      [0.09, 0.074, 0.054, 0.217],
      [0.48, 0.044, 0.026, 0.166],
    ]) {
      const eye = new T.Mesh(sphere, eyeMaterial);
      eye.scale.setScalar(r);
      eye.position.set(x, y, w * sign);
      skull.add(eye);
    }
  }
  root.add(skull);
  let cursor = 0;
  function sweep(profile: Ring[], count: number, spine = false) {
    const curve = new T.CatmullRomCurve3(
      profile.map(([x, y, z]) => new T.Vector3(x, y, z)),
      false,
      "catmullrom",
      0.42,
    );
    const points = curve.getPoints(count - 1);
    for (let i = 0; i < count; i++) {
      const f = (i / (count - 1)) * (profile.length - 1);
      const k = Math.min(Math.floor(f), profile.length - 2);
      const radius = (axis: 3 | 4) =>
        T.MathUtils.lerp(profile[k][axis], profile[k + 1][axis], f - k);
      const p = points[i],
        a = points[Math.max(0, i - 1)],
        b = points[Math.min(count - 1, i + 1)];
      const theta = Math.atan2(b.y - a.y, b.x - a.x);
      const nx = -Math.sin(theta),
        ny = Math.cos(theta);
      const h = radius(3),
        w = radius(4);
      for (let j = 0; j <= sides; j++) {
        const angle = (tau * j) / sides;
        const ridge =
          spine && i % 2 === 0 && (j === 0 || j === sides) && f < 16
            ? 0.12 * Math.min(1, h * 3)
            : 0;
        const d = Math.cos(angle) * h + ridge;
        positions.setXYZ(
          cursor++,
          p.x + nx * d,
          p.y + ny * d,
          p.z + Math.sin(angle) * w,
        );
      }
    }
  }

  let previous = -Infinity;
  function update(seconds: number, x: number, visitorZ: number) {
    // Absolute time reconstructs a trip exactly after sleep, streaming, or reload.
    const t = (seconds + offset) % 96;
    const progress = ease(t / 32) - ease((t - 48) / 32);
    const shore = river(z) - 5;
    const center = shore - size * 6.35 - (1 - progress) * (16 + index * 1.5);
    const distance = Math.hypot(center - x, z - visitorZ);
    root.visible = distance < 175;
    if (
      !root.visible ||
      Math.abs(seconds - previous) < (distance > 60 ? 0.25 : 0.033)
    )
      return;
    previous = seconds;
    const yaw = Math.PI * (ease((t - 43) / 5) + ease((t - 91) / 5));
    const ground = land(center, z);
    root.position.set(center, ground, z);
    root.rotation.y = yaw;
    const floor = (a: number, b: number) =>
      (land(
        center + size * (a * Math.cos(yaw) + b * Math.sin(yaw)),
        z + size * (b * Math.cos(yaw) - a * Math.sin(yaw)),
      ) -
        ground) /
      size;
    const sip = ease((t - 30) / 4) * (1 - ease((t - 39) / 4));
    const graze = ease((t - 76) / 5) * (1 - ease((t - 87) / 4));
    const low = sip + graze;
    const step = tau * (progress * (6 + index) + yaw / Math.PI);
    const walking =
      Math.sin(Math.PI * clamp(t / 32)) +
      Math.sin(Math.PI * clamp((t - 48) / 32));
    const breath =
      0.05 * Math.sin(t * 1.7) + 0.065 * walking * Math.cos(step * 2);
    const back = 3.04 + breath;
    const sway = (a: number) => a * Math.sin(t * 0.85 + a * 4);
    const hx = 4.35 + 2 * low;
    const hy =
      (6.8 + 0.3 * Math.sin(t * 0.63)) * (1 - low) +
      sip * (-ground / size + 0.13) +
      graze * (floor(hx, 0) + 0.34 + 0.1 * Math.sin(t * 3));
    const hz = 0.26 * Math.sin(0.71 * t);
    skull.position.set(hx, hy, hz);
    cursor = 0;
    sweep(
      [
        [-9, 1.05, sway(1), 0, 0],
        [-7.5, 1.35, sway(0.85), 0.085, 0.075],
        [-6, 1.84, sway(0.6), 0.18, 0.14],
        [-4.25, 2.45, sway(0.36), 0.32, 0.27],
        [-3, back - 0.24, 0.04, 0.56, 0.47],
        [-2, back, 0, 0.91, 0.78],
        [-1.35, back, 0, 1.21, 1],
        [-0.55, back - 0.09, 0, 1.37, 1.16],
        [0.34, back, 0, 1.34, 1.13],
        [1.24, back + 0.14, 0, 1.11, 0.92],
        [1.85, back + 0.43, 0, 0.78, 0.64],
        [2.48, back + 0.82 - low * 0.6, hz * 0.2, 0.56, 0.49],
        [
          3.05 + 0.57 * low,
          T.MathUtils.lerp(back + 1.5, hy + 0.98, low),
          hz * 0.38,
          0.426,
          0.37,
        ],
        [
          3.47 + 1.1 * low,
          T.MathUtils.lerp(back + 2.47, hy + 0.35, low),
          hz * 0.7,
          0.31,
          0.27,
        ],
        [hx - 0.49, hy - 0.17 * (1 - low) + 0.12 * low, hz, 0.22, 0.206],
        [hx - 0.19, hy, hz, 0.212, 0.19],
        [hx + 0.06, hy, hz, 0.28, 0.235],
        [hx + 0.28, hy - 0.016, hz, 0.216, 0.18],
        [hx + 0.54, hy - 0.04, hz, 0.174, 0.167],
        [hx + 0.64, hy - 0.05, hz, 0, 0],
      ],
      bodyRings,
      true,
    );
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const hip = end * 1.16,
          lateral = side * 0.7;
        const phase = step + (side < 0 ? Math.PI : 0) + (end < 0 ? 1.55 : 0);
        const foot = hip + 0.45 * Math.sin(phase) * walking;
        const y =
          floor(foot, lateral) + 0.26 * walking * Math.max(0, Math.cos(phase));
        const knee = hip + 0.23 * end + 0.17 * walking * Math.sin(phase);
        sweep(
          [
            [hip, back + 0.43, lateral, 0, 0],
            [hip, back - 0.07, lateral, 0.54, 0.45],
            [hip, back - 0.64, lateral, 0.51, 0.436],
            [knee, 1.57 + y * 0.45, lateral, 0.35, 0.32],
            [foot - 0.1, 0.86 + y, lateral, 0.264, 0.249],
            [foot, 0.32 + y, lateral, 0.298, 0.27],
            [foot + 0.046, y + 0.082, lateral, 0.347, 0.31],
            [foot + 0.046, y - 0.035, lateral, 0, 0],
          ],
          legRings,
        );
      }
    positions.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  return {
    root,
    update,
    dispose() {
      root.removeFromParent();
      sphere.dispose();
      geo.dispose();
    },
  };
}

export function create(scene: T.Scene): World {
  const skin = skinMaterial(),
    eyes = new T.MeshStandardMaterial({ color: 0x241913, roughness: 0.18 });
  const animals = [
    [-14, 1, 10],
    [-23, 0.89, 35],
    [-32, 0.6, 17],
    [-41, 1.23, 8],
  ].map(([z, size, time], i) => animal(skin, eyes, i, z, size, time));
  animals.forEach((a) => scene.add(a.root));
  return {
    tile: () => ({ group: new T.Group(), blocks: [], dispose() {} }),
    update: (t, x, z) => animals.forEach((a) => a.update(t, x, z)),
    dispose() {
      animals.forEach((a) => a.dispose());
      skin.map?.dispose();
      skin.dispose();
      eyes.dispose();
    },
  };
}
