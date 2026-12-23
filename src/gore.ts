import * as T from "three";
import type { Blow } from "./blow";

// Blood is a choice. Off swaps it for dust, Mild keeps it dark and sparse.
export const levels = ["Off", "Mild", "Full"] as const;
const key = "wb-blood";
export function savedLevel() {
  try {
    const i = levels.indexOf(localStorage.getItem(key) as "Mild");
    return i < 0 ? 1 : i;
  } catch {
    return 1;
  }
}
export function saveLevel(level: number) {
  try {
    localStorage.setItem(key, levels[level]);
  } catch {}
}
const drops = 260,
  marks = 90;
function blot() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#fff";
  // One uneven puddle with smaller drops around it.
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      far = i < 26 ? 8 + ((i * 7) % 17) : 36 + ((i * 11) % 20),
      r = i < 26 ? 9 + ((i * 5) % 10) : 1.2 + ((i * 3) % 4);
    ctx.beginPath();
    ctx.arc(64 + Math.cos(a) * far, 64 + Math.sin(a) * far, r, 0, 7);
    ctx.fill();
  }
  return new T.CanvasTexture(canvas);
}
export function gore(scene: T.Scene) {
  const spray = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      new T.MeshStandardMaterial({ roughness: 0.4 }),
      drops,
    ),
    alphaMap = blot(),
    pools = new T.InstancedMesh(
      new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({
        alphaMap,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        roughness: 0.32,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      marks,
    );
  for (const mesh of [spray, pools]) {
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
  }
  pools.receiveShadow = true;
  const list: {
    p: T.Vector3;
    v: T.Vector3;
    size: number;
    life: number;
    floor: number;
  }[] = [];
  const stains: {
    x: number;
    y: number;
    z: number;
    turn: number;
    size: number;
    age: number;
    grow: number;
    life: number;
  }[] = [];
  const part = new T.Object3D(),
    color = new T.Color(),
    tones = [0x6d675c, 0x3d0f0c, 0x5e0907];
  let level = 1;
  const some = (a: number, b: number) => a + (b - a) * Math.random();
  function stain(
    x: number,
    y: number,
    z: number,
    size: number,
    grow: number,
    life: number,
  ) {
    if (!level) return;
    if (stains.length >= marks) stains.shift();
    stains.push({ x, y, z, size, grow, life, age: 0, turn: some(0, 6.28) });
  }
  return {
    set(next: number) {
      level = next;
      list.length = stains.length = 0;
      (spray.material as T.MeshStandardMaterial).color.setHex(tones[level]);
      (pools.material as T.MeshStandardMaterial).color.setHex(tones[level]);
    },
    strike(b: Blow, floor: number, killed: boolean) {
      const strong = (b.zone === "head" ? 1.6 : 1) * (killed ? 1.4 : 1),
        count = Math.round([5, 6, 15][level] * strong);
      for (let i = 0; i < count && list.length < drops; i++) {
        // Most of it follows the shot, some comes back.
        const way = i % 4 ? some(0.8, 3.4) : some(-1.4, -0.4);
        list.push({
          p: new T.Vector3(b.x, b.y, b.z),
          v: new T.Vector3(
            b.dx * way + some(-0.8, 0.8),
            some(0.2, 2.1),
            b.dz * way + some(-0.8, 0.8),
          ),
          size: some(0.008, level === 2 ? 0.03 : 0.021),
          life: 1.2,
          floor,
        });
      }
    },
    // A puddle spreads under a body that has come to rest.
    settle(x: number, y: number, z: number, life: number) {
      stain(
        x,
        y,
        z,
        level === 2 ? some(0.65, 0.95) : some(0.36, 0.55),
        5,
        life,
      );
    },
    step(dt: number) {
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i];
        a.v.y -= 9.81 * dt;
        a.p.addScaledVector(a.v, dt);
        a.life -= dt;
        const landed = a.p.y < a.floor + 0.01;
        if (landed && level === 2 && a.size > 0.02)
          stain(a.p.x, a.floor, a.p.z, some(0.05, 0.13), 0.05, 14);
        if (landed || a.life <= 0) list.splice(i, 1);
      }
      for (let i = stains.length - 1; i >= 0; i--)
        if ((stains[i].age += dt) > stains[i].life) stains.splice(i, 1);
    },
    draw() {
      list.forEach((a, i) => {
        part.position.copy(a.p);
        part.rotation.set(0, 0, 0);
        part.scale.setScalar(a.size * Math.min(1, a.life * 3));
        part.updateMatrix();
        spray.setMatrixAt(i, part.matrix);
      });
      stains.forEach((a, i) => {
        const ease =
          (0.25 + 0.75 * (1 - Math.exp((-3 * a.age) / a.grow))) *
          Math.min(1, (a.life - a.age) / 1.5);
        part.position.set(a.x, a.y + 0.012 + (i % 8) * 0.0008, a.z);
        part.rotation.set(0, a.turn, 0);
        part.scale.setScalar(Math.max(0.001, a.size * ease));
        part.updateMatrix();
        pools.setMatrixAt(i, part.matrix);
        pools.setColorAt(i, color.setScalar(0.8 + 0.2 * ((i * 0.37) % 1)));
      });
      spray.count = list.length;
      pools.count = stains.length;
      spray.instanceMatrix.needsUpdate =
        pools.instanceMatrix.needsUpdate = true;
      if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
    },
    dispose: () => alphaMap.dispose(),
  };
}
