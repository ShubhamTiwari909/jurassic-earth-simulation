import { cityBounds, expressStops, isExpress } from "./metro";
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
  {
    name: "City bus",
    paint: 0x118381,
    w: 2.6,
    d: 10,
    base: 6.1,
    mass: 12400,
    power: 245000,
    thrust: 34500,
    top: 26,
  },
  {
    name: "Ridgeback V8",
    paint: 0x2f7d3b,
    w: 1.95,
    d: 4.9,
    base: 2.86,
    mass: 1650,
    power: 262000,
    thrust: 10400,
    top: 60,
  },
  {
    name: "Zephyr wedge",
    paint: 0xf2c215,
    w: 2.02,
    d: 4.44,
    base: 2.56,
    mass: 1390,
    power: 330000,
    thrust: 11200,
    top: 72,
  },
  {
    name: "City cab",
    paint: 0xf5b51b,
    w: 1.88,
    d: 4.86,
    base: 2.88,
    mass: 1620,
    power: 140000,
    thrust: 7600,
    top: 48,
  },
  {
    name: "Patrol car",
    paint: 0xf1f4f5,
    w: 1.88,
    d: 4.86,
    base: 2.88,
    mass: 1720,
    power: 235000,
    thrust: 9600,
    top: 62,
  },
];
// Only the original four models have permanent bays. Preserve legacy indices.
const parkedModels = models.slice(0, 4);
export const home = (i: number) => ({ x: 104 + i * 100, z: 67, yaw: 0 });
// Later cars wait along the avenue west of the first ones.
export const later = models
  .slice(5)
  .map((_, i) => ({ x: -96 - i * 100, z: 67, yaw: 0, model: 5 + i }));
export const garages = Object.fromEntries(
  [...parkedModels.map((_, i) => ({ ...home(i), model: i })), ...later].map(
    ({ x, z, model }) => [models[model].name, [x + 2.5, z + 2.7] as const],
  ),
);
export const wheelRadius = (model: number) => (model === 4 ? 0.52 : 0.35);
export const motion = () => ({
  speed: 0,
  steer: 0,
  lean: 0,
  spin: 0,
  acceleration: 0,
  pitch: 0,
  pitchRate: 0,
  rollRate: 0,
  slip: 0,
  impact: 0,
  frontLoad: 0.52,
  skid: 0,
  load: 0,
  nitro: 1,
  boosting: false,
  cooldown: 0,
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
    h: i === 4 ? 3.3 : i === 1 ? 1.8 : 1.4,
  };
}
// Stable bay indices keep an occupied vehicle distinct from others of
// the same model after reload. First four retain the original saves.
export const bays = parkedModels.map((_, model) => ({ ...home(model), model }));
for (let row = -9; row <= 9; row++) {
  for (let col = -10; col < 10; col++) {
    const x = col * 100 + 50,
      z = row * 100 + (row === 1 ? -6 : 6);
    const variant = (row + col) & 1;
    bays.push(
      { x: x - 5, z, yaw: Math.PI / 2, model: variant },
      { x: x + 5, z, yaw: -Math.PI / 2, model: 2 + variant },
    );
  }
}
bays.push(
  { x: 19, z: -3, yaw: 0, model: 0 },
  { x: -19, z: -3, yaw: 0, model: 2 },
);
// Append new bays so old browser saves retain their indices.
export const firstExpressBay = bays.length;
for (const { x, z, yaw, model } of expressStops)
  bays.push({ x, z, yaw, model });
for (let z = -cityBounds.z + 200; z < cityBounds.z; z += 200) {
  if (isExpress(false, z)) continue;
  for (let x = -cityBounds.x + 50; x < cityBounds.x; x += 200) {
    if (Math.abs(x) < 1000 && Math.abs(z) < 1000) continue;
    const variant = Math.abs(Math.floor(x / 200) + z / 200) % 2;
    bays.push(
      { x: x - 5, z: z + 6, yaw: Math.PI / 2, model: variant },
      { x: x + 5, z: z + 6, yaw: -Math.PI / 2, model: variant + 2 },
    );
  }
}
export const firstLaterBay = bays.length;
bays.push(...later);
export function cameraDistance(
  p: Driver,
  back: number,
  blocks: Block[],
  feet = 0,
) {
  const s = Math.sin(p.yaw),
    c = Math.cos(p.yaw);
  for (const b of blocks) {
    if ((b.h ?? 5.1) + (b.base ?? 0) < feet + 1.6 || (b.base ?? 0) > feet + 3.7)
      continue;
    const x = b.x - p.x,
      z = b.z - p.z;
    if (
      Math.abs(x) > back + b.w / 2 + 0.35 ||
      Math.abs(z) > back + b.d / 2 + 0.35
    )
      continue;
    const dx = s || 1e-10,
      dz = c || 1e-10;
    const rx = (b.w / 2 + 0.35) / Math.abs(dx),
      rz = (b.d / 2 + 0.35) / Math.abs(dz);
    const near = Math.max(0, x / dx - rx, z / dz - rz);
    if (near < Math.min(back, x / dx + rx, z / dz + rz)) back = near;
  }
  return back;
}
export function obstructed(
  p: Driver,
  i: number,
  blocks: Block[],
  // A district may reach further east than its other sides.
  district: boolean | number = false,
) {
  const { w, d } = models[i],
    s = Math.sin(p.yaw),
    c = Math.cos(p.yaw);
  const broad = bounds(p, i);
  if (
    (district
      ? p.x - broad.w / 2 <= -334 ||
        p.x + broad.w / 2 >= (district === true ? 334 : district)
      : Math.abs(p.x) + broad.w / 2 >= cityBounds.x - 0.3) ||
    Math.abs(p.z) + broad.d / 2 >= (district ? 334 : cityBounds.z - 0.3)
  )
    return true;
  // Keep the pedestrian portal clear for arrivals and safe saves.
  if (
    !district &&
    Math.abs(p.x) < 3 + broad.w / 2 &&
    Math.abs(p.z + 32) < 3 + broad.d / 2
  )
    return true;
  return blocks.some((b) => {
    const x = b.x - p.x,
      z = b.z - p.z;
    if (
      (b.base ?? 0) > (i === 4 ? 3.3 : 1.85) ||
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
  district: boolean | number = false,
  hand = false,
  boost = false,
  autopilot = false,
  // Better parts, as factors.
  tune = { push: 1, top: 1, stop: 1, hold: 1 },
) {
  if (dt <= 0) return;
  v.impact = 0;
  const car = models[i],
    bike = i === 2 || i === 3;
  const u = v.speed,
    a = Math.abs(u),
    grip = 9.81 * ((bike ? 1.04 : 0.95) - 0.32 * rain) * tune.hold;
  // Player steering keeps a reserve of lateral grip even under heavy braking.
  // Bus and AI controllers use the original physical tyre limits.
  const arcade = !autopilot && i !== 4;
  v.boosting =
    arcade &&
    boost &&
    !brake &&
    !hand &&
    throttle >= 0 &&
    u >= 0 &&
    v.nitro > 0;
  if (v.boosting) {
    throttle = 1;
    v.nitro = v.nitro <= dt / 3 + 1e-9 ? 0 : v.nitro - dt / 3;
    v.cooldown = 1.5;
  } else {
    v.cooldown = Math.max(0, v.cooldown - dt);
    if (!v.cooldown && !boost) v.nitro = Math.min(1, v.nitro + dt / 9);
  }
  // At speed, scale the full range of the stick to the usable steering angle.
  const yawLimit = Math.min(
    bike ? 2.35 : 1.98,
    (grip * (bike ? 2.9 : 2.75)) / Math.max(0.1, a),
  );
  const target = arcade
    ? clamp(-steering, 1) *
      Math.min(
        bike ? 0.63 : 0.76,
        Math.atan((car.base * yawLimit) / Math.max(1, a)),
      )
    : (clamp(-steering, 1) * (bike ? 0.5 : 0.59)) / (1 + 0.0028 * u * u);
  v.steer += clamp(
    target - v.steer,
    dt * (arcade ? (steering === 0 ? 7 : 5.8) : 1.8),
  );
  const resistance =
    0.015 * car.mass * 9.81 + (bike ? 0.25 : i === 4 ? 3.8 : 0.44) * a * a;
  // Steering with the rear brake breaks traction. Feed power to sustain
  // the arc, release the throttle for full braking, countersteer to catch it.
  const slide =
    arcade &&
    (brake || hand) &&
    u > 6 &&
    Math.abs(steering) > 0.15 &&
    throttle >= 0;
  const powered = slide && throttle > 0.08;
  const braking = (brake && !powered) || throttle * u < 0;
  v.load = braking ? 0 : Math.min(1, Math.abs(throttle));
  const force = braking
    ? 0
    : Math.min(car.thrust, car.power / Math.max(1, a)) *
      tune.push *
      clamp(throttle, 1);
  const drag =
    resistance / car.mass +
    (braking
      ? grip * (arcade ? 1.68 : 0.94) * tune.stop
      : powered
        ? grip * 0.57
        : hand
          ? grip * 0.24
          : 0);
  const power = clamp(force / car.mass, grip) + (v.boosting ? 10 : 0);
  // Bleed excess speed off gradually as the jet cuts out.
  const top = car.top * tune.top,
    limit = v.boosting ? top * 1.28 : Math.max(top, u - 5 * dt);
  let speed = clamp(u + power * dt, limit);
  speed = Math.max(
    -8,
    Math.sign(speed) * Math.max(0, Math.abs(speed) - dt * drag),
  );
  v.acceleration = (speed - u) / dt;
  const lateral = Math.sqrt(Math.max(0, grip ** 2 - v.acceleration ** 2));
  const rate = clamp(
    (speed * Math.tan(v.steer)) / car.base,
    arcade ? yawLimit * (braking ? 0.93 : 1) : lateral / Math.max(0.1, a),
  );
  // Load transfer changes how much lateral force the rear axle can provide.
  const cg = [0.48, 0.73, 0.61, 0.56, 1.17, 0.52, 0.4, 0.55, 0.55][i];
  v.frontLoad = 0.52 - clamp((v.acceleration * cg) / (car.base * 9.81), 0.36);
  // Two wheels recover sooner and carry a smaller slip angle.
  const catching = v.slip * rate < 0;
  const traction =
    ((1 - rain * 0.38) *
      (slide ? (bike ? 0.34 : 0.21) : 1) *
      (1 - v.frontLoad)) /
    0.48;
  const yawRate = rate * (slide ? (bike ? 1.08 : 1.2) : 1);
  // Velocity lags heading when traction breaks. At rest there is no sideslip.
  v.slip = clamp(
    (v.slip + yawRate * dt) *
      Math.exp(
        -dt *
          (a < 2
            ? 35
            : catching && arcade
              ? 23
              : traction * (arcade && !slide ? 18 : 10)),
      ),
    arcade ? (bike ? 0.39 : 0.67) : 0.55,
  );
  if (!speed) v.slip = 0;
  const lean = bike
    ? clamp(Math.atan((rate * speed) / 9.81), 0.82)
    : clamp(-cg * 0.012 * rate * speed, 0.145);
  // Damped chassis springs, integrated independently of display rate.
  const sub = Math.ceil(dt * 120),
    h = dt / sub;
  for (let k = 0; k < sub; k++) {
    const stiffness = i === 1 ? 95 : 155;
    v.rollRate += (stiffness * (lean - v.lean) - 16 * v.rollRate) * h;
    v.lean += v.rollRate * h;
    v.pitchRate +=
      (stiffness * (v.acceleration * cg * 0.009 - v.pitch) - 17 * v.pitchRate) *
      h;
    v.pitch += v.pitchRate * h;
  }
  const radius = wheelRadius(i);
  const steps = Math.max(1, Math.ceil((a * dt) / 0.25));
  for (let j = 0; j < steps; j++) {
    const yaw = p.yaw + (yawRate * dt) / steps,
      heading = yaw - v.slip;
    const distance = (speed * dt) / steps;
    const next = {
      yaw,
      x: p.x - distance * Math.sin(heading),
      z: p.z - distance * Math.cos(heading),
    };
    if (obstructed(next, i, blocks, district)) {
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
        if (obstructed(at(mid), i, blocks, district)) limit = mid;
        else fraction = mid;
      }
      Object.assign(p, at(fraction));
      v.spin -= (distance * fraction) / radius;
      // Preserve tangential motion on shallow scrapes. Never slide into another collider.
      const dx = next.x - p.x,
        dz = next.z - p.z;
      const alongX = Math.abs(dx) > Math.abs(dz);
      const tangent = alongX ? { ...p, x: next.x } : { ...p, z: next.z };
      const glancing =
        Math.min(Math.abs(dx), Math.abs(dz)) <
        0.5 * Math.max(Math.abs(dx), Math.abs(dz));
      const retained =
        glancing && !obstructed(tangent, i, blocks, district) ? 0.85 : 0;
      v.impact = Math.abs(speed) * (1 - retained);
      v.pitchRate -= clamp(speed * 0.055, 1.25) * (1 - retained);
      if (retained) Object.assign(p, tangent);
      speed *= retained;
      v.slip = 0;
      break;
    }
    Object.assign(p, next);
    v.spin -= distance / radius;
  }
  v.speed = speed;
  v.skid =
    slide && !v.impact && speed > 5
      ? Math.min(
          1,
          (Math.max(0, (Math.abs(v.slip) - 0.075) * 3.8) * speed) / 15,
        ) *
        (1 - 0.55 * rain)
      : 0;
}
