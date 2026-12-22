import * as T from "three";
import { runner } from "./ecology";
import { hash } from "./geo";
import type { Arena, Ruin, Strain } from "./outbreak";
import { parts } from "./parts";

// Dino Survival: the Dead Streets wave system in a fern clearing.
const pack: Strain[] = [
  { name: "Raptor", speed: 2.5, hp: 74, height: 1.7, coat: 0x9a4b28 },
  { name: "Alpha", speed: 1.85, hp: 190, height: 2.3, coat: 0x5b3a52 },
  { name: "Sprinter", speed: 3.3, hp: 52, height: 1.45, coat: 0xb58a34 },
  { name: "Caller", speed: 2.3, hp: 96, height: 1.8, coat: 0x2f7d78 },
  { name: "Pouncer", speed: 2.6, hp: 70, height: 1.6, coat: 0x39424e },
  { name: "Raptor", speed: 2.5, hp: 74, height: 1.7, coat: 0x9a4b28 },
];
export function thicket() {
  const walls: Ruin[] = [];
  const free = (x: number, z: number, r: number) =>
    Math.hypot(x, z) > 11 + r &&
    walls.every(
      (b) =>
        Math.abs(b.x - x) > b.w / 2 + r + 1.6 ||
        Math.abs(b.z - z) > b.d / 2 + r + 1.6,
    );
  for (let i = 0; i < 2600; i++) {
    // Growth is thickest around the starting clearing.
    const reach = i % 5 ? 250 : 640;
    const x = Math.round((hash(i, 301) - 0.5) * reach),
      z = Math.round((hash(i, 302) - 0.5) * reach),
      u = hash(i, 303);
    if (!free(x, z, u < 0.7 ? 1 : 4)) continue;
    // Giant trunks, tree ferns, boulders, fallen logs and old temple walls.
    if (u < 0.36) walls.push({ x, z, w: 2, d: 2, h: 21 + Math.floor(u * 30) });
    else if (u < 0.7)
      walls.push({ x, z, w: 1, d: 1, h: 6 + Math.round(u * 4) });
    else if (u < 0.84) walls.push({ x, z, w: 4, d: 4, h: 2.6 });
    else if (u < 0.94)
      walls.push(
        u < 0.89 ? { x, z, w: 9, d: 1, h: 1.1 } : { x, z, w: 1, d: 9, h: 1.1 },
      );
    else walls.push({ x, z, w: u < 0.97 ? 7 : 1, d: u < 0.97 ? 1 : 7, h: 3.4 });
  }
  return walls;
}
export const jungle = (): Arena => ({
  walls: thicket(),
  strains: pack,
  size: (wave) => Math.min(110, 18 + wave * 10),
  specials: 2,
  bosses: ["Ironhide", "Broodmother", "Nightclaw", "Ember Tyrant"],
  vehicles: false,
  scrap: true,
});

function speckled(base: string, marks: string[], repeat: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = marks[i % marks.length];
    g.fillRect(
      Math.random() * 256,
      Math.random() * 256,
      1 + Math.random() * 3,
      1 + Math.random() * 2,
    );
  }
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function clearing(scene: T.Scene, walls: Ruin[]) {
  scene.background = new T.Color(0x9fc4ad);
  scene.fog = new T.FogExp2(0x8fb49c, 0.02);
  scene.add(new T.HemisphereLight(0xe2f3d8, 0x55603c, 1.7));
  const sun = new T.DirectionalLight(0xffe2ab, 2.5);
  sun.position.set(28, 34, -40);
  scene.add(sun);
  const floor = new T.Mesh(
    new T.PlaneGeometry(710, 710),
    new T.MeshStandardMaterial({
      map: speckled(
        "#4d5a30",
        ["#5d6d36", "#3d4826", "#6a5a38", "#728041"],
        70,
      ),
      roughness: 1,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const o = new T.Object3D(),
    color = new T.Color();
  function scatter(
    geometry: T.BufferGeometry,
    material: T.Material,
    list: {
      x: number;
      y: number;
      z: number;
      s: [number, number, number];
      yaw: number;
      tilt?: number;
      color: number;
    }[],
  ) {
    // Split by region so distant thickets are culled.
    const cells = new Map<string, typeof list>();
    for (const a of list) {
      const key = [Math.floor(a.x / 110), Math.floor(a.z / 110)].join();
      cells.set(key, [...(cells.get(key) ?? []), a]);
    }
    for (const group of cells.values()) {
      const mesh = new T.InstancedMesh(geometry, material, group.length);
      group.forEach((a, i) => {
        o.position.set(a.x, a.y, a.z);
        o.rotation.set(a.tilt ?? 0, a.yaw, 0, "YXZ");
        o.scale.set(...a.s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, color.setHex(a.color));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
  }
  type Items = Parameters<typeof scatter>[2];
  const trunks: Items = [],
    crowns: Items = [],
    rocks: Items = [],
    logs: Items = [],
    ferns: Items = [];
  const greens = [0x3f6b2c, 0x55803a, 0x2f5a34, 0x6b8d3c];
  const b = parts(scene);
  for (const [i, { x, z, w, d, h }] of walls.entries()) {
    const u = hash(i, 411),
      yaw = u * 6.3;
    if (h > 20) {
      trunks.push({ x, y: h / 2, z, s: [1.05, h, 1.05], yaw, color: 0x6b5138 });
      for (let k = 0; k < 6; k++) {
        const r = 4.8 + hash(i, k) * 3;
        crowns.push({
          x: x + Math.cos(k * 1.7 + yaw) * 4.2,
          y: h - 3 + hash(k, i) * 5,
          z: z + Math.sin(k * 1.7 + yaw) * 4.2,
          s: [r, r * 0.55, r],
          yaw: k,
          color: greens[(i + k) % 4],
        });
      }
    } else if (w === 1 && d === 1) {
      trunks.push({ x, y: h / 2, z, s: [0.34, h, 0.34], yaw, color: 0x4e3c2a });
      for (let k = 0; k < 2; k++) {
        const size = 3.4 + u - k * 0.8;
        ferns.push({
          x,
          y: h - 0.35 + k * 0.4,
          z,
          s: [size, size * (0.7 + k * 0.5), size],
          yaw: yaw + k * 0.4,
          color: greens[(i + k) % 4],
        });
      }
    } else if (w === 4)
      rocks.push({ x, y: 0.75, z, s: [2.5, 1.95, 2.4], yaw, color: 0x74776a });
    else if (h === 1.1)
      logs.push({
        x,
        y: 0.48,
        z,
        s: [0.62, 9, 0.62],
        yaw: w > d ? Math.PI / 2 : 0,
        tilt: Math.PI / 2,
        color: 0x5b442d,
      });
    else
      for (let k = 0; k < 4; k++) {
        const top = 3.4 * (0.55 + 0.45 * hash(i, k + 7)),
          at = (k - 1.5) * 1.75;
        b.box(
          x + (w > d ? at : 0),
          top / 2,
          z + (w > d ? 0 : at),
          w > d ? 1.7 : 1,
          top,
          w > d ? 1 : 1.7,
          k % 2 ? 0x8d8a74 : 0x7c7d68,
        );
      }
    for (let k = 0; k < 5; k++) {
      const a = hash(i, k + 20) * 6.3,
        r = Math.max(w, d) / 2 + 0.7 + hash(i, k + 30) * 3.2,
        s = 0.8 + hash(i, k + 40) * 1.1;
      ferns.push({
        x: x + Math.cos(a) * r,
        y: 0,
        z: z + Math.sin(a) * r,
        s: [s, s, s],
        yaw: a * 3,
        color: greens[k % 4],
      });
    }
  }
  b.finish();
  for (let i = 0; i < 2600; i++) {
    const s = 0.5 + hash(i, 503) ** 3 * 2.4;
    ferns.push({
      x: (hash(i, 501) - 0.5) * 300,
      y: 0,
      z: (hash(i, 502) - 0.5) * 300,
      s: [s, s, s],
      yaw: i,
      color: greens[i % 4],
    });
  }
  // A fern is eight arching two-segment fronds in one mesh.
  const fern = new T.BufferGeometry(),
    at: number[] = [];
  for (let k = 0; k < 8; k++) {
    const c = Math.cos(k * 0.785),
      s = Math.sin(k * 0.785);
    const p = (r: number, y: number, w: number) => [
      r * c - w * s,
      y,
      r * s + w * c,
    ];
    const [a, m1, m2, e] = [
      p(0.05, 0.05, 0),
      p(0.55, 0.52, 0.13),
      p(0.55, 0.52, -0.13),
      p(1.1, 0.3, 0),
    ];
    at.push(...a, ...m2, ...m1, ...m1, ...m2, ...e);
  }
  fern.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  fern.computeVertexNormals();
  const leaf = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.85,
  });
  const bark = new T.MeshStandardMaterial({ roughness: 1 });
  scatter(new T.CylinderGeometry(0.7, 1.15, 1, 9), bark, trunks);
  scatter(new T.IcosahedronGeometry(1, 1), leaf, crowns);
  scatter(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ roughness: 1, flatShading: true }),
    rocks,
  );
  scatter(new T.CylinderGeometry(0.82, 0.95, 1, 9), bark, logs);
  scatter(fern, leaf, ferns);
  const cliff = parts(scene);
  for (const s of [-1, 1]) {
    cliff.box(338 * s, 7, 0, 4, 14, 680, 0x59604b);
    cliff.box(0, 7, 338 * s, 680, 14, 4, 0x59604b);
  }
  cliff.finish();
}
// Multiplied with the rust-coloured hide, one tint for each kind.
const hides: [number, number, number][] = [
  [1, 1, 1],
  [0.62, 0.9, 1.9],
  [1.25, 1.9, 1.3],
  [0.42, 2.1, 3.2],
  [0.4, 0.95, 1.5],
  [1, 1, 1],
];
// Near animals are full rigs. mutation marks a boss.
export function raptor(kind: number, member: boolean, mutation?: number) {
  const holder = new T.Group(),
    a = runner(holder, true);
  // The rig stands 2.24 m at its own scale and faces the other way.
  const size = (pack[kind].height / 2.24) * (mutation === undefined ? 1 : 2.2);
  a.root.scale.setScalar(1.24 * size);
  a.root.rotation.y = Math.PI;
  // Keep the long snout out of the player's face.
  a.root.position.z = -0.8 * size;
  a.skin.color.setRGB(...hides[kind]);
  if (member) a.skin.emissive.setHex(0x350c04);
  return {
    root: holder,
    material: a.skin,
    member,
    animate(t: number, reach: boolean) {
      a.trunk.rotation.x = reach ? 0.2 * Math.sin(t * 2.4) : 0;
      a.animate(t * 0.3, !reach, false);
    },
  };
}
// Distant animals in the shared batch: body, neck, head, tail and two legs.
export const outline = (
  coat: number,
  t: number,
  member: boolean,
): [number, number, number, number, number, number, number, number][] => [
  [0, 1.02, 0, 0.4, 0.42, 1, coat, 0],
  [0, 1.42, 0.6, 0.2, 0.52, 0.24, coat, 0.5],
  [0, 1.66, 0.86, 0.22, 0.2, 0.46, member ? 0xc9461f : coat, 0],
  [0, 1.06, -0.86, 0.18, 0.18, 0.9, coat, 0.12],
  [-0.17, 0.46, 0, 0.13, 0.86, 0.18, 0x3b2c20, 0.5 * Math.sin(t * 1.6)],
  [0.17, 0.46, 0, 0.13, 0.86, 0.18, 0x3b2c20, -0.5 * Math.sin(t * 1.6)],
];
