import * as T from "three";
import { height, river } from "./geo";
import type { Pose } from "./navigation";
import { launch } from "./soaring";

// A timed flight down Mist gorge. Rings follow the river bends.
export type Ring = { x: number; y: number; z: number; nx: number; nz: number };
export const radius = 10;
const first = 560,
  spacing = 48,
  total = 13;
export const rings: Ring[] = Array.from({ length: total }, (_, i) => {
  const z = first + i * spacing,
    x = river(z),
    dx = river(z + 12) - river(z - 12),
    n = Math.hypot(dx, 24);
  return {
    x,
    z,
    y: height("earth", x, z) + 46 + 9 * Math.sin(i * 1.25),
    nx: dx / n,
    nz: 24 / n,
  };
});
export const missPenalty = 4;
export type Run = { next: number; time: number; missed: number };
export function begin(p: Pose): Run {
  const a = rings[0];
  delete p.depth;
  Object.assign(p, {
    x: a.x - a.nx * 62,
    z: a.z - a.nz * 62,
    yaw: Math.atan2(-a.nx, -a.nz),
    pitch: -0.17,
    mount: "sky",
  });
  p.air = launch(p, true);
  p.air.y = a.y;
  return { next: 0, time: 0, missed: 0 };
}
// Call with the position before and after a flight step.
export function advance(
  r: Run,
  from: { x: number; z: number },
  p: Pose,
  dt: number,
): "hit" | "miss" | "done" | undefined {
  r.time += dt;
  const q = rings[r.next];
  if (!q || !p.air) return;
  const side = (a: { x: number; z: number }) =>
    (a.x - q.x) * q.nx + (a.z - q.z) * q.nz;
  if (side(from) >= 0 || side(p) < 0) return;
  const lateral = (p.x - q.x) * q.nz - (p.z - q.z) * q.nx,
    hit = Math.hypot(lateral, p.air.y - q.y) < radius;
  if (!hit) {
    r.missed++;
    r.time += missPenalty;
  }
  r.next++;
  return r.next === rings.length ? "done" : hit ? "hit" : "miss";
}
export function record(time: number, key = "wb-rings") {
  let best = Infinity;
  try {
    const saved = Number(localStorage.getItem(key));
    if (saved > 0) best = saved;
    if (time < best) localStorage.setItem(key, time.toFixed(2));
  } catch {}
  return Math.min(best, time);
}
export function gates(scene: T.Scene) {
  const geo = new T.TorusGeometry(radius, 0.42, 8, 48);
  const paint = [0xffcf5c, 0x8fe9ff, 0x6dff9d].map(
    (color) =>
      new T.MeshBasicMaterial({ color, transparent: true, fog: false }),
  );
  paint[1].opacity = 0.42;
  paint[2].opacity = 0.2;
  const meshes = rings.map((r) => {
    const m = new T.Mesh(geo, paint[1]);
    m.position.set(r.x, r.y, r.z);
    m.rotation.y = Math.atan2(r.nx, r.nz);
    m.visible = false;
    scene.add(m);
    return m;
  });
  return {
    update(run: Run | undefined, t: number) {
      meshes.forEach((m, i) => {
        m.visible = !!run && i >= run.next - 1 && i < run.next + 4;
        if (!run) return;
        m.material = paint[i < run.next ? 2 : i === run.next ? 0 : 1];
        m.scale.setScalar(i === run.next ? 1 + 0.025 * Math.sin(t * 6) : 1);
      });
    },
    dispose() {
      meshes.forEach((m) => m.removeFromParent());
      geo.dispose();
      paint.forEach((m) => m.dispose());
    },
  };
}
