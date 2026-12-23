import * as T from "three";
import { parts } from "./parts";
import {
  type Ruin,
  strains,
  weapons,
  grenade,
  rocket,
  lengths,
} from "./outbreak";

export function ruins(scene: T.Scene, walls: Ruin[]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#494744";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 20000; i++) {
    ctx.fillStyle = i % 2 ? "#fff1" : "#0003";
    ctx.fillRect(
      Math.random() * 256,
      Math.random() * 256,
      1 + Math.random() * 2,
      1,
    );
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(90, 90);
  texture.colorSpace = T.SRGBColorSpace;
  const road = new T.Mesh(
    new T.PlaneGeometry(710, 710),
    new T.MeshStandardMaterial({ map: texture }),
  );
  road.receiveShadow = true;
  road.rotation.x = -Math.PI / 2;
  scene.add(road);
  const batches = new Map<string, ReturnType<typeof parts>>();
  function batch(x: number, z: number) {
    const key = [Math.floor(x / 112), Math.floor(z / 112)].join();
    if (!batches.has(key)) batches.set(key, parts(scene));
    return batches.get(key)!;
  }
  for (const { x, z, w, h, d } of walls) {
    const { box } = batch(x, z);
    if (h === 6) {
      box(x, h / 2, z, w, h, d, 0x4f5955);
      box(x, 1, z, w + 0.04, 0.35, d + 0.04, 0xe6ad46);
      if (d === 37 && (x - 46) % 56 === 0) {
        const cx = x - 18;
        box(cx, 0.025, z, 37, 0.05, 37, 0x64615b);
        for (let i = -1; i <= 1; i++)
          box(cx + i * 13, 6, z, 11, 0.24, 38, 0x333d42);
        for (const sign of [-1, 1]) {
          box(cx, 5, z + sign * 18, 5, 2, 1, 0x283a38);
          box(cx, 4.3, z + sign * 18, 4, 0.24, 1.3, 0xffca50);
          for (let j = -2; j <= 2; j++)
            box(cx, 5.8, z + j * 8, 37, 0.4, 0.4, 0x332d25);
        }
      }
    } else if (w === 2.5) {
      for (const sign of [-1, 1])
        box(x, 1.35, z + sign * 6.8, w, h, 0.2, 0x374047);
      for (let i = 0; i < 4; i++) {
        box(x, i * 0.8 + 0.2, z, w, 0.12, d, 0x864b2b);
        for (let j = -4; j <= 4; j++)
          if ((i + j) % 3)
            box(x, i * 0.8 + 0.55, z + j * 1.3, 2.2, 0.6, 1, 0x917154);
      }
    } else if (w === 2) {
      box(x, 0.62, z, 2, 0.72, 5, 0x703e30);
      box(x, 1.15, z, 1.8, 0.62, 2.85, 0x252d30);
      box(x, 1.5, z, 1.9, 0.09, 2.7, 0x985844, 0.06);
      for (const s of [-1, 1]) {
        for (const j of [-1, 1])
          box(x + s * 0.93, 0.32, z + 1.55 * j, 0.26, 0.63, 0.71, 0x1c1a1b);
        box(x + 0.63 * s, 0.71, z + 2.53, 0.45, 0.21, 0.09, 0xb1522a);
      }
    } else if (w === 6) {
      box(x, 0.6, z, 6, 1.2, 1, 0x78786f);
      for (let i = -2; i <= 2; i++)
        box(x + i, 0.8, z, 0.52, 0.66, 1.06, 0xed9738, 0, 0.45);
    } else {
      box(
        x,
        h / 2,
        z,
        w,
        h,
        d,
        [0x72564a, 0x656565, 0x95836c, 0x6b716a][(h / 4) % 4],
      );
      box(x, 0.065, z, w + 3, 0.13, d + 3, 0x81756b);
      // Climbable roofs are drawn with the rest of what can be climbed.
      if (h > 24) {
        box(x, h + 0.14, z, w + 0.8, 0.3, d + 0.8, 0x433d35);
        box(x + 6, h + 1, z, 8, 2, 4, 0x645548);
      }
      for (const sign of [-1, 1]) {
        for (let j = -16; j <= 16; j += 4) {
          for (let y = 2; y < h; y += 4) {
            if (Math.random() < 0.09) continue;
            const c = Math.random() < 0.8 ? 0x1b2426 : 0x384445;
            box(x + j, y, z + 19 * sign, 2.5, 2.6, 0.2, c);
            box(x + 19 * sign, y, z + j, 0.2, 2.6, 2.5, c);
            if (y < 5) {
              box(
                x + j,
                y,
                z + 19.2 * sign,
                3,
                0.37,
                0.18,
                0x856143,
                0,
                Math.random() - 0.5,
              );
              box(
                x + 19.2 * sign,
                y,
                z + j,
                0.18,
                0.37,
                3,
                0x644934,
                Math.random() - 0.5,
              );
            }
          }
        }
        box(x, 4.05, z + 19.4 * sign, 38, 0.32, 1.5, 0x393637);
        box(x + 19.4 * sign, 4.05, z, 1.5, 0.32, 38, 0x393637);
        box(
          x + 18 * sign,
          3,
          z + 20 * sign,
          0.15,
          6,
          0.15,
          0x2a302e,
          0.12 * sign,
        );
        box(x + 18 * sign, 6, z + 21 * sign, 0.44, 0.15, 1.4, 0x252823);
        for (let j = 0; j < 24; j++) {
          const rx = x + Math.random() * 36 - 18,
            rz = z + sign * (18.98 + Math.random() * 2);
          box(
            rx,
            0.3,
            rz,
            0.38,
            Math.random() * 1.6,
            0.5,
            0x505327,
            0.4,
            Math.random() - 0.5,
          );
          box(rx, 0.07, rz + sign * 2, 0.6, 0.14, 0.4, 0x6a6253, 0.12, 0.03, j);
        }
      }
    }
  }
  for (let i = -6; i <= 6; i++)
    for (let j = -41; j <= 41; j++) {
      batch(i * 56, j * 8).box(i * 56, 0.014, j * 8, 0.16, 0.02, 3, 0xc4a359);
      batch(j * 8, i * 56).box(j * 8, 0.014, i * 56, 3, 0.02, 0.16, 0xc4a359);
    }
  for (const s of [-1, 1]) {
    batch(0, 0).box(337 * s, 3, 0, 2, 6, 676, 0x565249);
    batch(0, 0).box(0, 3, 337 * s, 676, 6, 2, 0x565249);
  }
  for (const b of batches.values()) {
    const mesh = b.finish();
    mesh.castShadow = mesh.receiveShadow = true;
  }
  // Faded wayfinding at intersections.
  for (const [i, name] of [
    "MERCY  +",
    "EAST DOCKS",
    "ZONE  07",
    "UNION RAIL",
  ].entries()) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 96;
    const g = c.getContext("2d")!;
    g.fillStyle = ["#803526", "#21494d", "#312d26", "#433c32"][i];
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = "#e4d7aa";
    g.font = "bold 58px monospace";
    g.textAlign = "center";
    g.fillText(name, 256, 69);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({ map });
    walls
      .filter((b) => b.w === 38)
      .forEach(({ x, z }, j) => {
        if (j % 4 !== i) return;
        const sign = new T.Mesh(new T.PlaneGeometry(10, 1.88), mat);
        sign.position.set(x - 13, 5.72, z + 19.3);
        scene.add(sign);
      });
  }
}
export function infected(kind: number, member: boolean, mutation?: number) {
  const root = new T.Group(),
    { height, coat } = strains[kind];
  const scale = height / 1.82;
  root.scale.set(scale * (kind === 1 ? 1.28 : 1), scale, scale);
  const skin = [0x929879, 0x858875, 0xaaa17b, 0xc57895, 0x6aafa2, 0xaab854][
      kind
    ],
    dark = 0x25252a,
    bruise = 0x602e27;
  const shape = new T.SphereGeometry(1, 10, 7);
  const material = new T.MeshStandardMaterial({ roughness: 0.94 });
  // Each joint carries a batch of overlapping anatomical volumes.
  function joint(parent: T.Group, x: number, y: number, z: number) {
    const pivot = new T.Group();
    parent.add(pivot);
    pivot.position.set(x, y, z);
    const pieces: { matrix: T.Matrix4; color: T.Color }[] = [];
    function form(
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      tilt = 0,
      roll = 0,
    ) {
      const o = new T.Object3D();
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.rotation.set(tilt, 0, roll);
      o.updateMatrix();
      pieces.push({ matrix: o.matrix, color: new T.Color(color) });
    }
    function finish() {
      const mesh = new T.InstancedMesh(shape, material, pieces.length);
      pieces.forEach((p, i) => {
        mesh.setMatrixAt(i, p.matrix);
        mesh.setColorAt(i, p.color);
      });
      pivot.add(mesh);
      return pivot;
    }
    return { form, finish, pivot };
  }
  const torso = joint(root, 0, 0.87, 0),
    b = torso.form;
  b(dark, 0, 0.025, 0, 0.207, 0.153, 0.145);
  b(coat, 0, 0.24, 0, 0.197, 0.299, 0.145);
  b(coat, 0, 0.453, 0.045, 0.267, 0.211, 0.163, 0.24);
  b(skin, 0, 0.643, 0.104, 0.084, 0.155, 0.086, 0.46);
  for (let i = 0; i < 9; i++)
    b(
      i % 2 ? bruise : 0x392c27,
      0.087 + 0.045 * Math.cos(i * 3),
      0.48 - i * 0.036,
      0.202 - i * 0.008,
      0.038,
      0.055,
      0.019,
      0.14,
      i,
    );
  const head = joint(torso.pivot, 0, 0.743, 0.177),
    f = head.form;
  f(skin, 0, 0.015, 0, 0.136, 0.173, 0.146);
  f(skin, 0, -0.074, 0.047, 0.111, 0.109, 0.105);
  f(0x311d19, 0, -0.107, 0.14, 0.072, 0.043, 0.021);
  f(skin, 0, -0.151, 0.108, 0.078, 0.041, 0.058);
  f(0x717456, 0, -0.04, 0.157, 0.025, 0.048, 0.031);
  f(kind === 2 ? coat : 0x33312b, 0, 0.096, -0.038, 0.146, 0.106, 0.146);
  for (let i = -2; i <= 2; i++)
    f(0xdac49d, i * 0.019, -0.09, 0.16, 0.009, 0.012, 0.006);
  const limbs = [-1, 1].map((s) => {
    f(0x38312b, s * 0.057, 0.006, 0.13, 0.051, 0.037, 0.024);
    f(0xffce75, s * 0.057, 0.002, 0.152, 0.022, 0.014, 0.01);
    f(0x606248, s * 0.058, 0.038, 0.129, 0.067, 0.021, 0.035, 0, s * 0.23);
    f(skin, s * 0.132, -0.023, 0, 0.026, 0.047, 0.021);
    if (kind === 2) f(coat, s * 0.126, 0.025, -0.044, 0.052, 0.17, 0.148);
    if (kind === 1) b(dark, 0.217 * s, 0.51, 0, 0.124, 0.111, 0.168);
    const arm = joint(torso.pivot, 0.247 * s, 0.462, 0.043);
    arm.form(coat, 0, -0.132, 0, 0.092, 0.229, 0.099);
    if (member) arm.form(0xdf4123, 0, -0.187, 0, 0.096, 0.054, 0.099);
    arm.form(skin, 0, -0.443, 0.071, 0.062, 0.196, 0.065, -0.39);
    arm.form(skin, 0, -0.621, 0.13, 0.056, 0.084, 0.041);
    for (let i = -2; i <= 2; i++)
      arm.form(
        skin,
        i * 0.022,
        -0.701,
        0.152,
        0.011,
        0.062,
        0.014,
        -0.41,
        i * 0.06,
      );
    const leg = joint(root, 0.115 * s, 0.87, 0);
    leg.form(dark, 0, -0.207, 0.023, 0.107, 0.282, 0.117, -0.12);
    leg.form(
      kind === 2 ? coat : 0x354047,
      0,
      -0.606,
      0.021,
      0.082,
      0.261,
      0.089,
      0.12,
    );
    leg.form(0x241f1c, 0, -0.795, 0.049, 0.091, 0.086, 0.169);
    return { arm: arm.finish(), leg: leg.finish(), s };
  });
  if (kind === 3) f(0x4d1026, 0, -0.09, 0.17, 0.09, 0.095, 0.022);
  if (kind === 4)
    for (const side of [-1, 1])
      b(coat, side * 0.18, 0.51, -0.11, 0.065, 0.24, 0.075, -0.6);
  if (kind === 5)
    for (let i = -1; i <= 1; i++)
      b(0xcaff39, i * 0.12, 0.3, 0.16, 0.12, 0.17, 0.14);
  if (mutation !== undefined) {
    root.scale.multiplyScalar(2.2);
    const glow = [0xff5a21, 0xa3f944, 0xad81ff][mutation];
    const armor = 0x29282b;
    for (const s of [-1, 1]) {
      b(armor, 0.26 * s, 0.49, 0, 0.17, 0.15, 0.22);
      for (let j = 0; j < 3; j++) {
        const size = mutation === 1 ? 0.13 : 0.055;
        b(
          glow,
          s * (0.23 + 0.065 * j),
          0.61 - j * 0.044,
          0,
          size,
          mutation === 1 ? 0.14 : 0.23,
          size,
          0,
          -s * (0.28 + 0.35 * j),
        );
      }
      f(glow, s * 0.057, 0.008, 0.16, 0.049, 0.024, 0.022);
      if (mutation !== 1)
        f(
          0xf8d09b,
          0.14 * s,
          0.17,
          0,
          0.047,
          mutation === 0 ? 0.25 : 0.13,
          0.05,
          0,
          -s * 0.42,
        );
    }
    for (let j = 0; j < 4; j++)
      b(glow, 0, 0.44 - j * 0.09, 0.206, 0.17 - 0.025 * j, 0.023, 0.044);
  }
  head.finish();
  torso.finish();
  function animate(t: number, reach: boolean, recoil = 0) {
    const lunge = reach ? Math.max(0, Math.sin(2 * t)) ** 3 : 0;
    const stride = Math.sin(t) * (reach ? 0.05 : 0.34);
    root.rotation.z = Math.cos(t * 0.5) * 0.047;
    torso.pivot.rotation.set(
      0.13 + 0.05 * Math.sin(t) + 0.2 * lunge - 0.39 * recoil,
      stride * 0.33,
      0.06,
    );
    head.pivot.rotation.set(
      -0.13 + 0.08 * Math.sin(t * 0.73) - 0.23 * recoil,
      Math.sin(t * 0.64) * 0.13,
      -0.16,
    );
    for (const { arm, leg, s } of limbs) {
      leg.rotation.x = s * stride;
      leg.position.y =
        0.87 - 0.04 * Math.abs(stride) + 0.041 * Math.max(0, s * Math.cos(t));
      arm.rotation.set(
        (reach ? -1.32 - 0.39 * lunge : -1.02) +
          0.62 * recoil +
          s * (stride * 0.64 + 0.27),
        0,
        s * 0.12,
      );
    }
  }
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
  });
  return { root, animate, member, material };
}
export function weapon(parent: T.Object3D, i: number) {
  const { box, finish } = parts(parent),
    accent = weapons[i].color,
    steel = 0x222b32;
  const len = lengths[i];
  if (i === grenade) {
    box(0, 0, 0, 0.13, 0.17, 0.13, 0x374431);
    for (let n = -1; n <= 1; n++)
      box(0, n * 0.054, 0, 0.143, 0.041, 0.143, 0x667542);
    box(0, 0.11, 0, 0.078, 0.052, 0.076, steel);
    box(0.058, 0.15, 0, 0.17, 0.016, 0.03, accent, 0, -0.18);
    return finish();
  }
  if (i === rocket) {
    box(0, 0, -0.29, 0.19, 0.19, 1.01, 0x4c5641);
    for (const z of [0.12, -0.52, -0.76])
      box(0, 0, z, 0.22, 0.22, 0.064, steel);
    box(0, 0.125, -0.3, 0.08, 0.13, 0.06, accent);
    box(0, -0.155, 0, 0.09, 0.17, 0.11, steel);
    box(0, 0, -0.68, 0.196, 0.196, 0.08, accent);
    return finish();
  }
  if (i === 5) box(-0.07, -0.13, -0.1, 0.22, 0.18, 0.2, 0x38404a);
  if (i === 4) box(0, 0.1, -0.09, 0.08, 0.05, 0.1, accent);
  box(0, 0, 0, 0.104, 0.12, 0.29, steel);
  box(0, 0.047, -0.02, 0.109, 0.036, 0.32, accent);
  box(0, -0.11, 0.075, 0.086, 0.19, 0.1, 0x453836, -0.16);
  box(0, 0.028, -len / 2, 0.056, 0.057, len, steel);
  box(0, 0.028, -len, 0.069, 0.069, 0.066, 0x17181a);
  if (i > 0) {
    box(0, -0.035, -0.26, 0.114, 0.094, 0.26, i === 2 ? 0xa65326 : steel);
    box(0, -0.12, -0.084, 0.074, 0.18, 0.12, steel, 0.17);
    for (let k = 0; k < 6; k++)
      box(0, 0.024, -0.182 - k * 0.035, 0.088, 0.055, 0.012, accent);
  }
  if (i === 3) box(0, 0.115, -0.03, 0.076, 0.09, 0.31, 0x10151c);
  for (const s of [-1, 1])
    box(s * 0.039, 0.08, 0.1, 0.015, 0.038, 0.036, steel);
  return finish();
}
