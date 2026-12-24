// Ten hidden ramps. Whoever flies far enough from one keeps the jump.
import type { Spot } from "./crosstown";
import type { Block } from "./types";

export const long = 9,
  wide = 4.6,
  high = 2.4;
export type Ramp = Spot & { yaw: number };
const [N, S] = [0, Math.PI];
export const ramps: Ramp[] = [
  { x: -552, z: 74, yaw: S },
  { x: -452, z: -426, yaw: S },
  { x: -352, z: 182, yaw: S },
  { x: -152, z: -276, yaw: N },
  { x: -50, z: 522, yaw: N },
  { x: 50, z: 224, yaw: N },
  { x: 148, z: -78, yaw: N },
  { x: 250, z: -374, yaw: N },
  { x: 350, z: -176, yaw: N },
  { x: 450, z: 16, yaw: N },
];
// Metres in the air that count.
export const enough = 20;
const slope = high / long;
const facing = (r: Ramp) => -Math.cos(r.yaw);
// How high the slope is here. It ends at once behind the lip.
export function lift(x: number, z: number) {
  for (const r of ramps) {
    if (Math.abs(x - r.x) > wide / 2) continue;
    const u = (z - r.z) * facing(r);
    if (Math.abs(u) <= long / 2) return (u + long / 2) * slope;
  }
  return 0;
}
// For feet and shots a ramp is a stair of low steps.
const steps = 9;
export const slices: Block[] = ramps.flatMap((r) =>
  Array.from({ length: steps }, (_, i) => ({
    x: r.x,
    z: r.z + facing(r) * (((i + 0.5) / steps) * long - long / 2),
    w: wide,
    d: long / steps,
    base: 0,
    h: ((i + 0.6) / steps) * high,
  })),
);
// A car that does not come up the slope runs into its sides.
export const sides: Block[] = ramps.map((r) => ({
  x: r.x,
  z: r.z + facing(r) * 1.7,
  w: wide,
  d: long - 3.4,
  base: 0,
  h: high,
}));
type Flyer = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vy: number;
  v: { speed: number };
};
export type Landing = { i: number; far: number; fresh: boolean; made: boolean };
export function jumps(saved?: unknown) {
  const done = new Set<number>(
    (Array.isArray(saved) ? saved : []).filter(
      (n) => Number.isInteger(n) && n >= 0 && n < ramps.length,
    ),
  );
  let air: { i: number; from: Spot; car: Flyer } | undefined,
    before: { car: Flyer; z: number } | undefined;
  return {
    done,
    get air() {
      return !!air;
    },
    step(car: Flyer | undefined): Landing | undefined {
      if (!car) {
        air = before = undefined;
        return;
      }
      const old = before?.car === car ? before.z : car.z;
      before = { car, z: car.z };
      if (air) {
        if (air.car !== car) air = undefined;
        else if (car.y < 0.06) {
          const { i, from } = air,
            l = Math.hypot(car.x - from.x, car.z - from.z),
            made = l >= enough,
            fresh = made && !done.has(i);
          air = undefined;
          if (made) done.add(i);
          return { i, far: l, fresh, made };
        }
        return;
      }
      ramps.forEach((r, i) => {
        const f = facing(r),
          a = (old - r.z) * f,
          b = (car.z - r.z) * f;
        if (
          a > long / 2 ||
          b <= long / 2 ||
          b - a > 6 ||
          Math.abs(car.x - r.x) > wide / 2 ||
          car.y < high * 0.7 ||
          -Math.cos(car.yaw) * f < 0.8 ||
          car.v.speed < 5
        )
          return;
        car.vy = car.v.speed * slope * 1.05;
        air = { i, from: { x: car.x, z: car.z }, car };
      });
    },
  };
}
