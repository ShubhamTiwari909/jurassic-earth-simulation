import * as T from "three";
import { model } from "./assets";
import { rig } from "./avatar";

export interface WalkerView {
  alert?: boolean;
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  phase: number;
  speed: number;
  stairZ?: number;
  slope?: number;
  glance?: number;
}
// Pairs pause beside the walkway. One talks while the other listens, then they switch.
export function expression(
  p: WalkerView,
  t: number,
  x: number,
  z: number,
  rain: number,
) {
  const dx = x - p.x,
    dz = z - p.z,
    d = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz) - p.yaw - Math.PI / 2;
  const look = Math.atan2(Math.sin(angle), Math.cos(angle));
  const notice = Math.max(0, 1 - d / 4) * Math.max(0, 1 - Math.abs(look) / 2.4);
  const chatting = p.id >= 90 && p.id < 100;
  const turn = Math.sin(t * 1.36 + Math.floor(p.id / 2)) * (p.id % 2 ? 1 : -1);
  const speak = chatting ? Math.max(0, turn) : 0;
  return {
    look: Math.max(
      -0.75,
      Math.min(
        0.75,
        look * notice * 1.9 + (p.glance ?? 0) + 0.08 * Math.sin(t + p.id),
      ),
    ),
    nod:
      rain * 0.25 +
      (chatting ? 0.09 * Math.sin(t * 4) * Math.max(0, -turn) : 0),
    gesture: p.alert
      ? 1.35
      : Math.max(speak * (0.77 + 0.17 * Math.cos(t * 7)), rain * 0.86),
  };
}
const shirts = [0x367782, 0x93492d, 0x2c486d, 0xc68e36, 0x426246, 0x793b65];
export function actor(root: T.Object3D) {
  const animate = rig(root),
    cloth: T.MeshStandardMaterial[] = [],
    skin: T.MeshStandardMaterial[] = [];
  root.traverse((m) => {
    if (!(m instanceof T.Mesh)) return;
    if (
      ["Purple", "Orange", "Skin", "LightBlue", "Grey"].includes(
        m.material.name,
      )
    ) {
      const mat = (m.material = m.material.clone());
      if (mat.name === "Skin") skin.push(mat);
      else cloth.push(mat);
    }
  });
  return { root, animate, cloth, skin, nextPose: 0, id: -1 };
}
export function crowd(scene: T.Scene) {
  const names = ["commuter", "local"];
  const pools = names.map(() => [] as ReturnType<typeof actor>[]);
  const pending = [false, false];
  let disposed = false;
  function request(i: number) {
    if (pending[i] || typeof window === "undefined") return;
    pending[i] = true;
    model(names[i])
      .then(({ root }) => {
        if (disposed) return;
        const item = actor(root);
        root.visible = false;
        scene.add(root);
        pools[i].push(item);
        pending[i] = false;
      })
      .catch(() => console.warn("Using instanced pedestrian fallback"));
  }
  return {
    draw(
      list: WalkerView[],
      t: number,
      x: number,
      z: number,
      rain: number,
      low: boolean,
      fallback: (p: WalkerView) => void,
    ) {
      for (const pool of pools)
        for (const item of pool) item.root.visible = false;
      const used = [0, 0];
      const distance = (p: WalkerView) => Math.hypot(x - p.x, z - p.z);
      let count = 0;
      for (const p of list.sort((a, b) => distance(a) - distance(b))) {
        const i = p.id % 2;
        if (
          p.slope ||
          distance(p) > (low ? 11 : 18) ||
          count >= (low ? 4 : 8)
        ) {
          fallback(p);
          continue;
        }
        const item = pools[i][used[i]];
        if (!item) {
          request(i);
          fallback(p);
          continue;
        }
        count++;
        used[i]++;
        const { root, animate } = item;
        if (item.id !== p.id) {
          item.id = p.id;
          item.nextPose = 0;
          item.cloth.forEach((m, j) =>
            m.color.setHex(shirts[(p.id + 3 * j) % shirts.length]),
          );
          item.skin.forEach((m) =>
            m.color.setHex([0xb57550, 0xf5b68b, 0x89523c, 0xe5a17a][p.id % 4]),
          );
          const height = 0.91 + ((p.id * 7) % 10) * 0.009,
            width = height * (0.93 + (p.id % 5) * 0.035);
          root.scale.set(width, height, width);
        }
        root.visible = true;
        root.position.set(
          p.x,
          p.y + 0.025 * Math.abs(Math.sin(p.phase)) * Math.min(1, p.speed),
          p.z,
        );
        root.rotation.y = p.yaw + Math.PI / 2;
        // Translate every frame. Throttle joint work only for distant walkers.
        const fullRate = p.alert || distance(p) < 7 || p.stairZ !== undefined;
        if (!fullRate && t < item.nextPose && item.nextPose - t < 0.1) continue;
        item.nextPose = t + 1 / (low ? 15 : 24);
        const e = expression(p, t, x, z, rain);
        animate(
          p.phase,
          p.speed,
          0,
          false,
          t + p.id,
          0,
          e.look,
          e.nod,
          e.gesture,
        );
      }
      scene.userData.rigged = count;
    },
    dispose() {
      disposed = true;
      for (const pool of pools)
        for (const a of pool) {
          a.root.removeFromParent();
          for (const m of [...a.cloth, ...a.skin]) m.dispose();
          a.root.traverse((m) => {
            if (m instanceof T.SkinnedMesh) m.skeleton.dispose();
          });
        }
    },
  };
}
