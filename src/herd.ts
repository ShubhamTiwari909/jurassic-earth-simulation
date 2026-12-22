import { fliers } from "./flight";
import { activity } from "./eruption";
import * as T from "three";
import { herd, route } from "./wildlife";
import { height, hash } from "./geo";
import type { World } from "./types";

// Profiles run along the spine. Each ring carries its center and two radii.
type Ring = [number, number, number, number, number];
const tau = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const land = (x: number, z: number) => height("earth", x, z);

function skinMaterial() {
  // Tileable cellular hide, with the grooves between neighboring scutes
  // carrying both the occlusion and the bump signal.
  const width = 256,
    cells = 32;
  const bytes = new Uint8Array(width * width * 4);
  for (let i = 0; i < width * width; i++) {
    const x = ((i % width) * cells) / width,
      y = (Math.floor(i / width) * cells) / width;
    let first = 10,
      second = 10,
      tone = 0;
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const a = Math.floor(x) + j,
          b = Math.floor(y) + k;
        const u = (a + cells) % cells,
          v = (b + cells) % cells;
        const dx = x - a - 0.18 - 0.64 * hash(u, v),
          dy = y - b - 0.18 - 0.64 * hash(v, u + 101);
        const d = dx * dx + dy * dy;
        if (d < first) {
          second = first;
          first = d;
          tone = hash(u + 427, v);
        } else second = Math.min(d, second);
      }
    const n = 145 + tone * 38 + 62 * ease((second - first) * 6);
    bytes.set([n, n, n, 255], i * 4);
  }
  const map = new T.DataTexture(bytes, width, width);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.012,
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
) {
  const root = new T.Group();
  root.scale.setScalar(size);
  const geo = new T.BufferGeometry();
  const bodyRings = 103,
    legRings = 21,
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
            ? 0.98 -
                0.38 * u +
                0.06 * Math.sin(66 * u) -
                0.11 * ease((u - 0.8) * 6)
            : 1 -
                0.35 * dorsal -
                0.43 * ease(stripe) * ease(dorsal + 0.65) +
                0.27 * Math.exp(-((dorsal + 0.12 - 0.09 * stripe) ** 2) * 65),
        );
        const a = colors.length / 3,
          b = a + sides + 1;
        colors.push(color.r, color.g, color.b);
        uv.push(u * (limb ? 4 : 15), v * (limb ? 2 : 5));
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
  const iris = new T.MeshStandardMaterial({ color: 0xc98636, roughness: 0.26 });
  const horn = new T.MeshStandardMaterial({
    color: base.clone().multiplyScalar(0.62),
  });
  const eyes: T.Mesh[] = [];
  function detail(
    parent: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const mesh = new T.Mesh(sphere, m);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  for (const sign of [-1, 1]) {
    detail(
      skull,
      horn,
      0.073,
      0.148,
      0.198 * sign,
      0.145,
      0.046,
      0.062,
    ).rotation.z = -0.09;
    eyes.push(
      detail(skull, iris, 0.09, 0.077, 0.217 * sign, 0.067, 0.064, 0.047),
    );
    eyes.push(
      detail(
        skull,
        eyeMaterial,
        0.108,
        0.077,
        0.25 * sign,
        0.034,
        0.038,
        0.021,
      ),
    );
    detail(skull, eyeMaterial, 0.476, 0.045, 0.158 * sign, 0.038, 0.022, 0.018);
    detail(
      skull,
      eyeMaterial,
      0.38,
      -0.094,
      0.137 * sign,
      0.217,
      0.012,
      0.042,
    ).rotation.z = -0.065;
  }
  const jaw = detail(skull, horn, 0.34, -0.136, 0, 0.293, 0.096, 0.162);
  const shoots = new T.Group();
  const green = new T.MeshStandardMaterial({ color: 0x91c439 });
  const bud = new T.MeshStandardMaterial({ color: 0xffa331 });
  for (let j = 0; j < 10; j++) {
    const a = j * 2.4;
    const leaf = detail(
      shoots,
      green,
      0.23 * Math.cos(a),
      0.13,
      0.23 * Math.sin(a),
      0.38,
      0.073,
      0.12,
    );
    leaf.rotation.order = "YXZ";
    leaf.rotation.set(0, -a, 0.45);
    detail(
      shoots,
      bud,
      0.16 * Math.cos(a),
      0.2,
      0.16 * Math.sin(a),
      0.085,
      0.104,
      0.085,
    );
  }
  root.add(shoots);
  const claws = new T.InstancedMesh(sphere, horn, 6);
  claws.frustumCulled = false;
  root.add(claws);
  const toeMatrix = new T.Matrix4();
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
            ? 0.078 * Math.min(1, h * 3)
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

  // Ripples follow the lowered muzzle and dissipate during the swallow.
  const ripples = new T.Mesh(
    new T.RingGeometry(0.94, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xbbdfcb,
      transparent: true,
      depthWrite: false,
    }),
  );
  ripples.rotation.x = -Math.PI / 2;
  root.add(ripples);
  let previous = -Infinity,
    previousDelay = 0;
  function update(
    seconds: number,
    x: number,
    visitorZ: number,
    delay = 0,
    groupAlert = 0,
    meal?: import("./wildlife").Meal,
  ) {
    // Absolute time reconstructs a trip exactly after sleep, streaming, or reload.
    const { t, progress, range, center, yaw } = route(index, seconds - delay);
    const distance = Math.hypot(center - x, z - visitorZ);
    root.visible = distance < 175;
    if (
      !root.visible ||
      Math.abs(seconds - previous) < (distance > 60 ? 0.25 : 0.033)
    )
      return;
    const pace = clamp(1 - (delay - previousDelay) / (seconds - previous));
    previousDelay = delay;
    previous = seconds;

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
    // Nearby visitors interrupt feeding. Turn the neck toward their side
    // while remaining inside the herd's lane.
    const alert = Math.max(
      ease(((size < 0.8 ? 13 : 10) - distance) / 6),
      groupAlert,
    );

    const age = meal ? seconds - meal.start : -1;
    const bite = ease(age / 1.65) * (1 - ease((age - 3.6) / 1.4));
    const low = T.MathUtils.lerp((sip + graze) * (1 - alert), 0.86, bite);
    const walking =
      Math.sin(Math.PI * clamp(t / 32)) +
      Math.sin(Math.PI * clamp((t - 48) / 32));
    const cycles = Math.round(range / (1.94 * size));
    const returning = t >= 48;
    const turn = ease((t - (returning ? 91 : 43)) / 5);
    const travel = returning ? 1 - progress : progress;
    const stride = cycles * travel + 4 * turn;
    const step = tau * stride;
    const breath =
      0.048 * Math.sin(seconds * 1.7 + index) +
      0.054 * pace * walking * Math.cos(step * 2);
    const back = 3.04 + breath - 0.31 * low;
    const sway = (a: number) => a * Math.sin(seconds * 0.85 + a * 4 + index);
    const look = (x - center) * Math.sin(yaw) + (visitorZ - z) * Math.cos(yaw);
    const hx = T.MathUtils.lerp(
      4.02 + 1.33 * low + 1.2 * Math.sin(low * Math.PI),
      4.43,
      bite,
    );
    let hy =
      (7.38 + 0.26 * Math.sin(seconds * 0.63 + index) + 0.23 * alert) *
        (1 - low) +
      (1 - alert) *
        (sip * (-ground / size + 0.16 + 0.05 * Math.sin(seconds * 3)) +
          graze * (floor(hx, 0) + 0.36 + 0.1 * Math.sin(seconds * 3)));
    let hz =
      0.37 * Math.sin(0.71 * seconds + index) +
      alert * Math.tanh(look * 0.45) * 1.18;
    if (meal) {
      const y = floor(4.9, 0);
      hy = T.MathUtils.lerp(hy, y + 0.49 + 0.065 * Math.sin(age * 10), bite);
      hz *= 1 - bite;
      const dx = (meal.x - center) / size,
        dz = (meal.z - z) / size;
      const u = clamp(age / 1.4);
      shoots.position.set(
        T.MathUtils.lerp(dx * Math.cos(yaw) - dz * Math.sin(yaw), 4.9, u),
        T.MathUtils.lerp(
          (land(meal.x, meal.z) - ground + 1.15) / size,
          y + 0.05,
          u,
        ) +
          (4 * u * (1 - u) * 1.6) / size,
        (dx * Math.sin(yaw) + dz * Math.cos(yaw)) * (1 - u),
      );
      shoots.scale.setScalar(1 - ease((age - 1.85) / 1.75));
    }
    shoots.visible = age >= 0 && age < 3.6;
    const blink =
      1 - 0.94 * ease((Math.sin(seconds * 1.3 + index) - 0.994) * 170);
    for (const eye of eyes)
      eye.scale.y = (eye.material === iris ? 0.064 : 0.038) * blink;
    jaw.position.y =
      -0.139 -
      0.105 *
        Math.max(bite, graze * (1 - alert)) *
        (0.5 + 0.5 * Math.sin(seconds * 6));
    jaw.rotation.z = (jaw.position.y + 0.139) * 2;
    skull.position.set(hx, hy, hz);
    const pulse = (seconds * 0.63 + index * 0.3) % 1;
    ripples.visible = !meal && sip > 0.9 && low > 0.94;
    ripples.position.set(hx + 0.43, 0.013 / size - ground / size, hz);
    ripples.scale.setScalar(0.18 + pulse * 1.46);
    ripples.material.opacity = 0.42 * (1 - pulse) * ease((low - 0.94) / 0.06);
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
        [2.43 + 0.1 * low, back + 0.87 - low * 0.91, hz * 0.1, 0.58, 0.49],
        [
          T.MathUtils.lerp(2.43, hx, 0.32),
          T.MathUtils.lerp(back + 0.48, hy, 0.31) - 0.31 * low,
          hz * 0.33,
          0.43,
          0.39,
        ],
        [
          T.MathUtils.lerp(2.43, hx, 0.59),
          T.MathUtils.lerp(back + 0.48, hy, 0.64) - 0.54 * low,
          hz * 0.6,
          0.341,
          0.296,
        ],
        [hx - 0.54, hy - 0.56 + 0.77 * low, hz * 0.91, 0.247, 0.218],
        [hx - 0.36, hy - 0.152 + 0.213 * low, hz, 0.217, 0.19],
        [hx - 0.19, hy, hz, 0.212, 0.19],
        [hx + 0.06, hy, hz, 0.28, 0.235],
        [hx + 0.28, hy - 0.016, hz, 0.216, 0.18],
        [hx + 0.54, hy - 0.04, hz, 0.174, 0.167],
        [hx + 0.64, hy - 0.05, hz, 0, 0],
      ],
      bodyRings,
      true,
    );
    // Each leg has a stance target in world coordinates. Sample the
    // centerline at mid-stance, then lift only between successive contacts.
    let toe = 0;
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const front = end > 0;
        const hip = front ? 1.25 : -1.19;
        const lateral = side * (front ? 0.61 : 0.72);
        const phase = (side < 0 ? 0.5 : 0) + (front ? 0.25 : 0) + 0.125;
        const anchor = Math.floor(stride - phase - 0.38) + phase;
        function contact(frame: number) {
          const duration = cycles + 4;
          const segment = Math.floor(frame / duration);
          const local = frame - duration * segment;
          const westbound = segment === 0 ? returning : !returning;
          const legYaw =
            (westbound ? Math.PI : 0) + Math.PI * clamp((local - cycles) / 4);
          const delta = legYaw - yaw;
          const target = westbound
            ? 1 - clamp(local / cycles)
            : clamp(local / cycles);
          const shift = ((target - progress) * range) / size;
          return [
            shift * Math.cos(yaw) +
              hip * Math.cos(delta) +
              lateral * Math.sin(delta),
            shift * Math.sin(yaw) +
              lateral * Math.cos(delta) -
              hip * Math.sin(delta),
          ];
        }
        const from = contact(anchor);
        const to = contact(anchor + 1);
        const f = clamp((stride - anchor - 0.38) / 0.24);
        const foot = T.MathUtils.lerp(from[0], to[0], ease(f));
        const width = T.MathUtils.lerp(from[1], to[1], ease(f));
        const lift = Math.sin(Math.PI * f) ** 2;
        const y = floor(foot, width) + lift * pace * 0.29;
        const joint = hip + (foot - hip) * 0.47 - end * (0.19 + 0.16 * lift);
        const bulk = front ? 0.86 : 1.07;
        sweep(
          [
            [hip, back + 0.53, lateral, 0, 0],
            [hip, back + 0.05, lateral, 0.58 * bulk, 0.453 * bulk],
            [hip, back - 0.48, lateral, 0.54 * bulk, 0.44 * bulk],
            [
              joint,
              1.58 + y * 0.45,
              (width + lateral) / 2,
              0.373 * bulk,
              0.337 * bulk,
            ],
            [
              joint * 0.42 + foot * 0.58,
              1.15 + y * 0.74,
              width,
              0.332 * bulk,
              0.307 * bulk,
            ],
            [foot - 0.097, 0.68 + y, width, 0.248 * bulk, 0.235 * bulk],
            [foot, 0.32 + y, width, 0.3 * bulk, 0.286 * bulk],
            [foot + 0.046, y + 0.083, width, 0.354 * bulk, 0.32 * bulk],
            [foot + 0.046, y - 0.033, width, 0, 0],
          ],
          legRings,
        );
        if (!front)
          for (const digit of [-1, 0, 1]) {
            toeMatrix
              .makeScale(0.136, 0.11, 0.075)
              .setPosition(
                foot + 0.396 - digit ** 2 * 0.052,
                y + 0.081,
                width + 0.152 * digit,
              );
            claws.setMatrixAt(toe++, toeMatrix);
          }
      }
    claws.instanceMatrix.needsUpdate = true;
    positions.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  return {
    root,
    update,
    dispose() {
      root.removeFromParent();
      ripples.geometry.dispose();
      ripples.material.dispose();
      sphere.dispose();
      green.dispose();
      bud.dispose();
      iris.dispose();
      horn.dispose();
      claws.dispose();
      geo.dispose();
    },
  };
}

export function create(scene: T.Scene): World {
  const flight = fliers(scene);
  const skin = skinMaterial(),
    eyes = new T.MeshStandardMaterial({ color: 0x241913, roughness: 0.18 });
  const animals = herd.map(({ z, size }, i) => animal(skin, eyes, i, z, size));
  animals.forEach((a) => scene.add(a.root));
  return {
    tile: () => ({ group: new T.Group(), blocks: [], dispose() {} }),
    update(t, x, z, delays, meal) {
      flight.update(t, x, z);
      // A startled neighbor interrupts feeding more gently than direct contact.
      const poses = herd.map((_, i) => route(i, t - (delays?.[i] ?? 0)));
      const vigilance = poses.map((a) =>
        ease((8 - Math.hypot(a.center - x, a.z - z)) / 5),
      );
      // The distant blast raises every head, even three kilometres away.
      const { power, warning: tremor } = activity(t);
      animals.forEach((animal, i) => {
        const a = poses[i];
        let warning = Math.max(ease(power * 2), tremor) * 0.9;
        for (const [j, b] of poses.entries())
          if (i !== j) {
            const proximity = ease(
              (25 - Math.hypot(a.center - b.center, a.z - b.z)) / 15,
            );
            warning = Math.max(
              warning,
              proximity * vigilance[j] * (a.size < 0.8 ? 0.82 : 0.54),
            );
          }
        animal.update(
          t,
          x,
          z,
          delays?.[i],
          warning,
          meal?.animal === i ? meal : undefined,
        );
      });
    },
    dispose() {
      flight.dispose();
      animals.forEach((a) => a.dispose());
      skin.map?.dispose();
      skin.dispose();
      eyes.dispose();
    },
  };
}
