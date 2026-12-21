import { cityBounds } from "./metro";
import { models } from "./driving";
import type { Block } from "./types";
export type RoadUser = Block & {
  vertical: boolean;
  sign: number;
  model: number;
  speed: number;
  axis: number;
};
// Keep a clearance interval after amber for vehicles committed to the junction.
export function signal(t: number, vertical: boolean) {
  const phase = (t + (vertical ? 0 : 15)) % 30;
  return phase < 10 ? "green" : phase < 13 ? "amber" : "red";
}
export function fleet(x: number, z: number, existing: RoadUser[] = []) {
  const local = existing.filter(
    (b) => Math.max(Math.abs(b.x - x), Math.abs(b.z - z)) < 240,
  );
  const retained = local.slice();
  for (const vertical of [true, false]) {
    const center = vertical ? x : z,
      along = vertical ? z : x;
    for (
      let axis = Math.ceil((center - 220) / 100) * 100;
      axis <= center + 220;
      axis += 100
    ) {
      if (!axis || Math.abs(axis) >= (vertical ? cityBounds.x : cityBounds.z))
        continue;
      for (const sign of [-1, 1]) {
        const lane = axis + sign * (vertical ? -2.25 : 2.25);
        for (
          let n = Math.floor((along - 220) / 100);
          n <= (along + 220) / 100;
          n++
        ) {
          const seed = Math.abs(7 * n + axis / 100 + sign);
          const u = n * 100 + 30 + (seed % 4) * 11;
          if (
            Math.abs(u) >= (vertical ? cityBounds.z : cityBounds.x) ||
            Math.abs(u - along) > 220 ||
            (Math.abs(u - along) < 10 && Math.abs(lane - center) < 5)
          )
            continue;
          const key = vertical ? "z" : "x";
          if (
            retained.length &&
            (u - along) * sign > -145 &&
            retained.some(
              (b) =>
                b.axis === axis && b.vertical === vertical && b.sign === sign,
            )
          )
            continue;
          if (
            local.some(
              (b) =>
                b.axis === axis &&
                b.vertical === vertical &&
                b.sign === sign &&
                Math.abs(b[key] - u) < 65,
            )
          )
            continue;
          const model = seed % 5,
            { w, d, h } =
              model === 4
                ? { w: 2.6, d: 10, h: 3.2 }
                : { ...models[model], h: 1.8 };
          local.push({
            axis,
            vertical,
            sign,
            model,
            speed: 8,
            x: vertical ? lane : u,
            z: vertical ? u : lane,
            w: vertical ? w : d,
            d: vertical ? d : w,
            h,
          });
        }
      }
    }
  }
  return local;
}
export function advanceFleet(
  vehicles: RoadUser[],
  p: Block,
  dt: number,
  obstacles: Block[],
  time: number,
) {
  for (const b of vehicles) {
    const key = b.vertical ? "z" : "x",
      side = b.vertical ? "x" : "z",
      length = b.vertical ? "d" : "w",
      width = b.vertical ? "w" : "d";
    const nose = b[length] / 2;
    let gap = Infinity;
    const ahead = 100 - ((((b[key] * b.sign) % 100) + 100) % 100);
    const light = signal(time, b.vertical);
    const line = ahead - 10 - nose;
    if (
      line >= -0.001 &&
      (light === "red" || (light === "amber" && line > (b.speed * b.speed) / 9))
    )
      gap = line;
    function check(q: Block) {
      if (Math.abs(q[side] - b[side]) >= (q[width] + b[width]) / 2 + 0.12)
        return;
      const delta = (q[key] - b[key]) * b.sign;
      if (delta > 0) gap = Math.min(gap, delta - nose - q[length] / 2 - 1.5);
    }
    check(p);
    for (const q of obstacles) check(q);
    for (const q of vehicles) {
      check(q);
      if (
        q.vertical !== b.vertical &&
        line >= -0.001 &&
        ahead < 35 &&
        Math.abs(q[side] - b.axis) < 8 + q[width] / 2 &&
        Math.abs(q.axis - b[key] - ahead * b.sign) < 0.01
      )
        gap = Math.min(gap, line);
    }
    gap = Math.max(0, gap);
    const target = Math.min(b.model === 4 ? 10 : 13, Math.sqrt(8 * gap));
    b.speed += Math.max(-6 * dt, Math.min(2.7 * dt, target - b.speed));
    b[key] += b.sign * Math.min(gap, b.speed * dt);
    if (b[key] * b.sign > cityBounds[key] + 8)
      b[key] = -b.sign * (cityBounds[key] + 8);
  }
}
