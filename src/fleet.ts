import { cityBounds } from "./metro";
import type { Block } from "./types";
export type RoadUser = Block & {
  vertical: boolean;
  sign: number;
  model: number;
  speed: number;
  axis: number;
};
export function fleet() {
  const vehicles: RoadUser[] = [];
  for (const vertical of [true, false]) {
    const limit = vertical ? cityBounds.x : cityBounds.z;
    const length = vertical ? cityBounds.z : cityBounds.x;
    for (let axis = vertical ? -4600 : -3800; axis < limit; axis += 400) {
      if (axis === 0 || axis === -600 || axis === 600) continue;
      for (const sign of [-1, 1]) {
        const lane = axis + sign * (vertical ? -3 : 3);
        for (let a = -length + 100; a < length; a += 480) {
          const u = a + (sign > 0 ? 18 : 238);
          vehicles.push({
            vertical,
            sign,
            axis,
            model: 4,
            speed: 10,
            x: vertical ? lane : u,
            z: vertical ? u : lane,
            w: vertical ? 2.6 : 10,
            d: vertical ? 10 : 2.6,
          });
        }
      }
    }
  }
  return vehicles;
}
export function advanceFleet(
  vehicles: RoadUser[],
  p: { x: number; z: number },
  dt: number,
  parking: Block[],
) {
  for (const b of vehicles) {
    const key = b.vertical ? "z" : "x";
    const side = b.vertical ? "x" : "z";
    const occupied = (q: { x: number; z: number }) =>
      Math.abs(q[side] - b[side]) < 3 &&
      Math.abs(q[key] - b[key]) < 11 &&
      (q[key] - b[key]) * b.sign > 0;
    if (occupied(p) || parking.some(occupied)) continue;
    b[key] += dt * b.sign * b.speed;
    if (b[key] * b.sign > cityBounds[key] + 7)
      b[key] = -(cityBounds[key] + 7) * b.sign;
  }
}
