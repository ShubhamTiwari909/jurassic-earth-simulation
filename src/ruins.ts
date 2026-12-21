import * as T from "three";
import { parts } from "./parts";
import { type Ruin, strains, weapons } from "./outbreak";

export function ruins(scene: T.Scene, walls: Ruin[]) {
  scene.background = new T.Color(0xe7af86);
  scene.fog = new T.FogExp2(0xd5a283, 0.012);
  scene.add(new T.HemisphereLight(0xffebd2, 0x857889, 1.85));
  const sun = new T.DirectionalLight(0xffcf8b, 2.6);
  sun.position.set(28, 18, -50);
  scene.add(sun);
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
    if (w === 2) {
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
      box(x, h + 0.14, z, w + 0.8, 0.3, d + 0.8, 0x433d35);
      box(x + 6, h + 1, z, 8, 2, 4, 0x645548);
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
  for (const b of batches.values()) b.finish();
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
export function infected(kind: number) {
  const root = new T.Group(),
    { box, finish } = parts(root),
    { coat, height } = strains[kind];
  const skin = kind === 2 ? 0x272923 : 0x879272;
  root.scale.set(kind === 1 ? 1.38 : 1, height / 1.82, 1);
  box(0, 1.09, 0, 0.6, 0.78, 0.36, coat, 0.18);
  box(0, 1.36, 0.04, 0.67, 0.18, 0.4, coat);
  box(0, 1.59, 0.17, 0.42, 0.42, 0.42, skin, 0.18, -0.12);
  box(0, 1.77, 0.13, 0.44, 0.12, 0.46, kind === 2 ? coat : 0x332c26);
  box(0, 1.49, 0.385, 0.25, 0.09, 0.05, 0x441b12);
  box(-0.11, 1.05, 0.192, 0.13, 0.39, 0.04, 0x532923, 0.22, 0.2);
  const eyes = parts(root, true);
  for (const s of [-1, 1]) {
    eyes.box(0.103 * s, 1.64, 0.39, 0.082, 0.045, 0.04, 0xff7336);
    box(0.36 * s, 1.24, 0.31, 0.18, 0.21, 0.75, coat, s * 0.27);
    box(0.36 * s, 1.24 - s * 0.105, 0.76, 0.155, 0.18, 0.34, skin, s * 0.3);
  }
  eyes.finish();
  finish();
  const legs = [-1, 1].map((s) => {
    const leg = parts(root);
    leg.box(0, -0.34, 0, 0.225, 0.74, 0.25, 0x2b3437);
    leg.box(0, -0.69, 0.055, 0.24, 0.14, 0.37, 0x1c1d1e);
    const mesh = leg.finish();
    mesh.position.set(s * 0.15, 0.77, 0);
    return mesh;
  });
  return { root, legs };
}
export function weapon(parent: T.Object3D, i: number) {
  const { box, finish } = parts(parent),
    accent = weapons[i].color,
    steel = 0x222b32;
  const len = [0.3, 0.56, 0.68, 0.8][i];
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
