import { Vector3 } from "three";
// Pelvis, chest, head, elbows, hands, knees and boots. Cross braces keep the legs apart.
const rest = [
  [0, 0.87, 0],
  [0, 1.4, 0],
  [0, 1.71, 0.06],
  [-0.32, 1.16, 0.1],
  [0.32, 1.16, 0.12],
  [-0.38, 1, 0.4],
  [0.42, 0.98, 0.38],
  [-0.15, 0.49, 0.09],
  [0.15, 0.48, 0.14],
  [-0.18, 0.1, 0],
  [0.2, 0.1, 0.05],
].map(([x, y, z]) => new Vector3(x, y, z));
const edges = [
  [0, 1],
  [1, 2],
  [1, 3],
  [1, 4],
  [3, 5],
  [4, 6],
  [0, 7],
  [0, 8],
  [7, 9],
  [8, 10],
  [7, 8],
  [3, 4],
  [0, 2],
].map(([i, j]) => ({ i, j, length: rest[i].distanceTo(rest[j]) }));
const delta = new Vector3();
export class Fall {
  points = rest.map(() => new Vector3());
  last = rest.map(() => new Vector3());
  age = Infinity;
  scale = 1;
  coat = 0;
  kind = 0;
  id = 0;
  start(
    x: number,
    z: number,
    yaw: number,
    height: number,
    coat: number,
    kind = 0,
    id = 0,
  ) {
    this.kind = kind;
    this.id = id;
    this.age = 0;
    this.scale = height / 1.82;
    this.coat = coat;
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    rest.forEach((v, i) => {
      const p = this.points[i].set(
        x + (v.x * c + v.z * s) * this.scale,
        v.y * this.scale,
        z + (v.z * c - v.x * s) * this.scale,
      );
      this.last[i].copy(p);
      const kick = 0.026 * v.y;
      this.last[i].x += s * kick;
      this.last[i].z += c * kick;
    });
  }
  step() {
    this.age += 1 / 60;
    this.points.forEach((p, i) => {
      const prev = this.last[i];
      delta.subVectors(p, prev).multiplyScalar(p.y <= 0.101 ? 0.65 : 0.994);
      prev.copy(p);
      p.add(delta);
      p.y -= 9.81 / 3600;
    });
    for (let k = 0; k < 5; k++) {
      for (const { i, j, length } of edges) {
        const a = this.points[i],
          b = this.points[j];
        delta.subVectors(b, a);
        delta.multiplyScalar(
          0.5 * (1 - (length * this.scale) / Math.max(0.0001, delta.length())),
        );
        a.add(delta);
        b.sub(delta);
      }
      for (const p of this.points) p.y = Math.max(0.1, p.y);
    }
  }
}
export function falls() {
  const pool = Array.from({ length: 6 }, () => new Fall());
  let carry = 0;
  const up = new Vector3(0, 1, 0);
  return {
    pool,
    tick(dt: number, enabled: boolean) {
      if (!enabled) {
        for (const a of pool) a.age = Infinity;
        carry = 0;
        return;
      }
      carry += dt;
      while (carry >= 1 / 60) {
        carry -= 1 / 60;
        for (const a of pool) if (a.age < 2) a.step();
      }
    },
    draw(part: import("three").Object3D, emit: (color: number) => void) {
      for (const a of pool)
        if (a.age < 2) {
          for (let k = 0; k < 10; k++) {
            const { i, j } = edges[k],
              p = a.points[i],
              q = a.points[j];
            delta.subVectors(q, p);
            const radius =
              (k === 0 ? 0.29 : k === 1 ? 0.17 : 0.112) *
              a.scale *
              Math.min(1, (2 - a.age) * 3);
            part.position.lerpVectors(p, q, 0.5);
            part.scale.set(radius, delta.length() * 0.67, radius * 0.85);
            part.quaternion.setFromUnitVectors(up, delta.normalize());
            emit(
              k === 1 || k === 4 || k === 5
                ? 0x848b68
                : k < 4
                  ? a.coat
                  : 0x28303a,
            );
          }
        }
    },
  };
}
