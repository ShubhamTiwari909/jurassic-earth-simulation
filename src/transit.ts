import {
  Group,
  BoxGeometry,
  SphereGeometry,
  MeshStandardMaterial,
  InstancedMesh,
  Object3D,
  Color,
  Scene,
  Path,
} from "three";
import type { World, Block } from "./types";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const path = new Path();
path.moveTo(0, -100);
path.lineTo(560, -100);
path.absarc(560, -140, 40, Math.PI / 2, 0, true);
path.lineTo(600, -560);
path.absarc(560, -560, 40, 0, -Math.PI / 2, true);
path.lineTo(500, -600);
const half = path.getLength();
// One half circuit ends where the reflected path starts.
function track(d: number) {
  d = (d + 2 * half) % (2 * half);
  const p = path.getPoint((d % half) / half);
  if (d >= half) p.set(500 - p.x, -700 - p.y);
  return p;
}
const dwell = 12,
  travel = 74,
  period = dwell + travel;
export function schedule(t: number) {
  const segment = Math.floor(t / period) % 2,
    local = t % period;
  const s = Math.max(0, local - dwell),
    ramp = 8;
  const distance =
    s < ramp
      ? (s * s) / (2 * ramp)
      : s > travel - ramp
        ? travel - ramp - (travel - s) ** 2 / (2 * ramp)
        : s - ramp / 2;
  return {
    d: half * (segment + distance / (travel - ramp)),
    open: clamp(Math.min(local - 1, dwell - 1 - local)),
    local,
    segment,
  };
}
export function create(scene: Scene): World {
  const group = new Group();
  scene.add(group);
  const boxes = new BoxGeometry(),
    round = new SphereGeometry(0.5, 10, 8);
  const material = new MeshStandardMaterial({
    roughness: 0.54,
    metalness: 0.2,
  });
  const concrete = 0xd4ded9,
    dark = 0x243747,
    sky = 0x68ebe0,
    gold = 0xf1a347;
  const o = new Object3D(),
    color = new Color();
  function batch(n: number, smooth = false) {
    const mesh = new InstancedMesh(smooth ? round : boxes, material, n);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  type Batch = ReturnType<typeof batch>;
  function add(
    b: Batch,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    angle = 0,
  ) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(0, yaw, angle, "YXZ");
    o.updateMatrix();
    b.setMatrixAt(b.count, o.matrix);
    b.setColorAt(b.count++, color.setHex(c));
  }
  const blocks: Block[] = [];
  const fixed = batch(2500);
  const N = 320;
  for (let i = 0; i < N; i++) {
    const p = track((i * 2 * half) / N),
      q = track(((i + 1) * 2 * half) / N);
    const yaw = Math.atan2(p.y - q.y, q.x - p.x),
      len = p.distanceTo(q);
    p.lerp(q, 0.5);
    function beam(c: number, y: number, w: number, h: number, offset: number) {
      add(
        fixed,
        c,
        p.x + Math.sin(yaw) * offset,
        y,
        p.y + Math.cos(yaw) * offset,
        len + 0.15,
        h,
        w,
        yaw,
      );
    }
    beam(concrete, 8.5, 3.25, 0.6, 0);
    beam(dark, 7.95, 1.5, 0.5, 0);
    for (const sign of [-1, 1]) {
      beam(dark, 8.95, 0.22, 0.3, sign);
      beam(sky, 8.65, 0.065, 0.1, sign * 1.63);
    }
    if (i % 5 === 2) {
      add(fixed, concrete, p.x, 4, p.y, 1.15, 8, 1.15);
      add(fixed, dark, p.x, 7.4, p.y, 2.1, 0.7, 2.1);
      blocks.push({ x: p.x, z: p.y, w: 1.15, d: 1.15 });
    }
  }
  for (const [x, z, sign] of [
    [0, -100, 1],
    [500, -600, -1],
  ]) {
    const platform = z + 4.6 * sign;
    add(fixed, concrete, x, 9, platform, 39, 0.8, 5.8);
    add(fixed, gold, x, 9.42, z + 2 * sign, 39, 0.04, 0.24);
    add(fixed, dark, x, 10, z + 7.4 * sign, 39, 0.08, 0.08);
    add(fixed, concrete, x, 13, platform, 40, 0.26, 6.8);
    add(fixed, sky, x, 12.8, z + 7.7 * sign, 39, 0.14, 0.15);
    for (let i = -18; i <= 18; i += 3) {
      add(fixed, dark, x + i, 11.15, z + 7.4 * sign, 0.14, 3.5, 0.14);
      add(fixed, dark, x + i, 12.78, platform, 0.1, 0.22, 6.6);
    }
    for (const offset of [-14, 14]) {
      add(fixed, dark, x + offset, 4.4, platform, 3, 8.8, 3);
      add(fixed, sky, x + offset, 5, platform + 1.51, 1.65, 7, 0.02);
      blocks.push({ x: x + offset, z: platform, w: 3, d: 3 });
    }
  }
  const train = batch(150),
    people = batch(320, true);
  people.castShadow = true;
  function passenger(
    i: number,
    x: number,
    y: number,
    z: number,
    a: number,
    stride: number,
  ) {
    const skin = [0x8f5943, 0xcc855b, 0xf4bc95, 0x603731][i % 4];
    const coat = [
      0xede6cb, 0x258e96, 0xb56040, 0xf4fbfe, 0x334f78, 0x798d61, 0xe8a950,
    ][i % 7];
    const scale = 0.92 + ((i * 17) % 13) / 100;
    function limb(
      c: number,
      u: number,
      v: number,
      w: number,
      l: number,
      h: number,
      d: number,
      angle = 0,
    ) {
      add(
        people,
        c,
        x + scale * (Math.cos(a) * u + Math.sin(a) * w),
        y + scale * v,
        z + scale * (-Math.sin(a) * u + Math.cos(a) * w),
        l * scale,
        h * scale,
        d * scale,
        a,
        angle,
      );
    }
    limb(coat, 0, 1.18, 0, 0.32, 0.72, 0.47);
    limb(skin, 0.02, 1.61, 0, 0.225, 0.31, 0.225);
    limb(dark, -0.02, 1.71, 0, 0.25, 0.18, 0.245);
    limb(skin, 0, 1.46, 0, 0.135, 0.19, 0.135);
    for (const s of [-1, 1]) {
      const swing = s * stride;
      limb(dark, swing * 0.14, 0.67, s * 0.106, 0.19, 0.56, 0.18, swing * 0.52);
      limb(
        dark,
        swing * 0.23 - 0.04,
        0.26 + Math.max(0, -swing) * 0.08,
        s * 0.106,
        0.145,
        0.5,
        0.135,
        swing * 0.27 - 0.12,
      );
      limb(
        0xe8e4d8,
        swing * 0.28,
        0.064 + Math.max(0, -swing) * 0.08,
        s * 0.106,
        0.28,
        0.13,
        0.15,
      );
      limb(coat, -swing * 0.08, 1.2, s * 0.23, 0.14, 0.43, 0.14, -swing * 0.46);
      limb(
        skin,
        -swing * 0.2 + 0.06,
        0.91,
        s * 0.24,
        0.108,
        0.35,
        0.106,
        -swing * 0.37 + 0.28,
      );
    }
  }
  return {
    tile(x, z) {
      return {
        group: new Group(),
        blocks: blocks.filter(
          (b) => Math.abs(b.x - x) <= 51 && Math.abs(b.z - z) <= 51,
        ),
        dispose() {},
      };
    },
    update(t, x, z) {
      train.count = people.count = 0;
      const { d, open, local, segment } = schedule(t);
      for (const offset of [-11, 0, 11]) {
        const p = track(d + offset),
          q = track(d + offset + 0.1);
        if (Math.hypot(x - p.x, z - p.y) > 550) continue;
        const a = Math.atan2(p.y - q.y, q.x - p.x);
        function car(
          c: number,
          u: number,
          v: number,
          w: number,
          l: number,
          h: number,
          b: number,
        ) {
          add(
            train,
            c,
            p.x + Math.cos(a) * u + Math.sin(a) * w,
            v,
            p.y - Math.sin(a) * u + Math.cos(a) * w,
            l,
            h,
            b,
            a,
          );
        }
        car(dark, 0, 9.25, 0, 10.5, 0.3, 2.8);
        car(concrete, 0, 12, 0, 10.35, 0.35, 2.95);
        for (const sign of [-1, 1]) {
          car(dark, sign * 5.1, 10.6, 0, 0.2, 2.5, 2.9);
          car(sky, sign * 5.22, 10, 0, 0.06, 0.1, 2.65);
          for (const side of [-1, 1]) {
            car(concrete, sign * 3, 9.85, side * 1.45, 4.1, 0.9, 0.1);
            car(0x183748, sign * 3, 11.1, side * 1.45, 4.1, 1.6, 0.12);
            car(sky, sign * 3, 10.35, side * 1.525, 4.1, 0.08, 0.06);
            car(dark, sign * (0.5 + open), 10.64, side * 1.585, 1, 2.48, 0.07);
            car(
              gold,
              sign * (0.05 + open),
              10.64,
              side * 1.63,
              0.06,
              2.45,
              0.05,
            );
          }
        }
      }
      for (let i = 0; i < 12; i++) {
        const across = i >= 7,
          span = across ? 78 : 43;
        const phase = (t * (1.15 + i * 0.019) + i * 11 + 13) % (2 * (span + 6));
        const back = phase >= span + 6,
          u = phase % (span + 6);
        const along = (back ? -1 : 1) * (Math.min(u, span) - span / 2);
        const lane = (i % 2 ? 1 : -1) * (1.75 + (i % 3) * 0.87);
        const px = across ? along : lane,
          pz = across ? lane : along - 2;
        if (Math.hypot(px - x, pz - z) < 100)
          passenger(
            i,
            px,
            0,
            pz,
            (across ? 0 : -Math.PI / 2) + (back ? Math.PI : 0),
            u < span ? Math.sin(t * 5.6 + i) : 0,
          );
      }
      for (let i = 0; i < 12; i++) {
        const station = i % 2,
          sign = station ? -1 : 1;
        const px =
            station * 500 +
            (Math.floor(i / 4) - 1) * 11 +
            (i % 4 < 2 ? -0.4 : 0.4),
          pz = station ? -600 : -100;
        if (Math.hypot(px - x, pz - z) > 115) continue;
        // Each traveler rides one half-circuit, then waits for the next service.
        const boarding = i % 4 < 2;
        const progress =
          station === segment ? clamp((local - (boarding ? 6 : 2)) / 4) : 0;
        const r = boarding ? 1 - progress : progress;
        if (r > 0)
          passenger(
            12 + Math.floor(i / 4) * 2 + (((i % 4 < 2 ? 0 : 1) + station) % 2),
            px,
            9.4,
            pz + sign * r * 5.5,
            (sign * (boarding ? 1 : -1) * Math.PI) / 2,
            r < 1 ? Math.sin(t * 6) : 0,
          );
      }
      for (const b of [train, people]) {
        b.instanceMatrix.needsUpdate = true;
        if (b.instanceColor) b.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(group);
      for (const mesh of [people, train, fixed]) mesh.dispose();
      material.dispose();
      boxes.dispose();
      round.dispose();
    },
  };
}
