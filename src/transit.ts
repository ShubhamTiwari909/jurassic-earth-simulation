import { residents, approaching } from "./routines";
import { crowd, type WalkerView } from "./street-life";
import { stairFoot } from "./gait";
import {
  Group,
  Mesh,
  CanvasTexture,
  SRGBColorSpace,
  MeshBasicMaterial,
  PlaneGeometry,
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
export const half = path.getLength();
// One half circuit ends where the reflected path starts.
export function track(d: number) {
  d = (d + 2 * half) % (2 * half);
  const p = path.getPoint((d % half) / half);
  if (d >= half) p.set(500 - p.x, -700 - p.y);
  return p;
}
const dwell = 12,
  travel = 74;
export const period = dwell + travel;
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
// Three separated circuits keep the central axis and arch open. Half-circle
// turns preserve walking speed and tangents across each segment boundary.
export function walker(i: number, t: number, x: number, z: number) {
  const garden = i < 10;
  const remote = i >= 14;
  const length = garden ? 39 : 15,
    r = garden ? 2.65 : 2.25;
  const half = length + Math.PI * r;
  const people = garden ? 10 : 4;
  const distance =
    t * (garden ? 1.27 : 1.35) + (((i % people) + 0.22) * 2 * half) / people;
  const side = distance % (2 * half) < half ? 1 : -1;
  const u = distance % half;
  const angle = Math.max(0, u - length) / r;
  const along = side * (Math.min(u, length) - length / 2 + r * Math.sin(angle));
  const lateral = side * r * Math.cos(angle);
  const yaw = angle + (side < 0 ? Math.PI : 0) - (garden ? Math.PI / 2 : 0);
  const px = garden ? -lateral : along + (remote ? 500 : 0);
  const pz = garden ? along - 2 : (remote ? -605 : -95) + lateral;
  // Bend toward the inside of the circuit around a nearby visitor.
  const delta = Math.hypot(px - x, pz - z);
  const v = clamp(1 - delta / 2.8);
  const offset = v * v * (3 - 2 * v) * 1.15;
  return {
    x: px - Math.sin(yaw) * offset,
    z: pz - Math.cos(yaw) * offset,
    yaw,
    phase: (distance * Math.PI * 2) / 1.41,
  };
}

// The renderer and solver share one timetable and a persistent traveler ID.
export type Pedestrian = {
  activity?: string;
  id: number;
  deck: number | undefined;
  x: number;
  z: number;
  yaw: number;
  phase: number;
  speed: number;
};
export function pedestrians(
  t: number,
  x: number,
  z: number,
  range: number,
  deck?: number | "train",
  stationTime = t,
) {
  const list: Pedestrian[] = residents(t, x, z, range);
  for (let i = 0; i < 18; i++) {
    const w = walker(i, t, deck === undefined ? x : Infinity, z);
    if (Math.hypot(w.x - x, w.z - z) < range)
      list.push({
        ...w,
        id: i,
        deck: undefined,
        speed: i < 10 ? 1.27 : 1.35,
      });
  }
  const { segment, local } = schedule(stationTime);
  for (let i = 0; i < 12; i++) {
    const station = i % 2,
      sign = station ? -1 : 1,
      boarding = i % 4 < 2;
    const progress =
      station === segment ? clamp((local - (boarding ? 6 : 2)) / 4) : 0;
    const r = boarding ? 1 - progress : progress;
    if (r === 0) continue;
    // Three groups rotate between the train and the two stations. Once the
    // train departs, arrivals walk over to the queue for the next service.
    const group =
      (Math.floor(stationTime / period) +
        (station !== segment ? 2 : boarding ? 1 : 0)) %
      3;
    const rejoin = boarding ? 0 : clamp((local - 12) / 3);
    const crossing = rejoin > 0 && rejoin < 1;
    const px =
      station * 500 +
      (Math.floor(i / 4) - 1) * 11 +
      (boarding ? -1 : 1) * (0.4 + 0.5 * r) -
      1.8 * rejoin;
    const pz = (station ? -600 : -100) + sign * r * 5.5;
    if (Math.hypot(px - x, pz - z) >= range) continue;
    list.push({
      id: 18 + Math.floor(i / 4) * 3 + group,
      deck: station,
      x: px,
      z: pz,
      yaw: crossing
        ? Math.PI
        : (sign * (boarding || rejoin === 1 ? 1 : -1) * Math.PI) / 2,
      phase: crossing
        ? rejoin * 2 * Math.PI
        : r < 1
          ? progress * 8 * Math.PI
          : 0,
      speed: crossing ? 0.6 : r < 1 ? 1.375 : 0,
    });
  }
  // Pairs beside the planters and outside Orchard, clear of the entrance.
  for (const [id, px, pz] of [
    [90, 4.15, -6],
    [92, -171, 81],
  ]) {
    for (let i = 0; i < 2; i++) {
      const az = pz - i * 1.42;
      if (Math.hypot(px - x, az - z) < range)
        list.push({
          id: id + i,
          x: px,
          z: az,
          yaw: i ? -Math.PI / 2 : Math.PI / 2,
          phase: 0,
          speed: 0,
          deck: undefined,
        });
    }
  }
  return list;
}

export function create(
  scene: Scene,
  physics?: import("./physics").CityPhysics,
): World {
  const residents = crowd(scene);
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
  function batch(
    n: number,
    smooth = false,
    surface: MeshBasicMaterial | MeshStandardMaterial = material,
  ) {
    const mesh = new InstancedMesh(smooth ? round : boxes, surface, n);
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
  const fixed = batch(4400);
  const luminous = new MeshBasicMaterial();
  const lighting = batch(300, false, luminous);
  const signs: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  function signBoard(x: number, z: number, side: number) {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    if (!g) return;
    g.fillStyle = "#102531";
    g.fillRect(0, 0, 1024, 128);
    g.fillStyle = "#8effeb";
    g.fillRect(16, 16, 96, 96);
    g.font = "bold 54px sans-serif";
    g.fillStyle = "#112635";
    g.fillText(side === 1 ? "01" : "02", 27, 83);
    g.fillStyle = "#f9f3e5";
    g.fillText(side === 1 ? "Garden Exchange" : "North Terminal", 144, 83);
    g.fillStyle = "#8effeb";
    g.fillRect(672, 63, 296, 4);
    for (const a of [680, 820, 960]) {
      g.beginPath();
      g.arc(a, 65, 10, 0, Math.PI * 2);
      g.fill();
    }
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const board = new Mesh(
      new PlaneGeometry(6.4, 0.8),
      new MeshBasicMaterial({ map }),
    );
    board.position.set(x, 4.5, z + side * 0.13);
    board.rotation.y = side === 1 ? 0 : Math.PI;
    group.add(board);
    signs.push(board);
  }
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
      add(fixed, dark, p.x, 0.4, p.y, 1.3, 0.8, 1.3);
      for (const side of [-1, 1]) {
        add(
          fixed,
          concrete,
          p.x + side * Math.cos(yaw) * 1.43,
          6.58,
          p.y - side * Math.sin(yaw) * 1.43,
          3.86,
          0.48,
          0.85,
          yaw,
          side * 0.79,
        );
      }
      blocks.push({ x: p.x, z: p.y, w: 1.3, d: 1.3, h: 8 });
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
    // Rising ceramic wings above the platform, bronze fascia and light wells.
    for (let i = -10; i <= 10; i++) {
      const rise = 0.019 * i * i,
        a = Math.atan(0.019 * i);
      add(
        fixed,
        0xfff4da,
        x + i * 2,
        13 + rise,
        platform,
        2.06,
        0.24,
        7.3,
        0,
        a,
      );
      add(
        fixed,
        gold,
        x + i * 2,
        12.86 + rise,
        platform + sign * 3.58,
        2.06,
        0.16,
        0.18,
        0,
        a,
      );
      add(
        fixed,
        dark,
        x + i * 2,
        11.12 + rise / 2,
        platform + sign * 2.78,
        0.125,
        3.5 + rise,
        0.125,
      );
      add(fixed, dark, x + i * 2, 12.72 + rise, platform, 0.12, 0.26, 6.95);
      add(
        lighting,
        sky,
        x + i * 2,
        12.69 + rise,
        platform + sign * 3.33,
        1.8,
        0.055,
        0.09,
        0,
        a,
      );
      add(fixed, 0x8c664c, x + i * 2, 8.47, platform, 0.26, 0.28, 5.85);
      if (i % 2 === 0)
        add(lighting, 0xffe8c0, x + i * 2, 8.31, platform, 0.16, 0.04, 4.7);
    }
    // Slung route marker, visible at street level.
    const fascia = platform + sign * 2;
    for (const d of [-2.8, 2.8])
      add(fixed, dark, x + d, 6.6, fascia, 0.09, 3.45, 0.09);
    add(fixed, dark, x, 4.5, fascia, 6.6, 1, 0.24);
    signBoard(x, fascia, sign);
    for (const end of [-1, 1]) {
      add(fixed, dark, x + end * 19.4, 10.5, platform, 0.1, 0.11, 5.8);
      for (let n = -2; n <= 2; n++)
        add(fixed, dark, x + end * 19.4, 9.95, platform + n, 0.09, 1.1, 0.09);
    }
    for (const offset of [-14, 14]) {
      const cx = x + offset;
      add(fixed, dark, cx, 4.35, platform, 3, 8.7, 3);
      for (const side of [-1, 1]) {
        add(
          fixed,
          concrete,
          cx + side * 1.42,
          4.34,
          platform,
          0.26,
          8.68,
          3.34,
        );
        add(
          fixed,
          0x38616d,
          cx + side * 0.55,
          1.33,
          platform + 1.51 * sign,
          1.07,
          2.66,
          0.05,
        );
        add(
          lighting,
          sky,
          cx + side * 1.15,
          1.35,
          platform + 1.54 * sign,
          0.045,
          2.7,
          0.04,
        );
        add(
          fixed,
          concrete,
          cx + side * 1.75,
          7.03,
          platform,
          4.68,
          0.46,
          1.66,
          0,
          side * 0.7,
        );
      }
      add(fixed, concrete, cx, 3.05, platform + sign * 1.9, 4.1, 0.24, 1.8);
      add(
        lighting,
        0xffdfab,
        cx,
        2.9,
        platform + sign * 2.6,
        3.92,
        0.065,
        0.11,
      );
      for (let k = 0; k < 12; k++)
        add(
          fixed,
          0xc28753,
          cx,
          3.42 + k * 0.4,
          platform + sign * 1.55,
          2.64,
          0.15,
          0.23,
        );
      blocks.push({
        x: cx,
        z: platform + sign * 1.9,
        w: 4.1,
        d: 1.8,
        h: 0.24,
        base: 2.93,
      });
      blocks.push({ x: cx, z: platform, w: 3.1, d: 3.34, h: 8.6 });
    }
  }
  const train = batch(240),
    // Extra face and clothing detail only on nearby figures.
    people = batch(1344, true, new MeshStandardMaterial({ roughness: 0.83 }));
  people.castShadow = true;
  function passenger(
    i: number,
    x: number,
    y: number,
    z: number,
    a: number,
    phase: number,
    speed: number,
    close: boolean,
    seconds: number,
    stairZ = 0,
    direction = 0,
    glance = 0,
  ) {
    const gait = clamp(speed / 1.15);
    const stride = Math.sin(phase) * gait;
    const breath = 0.005 * Math.sin(1.8 * seconds + i);
    const bob = 0.028 * stride * stride + breath;
    const sway = 0.021 * gait * Math.cos(phase);
    const hair = [0x272128, 0x4b3024, 0x201b19, 0x79533a, 0xb8966e, 0x585251][
      i % 6
    ];
    const pants = [0x243846, 0x423937, 0x404e59, 0x35323e][i % 4];
    const skin = [0x8f5943, 0xcc855b, 0xf4bc95, 0x603731][i % 4];
    const coat = [
      0xede6cb, 0x258e96, 0xb56040, 0xf4fbfe, 0x334f78, 0x798d61, 0xe8a950,
    ][i % 7];
    const scale = 0.92 + ((i * 17) % 13) / 100;
    let head = false;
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
      const yaw = head ? a + glance : a;
      add(
        people,
        c,
        x + scale * (Math.cos(yaw) * u + Math.sin(yaw) * w),
        y + scale * v,
        z + scale * (-Math.sin(yaw) * u + Math.cos(yaw) * w),
        l * scale,
        h * scale,
        d * scale,
        yaw,
        angle,
      );
    }
    const shoulders = i % 2 ? 0.431 : 0.396;
    limb(pants, 0, 0.909 + bob, 0, 0.29, 0.25, 0.385);
    limb(coat, 0.012, 1.145 + bob, sway, 0.284, 0.61, shoulders * 0.91, -0.045);
    limb(coat, 0.022, 1.345 + bob, sway, 0.26, 0.215, shoulders + 0.022);
    limb(coat, 0, 1.012 + bob, 0, 0.302, 0.218, 0.366);
    if (i % 3 === 0) {
      limb(0x714732, -0.161, 1.204 + bob, sway, 0.172, 0.427, 0.347);
      if (close) limb(0xb27944, -0.23, 1.17 + bob, sway, 0.064, 0.188, 0.297);
    }
    limb(skin, 0.035, 1.455 + bob, sway, 0.119, 0.184, 0.123);
    limb(
      i % 3 === 1 ? 0xac5731 : coat,
      0.029,
      1.424 + bob,
      sway,
      0.202,
      0.083,
      0.219,
    );
    head = true;
    const face = 1.599 + bob;
    const turn = 0.023 * Math.sin(seconds * 0.87 + i);
    limb(skin, 0.04, face, sway, 0.229, 0.28, 0.207);
    limb(hair, 0.017, face + 0.075, sway, 0.23, 0.17, 0.232);
    limb(hair, -0.037, face + 0.018, sway, 0.124, 0.195, 0.213);
    if (i % 4 === 1)
      limb(hair, -0.105, face + 0.097, sway, 0.132, 0.131, 0.144);
    if (i % 4 === 2) limb(hair, -0.062, face - 0.048, sway, 0.144, 0.29, 0.244);
    if (close) {
      limb(skin, 0.146, face - 0.017, sway + turn, 0.052, 0.068, 0.042);
      limb(0x804638, 0.134, face - 0.063, sway + turn, 0.013, 0.011, 0.061);
      if (i % 5 === 3)
        limb(hair, 0.086, face - 0.09, sway, 0.114, 0.084, 0.161);
      if (i % 4 === 0)
        limb(hair, 0.074, face + 0.104, sway, 0.183, 0.1, 0.214, 0.27);
      for (const sign of [-1, 1]) {
        head = true;
        limb(
          skin,
          0.024,
          face - 0.012,
          sway + 0.103 * sign,
          0.049,
          0.077,
          0.028,
        );
        limb(
          0x271b18,
          0.147,
          face + 0.011,
          sway + turn + 0.045 * sign,
          0.017,
          0.016,
          0.023,
        );
        limb(
          hair,
          0.143,
          face + 0.034,
          sway + turn + 0.044 * sign,
          0.017,
          0.012,
          0.055,
        );
        head = false;
        if (i % 3 === 0)
          limb(
            0x614837,
            0.123,
            1.295 + bob,
            sway + sign * 0.139,
            0.039,
            0.308,
            0.039,
            -0.14,
          );
        if (i % 3 === 2)
          limb(
            0xece1ce,
            0.15,
            1.32 + bob,
            sway + sign * 0.041,
            0.022,
            0.195,
            0.056,
            0.085,
          );
      }
    }
    head = false;
    for (const s of [-1, 1]) {
      const foot = direction ? stairFoot(stairZ, s, direction) : undefined;
      const swing = s * stride;
      const travel =
        (foot ? foot.reach : (Math.asin(swing) / Math.PI) * 0.705) / scale;
      const lift = gait * Math.max(0, s * Math.cos(phase));
      const ankle = 0.092 + (foot ? foot.height / scale : 0.125 * lift);
      const hip = 0.88 + bob;
      // Bend the knee along the perpendicular bisector of hip and ankle.
      const length = Math.hypot(hip - ankle, travel);
      const bend = foot
        ? Math.sqrt(Math.max(0, 0.427 ** 2 - (length * 0.5) ** 2)) / length
        : 0;
      const knee =
        travel * 0.5 + (foot ? (hip - ankle) * bend : 0.17 * lift + 0.045);
      const mid = (hip + ankle) / 2 + travel * bend;
      limb(
        pants,
        knee / 2,
        (hip + mid) / 2,
        s * 0.106,
        0.198,
        Math.hypot(knee, hip - mid) + 0.116,
        0.185,
        Math.atan2(knee, hip - mid),
      );
      limb(
        pants,
        (knee + travel) / 2,
        (mid + ankle) / 2,
        s * 0.106,
        0.14,
        Math.hypot(travel - knee, mid - ankle) + 0.085,
        0.138,
        Math.atan2(travel - knee, mid - ankle),
      );
      limb(
        0xe8e4d8,
        travel + 0.052,
        ankle - 0.028,
        s * 0.106,
        0.28,
        0.128,
        0.15,
      );
      // The opposite arm swings forward. Bend the elbow before the
      // forward limit and keep the hand just beyond the sleeve.
      const shoulder = sway + s * shoulders * 0.485;
      const upper = -(direction ? 0.31 : 0.47) * swing - 0.06;
      const lower = upper + 0.24 + 0.16 * gait;
      const elbowX = 0.02 + 0.298 * Math.sin(upper),
        elbowY = 1.356 + bob - 0.298 * Math.cos(upper);
      if (close)
        limb(
          i % 3 === 1 ? skin : coat,
          elbowX,
          elbowY,
          shoulder,
          0.092,
          0.117,
          0.094,
        );
      const handX = elbowX + 0.29 * Math.sin(lower),
        handY = elbowY - 0.29 * Math.cos(lower);
      limb(
        coat,
        (0.02 + elbowX) / 2,
        (1.356 + bob + elbowY) / 2,
        shoulder,
        0.133,
        0.366,
        0.14,
        upper,
      );
      limb(
        i % 3 === 1 ? skin : coat,
        (elbowX + handX) / 2,
        (elbowY + handY) / 2,
        shoulder,
        0.101,
        0.337,
        0.107,
        lower,
      );
      limb(skin, handX, handY - 0.046, shoulder, 0.089, 0.135, 0.077, lower);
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
      const { d, open } = schedule(t + (scene.userData.offsets?.[2] ?? 0));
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
          roll = 0,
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
            roll,
          );
        }
        if (offset !== 0) {
          const end = Math.sign(offset);
          car(0x1e3845, end * 5.59, 10.88, 0, 0.18, 2.08, 2.74, 0.51 * end);
          car(concrete, end * 5.71, 9.91, 0, 1.21, 0.91, 2.8);
          car(dark, end * 5.68, 9.38, 0, 1.27, 0.26, 2.67);
          for (const side of [-1, 1])
            car(
              end > 0 ? 0xcfffff : 0xff6333,
              end * 6.34,
              9.94,
              side * 0.86,
              0.085,
              0.15,
              0.68,
            );
        }
        car(dark, 0, 9.25, 0, 10.5, 0.3, 2.8);
        car(concrete, 0, 12, 0, 10.35, 0.35, 2.95);
        for (const sign of [-1, 1]) {
          car(dark, sign * 5.1, 10.6, 0, 0.2, 2.5, 2.9);
          car(sky, sign * 5.22, 10, 0, 0.06, 0.1, 2.65);
          for (const side of [-1, 1]) {
            car(concrete, sign * 3, 9.85, side * 1.45, 4.1, 0.9, 0.1);
            if (offset !== 0)
              car(0x183748, sign * 3, 11.1, side * 1.45, 4.1, 1.6, 0.12);
            else {
              // The centre car has open sightlines between frame members.
              car(dark, sign * 3, 11.72, side * 1.45, 4.1, 0.22, 0.12);
              car(0xfff0c9, sign * 3, 11.77, side * 0.99, 3.94, 0.055, 0.11);
              car(0x167975, sign * 3, 9.83, side * 1.03, 3.56, 0.18, 0.54);
              car(dark, sign * 3, 9.58, side * 1.03, 3.48, 0.35, 0.44);
              car(gold, sign * 1.2, 10.6, side * 0.95, 0.05, 2.43, 0.05);
              car(dark, sign * 4.4, 11.14, side * 1.44, 0.09, 1.6, 0.14);
            }
            car(sky, sign * 3, 10.35, side * 1.525, 4.1, 0.08, 0.06);
            for (const pane of [2.33, 3.66])
              car(
                concrete,
                sign * pane,
                11.12,
                side * 1.52,
                0.066,
                1.36,
                0.052,
              );
            car(
              dark,
              sign * (0.5 + (side > 0 ? open : 0)),
              10.64,
              side * 1.585,
              1,
              2.48,
              0.07,
            );
            car(
              gold,
              sign * (0.05 + (side > 0 ? open : 0)),
              10.64,
              side * 1.63,
              0.06,
              2.45,
              0.05,
            );
          }
        }
      }
      const list: WalkerView[] = [...(physics?.guests ?? [])];
      for (const target of pedestrians(
        t,
        x,
        z,
        90,
        physics?.deck,
        t + (scene.userData.offsets?.[2] ?? 0),
      )) {
        const person = physics?.pose(target.id, t) ?? target;
        list.push({
          ...person,
          alert:
            target.deck === undefined &&
            approaching(
              x,
              z,
              scene.userData.carYaw ?? 0,
              scene.userData.carSpeed ?? 0,
              person.x,
              person.z,
            ),
          id: target.id,
          y: target.deck === undefined ? 0 : 9.4,
        });
      }
      residents.draw(
        list,
        t,
        x,
        z,
        scene.userData.rain ?? 0,
        scene.userData.low ?? false,
        (g) =>
          passenger(
            g.id,
            g.x,
            g.y,
            g.z,
            g.yaw,
            g.phase,
            g.speed,
            Math.hypot(g.x - x, g.z - z) < 16,
            t,
            g.stairZ,
            g.slope,
            g.glance,
          ),
      );
      for (const b of [train, people]) {
        b.instanceMatrix.needsUpdate = true;
        if (b.instanceColor) b.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(group);
      for (const sign of signs) {
        sign.material.map?.dispose();
        sign.material.dispose();
        sign.geometry.dispose();
      }
      residents.dispose();
      lighting.dispose();
      luminous.dispose();
      for (const mesh of [people, train, fixed]) mesh.dispose();
      people.material.dispose();
      material.dispose();
      boxes.dispose();
      round.dispose();
    },
  };
}
