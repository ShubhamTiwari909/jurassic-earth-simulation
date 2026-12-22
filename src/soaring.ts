import type { Pose } from "./navigation";
import { caldera, earthBounds, height } from "./geo";

export const roost = { x: -430, z: 306 };
export function launch(p: Pose, airborne = false) {
  return {
    heading: p.yaw,
    bank: 0,
    speed: airborne ? 13 : 0,
    y: height("earth", p.x, p.z) + (airborne ? 45 : 1.1),
    rise: 0,
    wing: 0,
    effort: 1,
    landing: false,
  };
}
export type Air = ReturnType<typeof launch>;
export function validAir(a: Air) {
  return (
    !!a &&
    typeof a.landing === "boolean" &&
    [a.heading, a.bank, a.speed, a.y, a.rise, a.wing, a.effort].every(
      Number.isFinite,
    ) &&
    Math.abs(a.bank) < 1 &&
    a.speed >= 0 &&
    a.speed <= 36 &&
    a.y >= -12 &&
    a.y <= caldera.rim + 150 &&
    Math.abs(a.rise) <= 16 &&
    a.effort >= 0 &&
    a.effort <= 1
  );
}
const limit = (n: number, m: number) => Math.max(-m, Math.min(m, n));
export function soar(
  p: Pose,
  dt: number,
  throttle: number,
  turn: number,
  canLand: () => boolean,
) {
  const a = (p.air ??= launch(p, true));
  const ground = height("earth", p.x, p.z);
  const clearance = a.y - ground;
  const smooth = (rate: number) => 1 - Math.exp(-rate * dt);
  // Steering commands a bank, then the bank produces a coordinated turn.
  p.yaw -= limit(turn, 1) * dt * 1.28;
  const delta = p.yaw - a.heading;
  const error = Math.atan2(Math.sin(delta), Math.cos(delta));
  p.yaw = a.heading + limit(error, 1);
  a.bank += (limit(error * 1.7, 0.87) - a.bank) * smooth(4);
  a.heading += (dt * 9.81 * Math.tan(a.bank)) / Math.max(7, a.speed * 0.62);
  const target = a.landing
    ? Math.min(11, clearance * 0.65)
    : 15 + limit(throttle, 1) * 10 - limit(p.pitch, 1) * 3;
  a.speed += limit(target - a.speed, 7 * dt);
  const s = Math.sin(a.heading),
    c = Math.cos(a.heading);
  const x = p.x - a.speed * dt * s,
    z = p.z - a.speed * dt * c;
  p.x = limit(x, earthBounds.x - 2);
  p.z = limit(z, earthBounds.z - 2);
  // Look ahead over rising terrain, damping altitude changes across small hills.
  const floor = height("earth", p.x, p.z);
  const ridge = Math.max(
    floor,
    ...[0.5, 1, 1.5].map((t) =>
      height("earth", x - s * t * a.speed, z - c * t * a.speed),
    ),
  );
  const altitude = a.landing
    ? floor + 1.1
    : Math.max(ridge + 20, floor + 42 + limit(p.pitch + 0.17, 1) * 28);
  a.rise += (limit((altitude - a.y) * 1.4, 12) - a.rise) * smooth(3);
  a.y = Math.max(floor + 1.1, a.y + a.rise * dt);
  // Lift strokes alternate with glides. Flare and brake for touchdown.
  const power =
    a.landing || a.rise > 2 || a.speed < 9 || throttle > 0.5
      ? 1
      : Math.max(0, Math.sin(p.time * 1.3) * 0.75);
  a.effort += (power - a.effort) * smooth(4);
  a.wing += dt * (4.8 + 3.6 * a.effort);
  if (a.landing && a.y - floor < 1.45) {
    if (canLand()) {
      p.yaw = a.heading;
      p.perch = { x: p.x - 3 * s, z: p.z - 3 * c };
      delete p.air;
      delete p.mount;
      p.pitch = -0.12;
    } else a.landing = false;
  }
}
