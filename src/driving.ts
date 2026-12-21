import type { Block } from "./types";

export const models = [
  {
    name: "Solstice GT",
    paint: 0xe74428,
    w: 1.94,
    d: 4.54,
    base: 2.72,
    mass: 1440,
    power: 225000,
    thrust: 9200,
    top: 61,
  },
  {
    name: "Atlas SUV",
    paint: 0x268686,
    w: 2,
    d: 4.8,
    base: 2.95,
    mass: 2080,
    power: 163000,
    thrust: 8900,
    top: 47,
  },
  {
    name: "Volt sport bike",
    paint: 0xffae15,
    w: 0.82,
    d: 2.18,
    base: 1.48,
    mass: 287,
    power: 76000,
    thrust: 2350,
    top: 58,
  },
  {
    name: "Coast cruiser",
    paint: 0x3260cc,
    w: 0.92,
    d: 2.44,
    base: 1.71,
    mass: 364,
    power: 47000,
    thrust: 1860,
    top: 42,
  },
];
export const home = (i: number) => ({ x: 104 + i * 100, z: 67, yaw: 0 });
export const garages = Object.fromEntries(
  models.map(({ name }, i) => [
    name,
    [home(i).x + 2.5, home(i).z + 2.7] as const,
  ]),
);
export const motion = () => ({
  speed: 0,
  steer: 0,
  lean: 0,
  spin: 0,
  acceleration: 0,
});
type Driver = { x: number; z: number; yaw: number };
const clamp = (n: number, max: number) => Math.max(-max, Math.min(max, n));
export function bounds(p: Driver, i: number): Block {
  const { w, d } = models[i],
    s = Math.abs(Math.sin(p.yaw)),
    c = Math.abs(Math.cos(p.yaw));
  return {
    x: p.x,
    z: p.z,
    w: w * c + d * s,
    d: d * c + w * s,
    h: i === 1 ? 1.8 : 1.4,
  };
}
export function road(x: number, z: number) {
  // The central garden, arch and station concourses remain pedestrian-only.
  return (
    Math.max(Math.abs(x), Math.abs(z)) < 999.7 &&
    (Math.abs(x) > 23 || Math.abs(z) > 50) &&
    Math.min(
      Math.abs(x - Math.round(x / 100) * 100),
      Math.abs(z - Math.round(z / 100) * 100),
    ) <= 7.65
  );
}
export function obstructed(p: Driver, i: number, blocks: Block[]) {
  const { w, d } = models[i],
    s = Math.sin(p.yaw),
    c = Math.cos(p.yaw);
  for (const a of [-w / 2, w / 2])
    for (const b of [-d / 2, d / 2])
      if (!road(p.x + c * a + s * b, p.z - s * a + c * b)) return true;
  const broad = bounds(p, i);
  return blocks.some((b) => {
    const x = b.x - p.x,
      z = b.z - p.z;
    if (
      (b.base ?? 0) > 1.85 ||
      Math.abs(x) * 2 >= broad.w + b.w ||
      Math.abs(z) * 2 >= broad.d + b.d
    )
      return false;
    return (
      Math.abs(x * c - z * s) * 2 < w + b.w * Math.abs(c) + b.d * Math.abs(s) &&
      Math.abs(x * s + z * c) * 2 < d + b.w * Math.abs(s) + b.d * Math.abs(c)
    );
  });
}
// Fixed-step bicycle model. The tyre friction circle shares available grip
// between power, braking and lateral acceleration. SI units throughout.
export function drive(
  p: Driver,
  i: number,
  v: ReturnType<typeof motion>,
  throttle: number,
  steering: number,
  brake: boolean,
  rain: number,
  dt: number,
  blocks: Block[],
) {
  const car = models[i],
    bike = i >= 2;
  const u = v.speed,
    a = Math.abs(u),
    grip = 9.81 * ((bike ? 1.04 : 0.95) - 0.32 * rain);
  const target =
    (clamp(-steering, 1) * (bike ? 0.5 : 0.59)) / (1 + 0.0028 * u * u);
  v.steer += clamp(target - v.steer, dt * 1.8);
  const resistance = 0.015 * car.mass * 9.81 + (bike ? 0.25 : 0.44) * a * a;
  const braking = brake || throttle * u < 0;
  const force = braking
    ? 0
    : Math.min(car.thrust, car.power / Math.max(1, a)) * clamp(throttle, 1);
  const drag = resistance / car.mass + (braking ? grip * 0.94 : 0);
  let speed = clamp(u + clamp(force / car.mass, grip) * dt, car.top);
  speed = Math.max(
    -8,
    Math.sign(speed) * Math.max(0, Math.abs(speed) - dt * drag),
  );
  v.acceleration = (speed - u) / dt;
  const lateral = Math.sqrt(Math.max(0, grip ** 2 - v.acceleration ** 2));
  const rate = clamp(
    (speed * Math.tan(v.steer)) / car.base,
    lateral / Math.max(0.1, a),
  );
  const lean = bike ? Math.atan((rate * speed) / 9.81) : -0.007 * rate * speed;
  v.lean += (lean - v.lean) * Math.min(1, dt * 6);
  const steps = Math.max(1, Math.ceil((a * dt) / 0.25));
  for (let j = 0; j < steps; j++) {
    const yaw = p.yaw + (rate * dt) / steps;
    const distance = (speed * dt) / steps;
    const next = {
      yaw,
      x: p.x - distance * Math.sin(yaw),
      z: p.z - distance * Math.cos(yaw),
    };
    if (obstructed(next, i, blocks)) {
      // Resolve the contact within the last quarter metre. Leaving a gap
      // would let the speedometer pulse as throttle repeatedly closes it.
      let fraction = 0,
        limit = 1;
      const at = (t: number) => ({
        x: p.x + (next.x - p.x) * t,
        z: p.z + (next.z - p.z) * t,
        yaw: p.yaw + (next.yaw - p.yaw) * t,
      });
      for (let k = 0; k < 10; k++) {
        const mid = (fraction + limit) / 2;
        if (obstructed(at(mid), i, blocks)) limit = mid;
        else fraction = mid;
      }
      Object.assign(p, at(fraction));
      v.spin -= (distance * fraction) / 0.35;
      speed = 0;
      break;
    }
    Object.assign(p, next);
    v.spin -= distance / 0.35;
  }
  v.speed = speed;
}
