import { river, ramp } from "./geo";

// Stagger the routes, keep the arch clear and allow juveniles a wider
// personal space. A saved delay is local to each animal's gait clock.
export const herd = [
  { z: -14, size: 1, offset: 10 },
  { z: -23, size: 0.89, offset: 35 },
  { z: -38, size: 0.6, offset: 17 },
  { z: -49, size: 1.23, offset: 8 },
];
export type HerdClock = { time: number; delays?: number[] };
export function route(i: number, seconds: number) {
  const { z, size, offset } = herd[i];
  const t = (seconds + offset) % 96;
  const progress = ramp(0, 32, t) - ramp(48, 80, t);
  const range = 16 + i * 1.5;
  const center = river(z) - 5.1 - size * 5.35 - (1 - progress) * range;
  const yaw = Math.PI * (ramp(43, 48, t) + ramp(91, 96, t));
  return { center, z, yaw, t, progress, range, size };
}

// Ground projection of the trunk and legs. The head, neck and tail can
// swing overhead. Measure distance to a segment in the animal's frame.
export function clearance(i: number, seconds: number, x: number, z: number) {
  const a = route(i, seconds);
  const dx = x - a.center,
    dz = z - a.z,
    c = Math.cos(a.yaw),
    s = Math.sin(a.yaw);
  const end = Math.max(0, Math.abs(dx * c - dz * s) - 1.76 * a.size);
  return Math.hypot(end, dx * s + dz * c) - 1.32 * a.size - 0.35;
}

export function clearOfHerd(clock: HerdClock, x: number, z: number) {
  if (x < -50 || x > 20 || z > 0 || z < -58) return true;
  return herd.every(
    (a, i) =>
      Math.abs(z - a.z) > 5 ||
      clearance(i, clock.time - (clock.delays?.[i] ?? 0), x, z) >= 0,
  );
}

// Advance the schedule only where the next footprint is safe. Keep the
// global world clock running for breathing, vigilance and other animals.
export function yieldToVisitor(
  p: HerdClock & { x: number; z: number },
  dt: number,
) {
  for (let i = 0; i < herd.length; i++) {
    const a = herd[i];
    if (Math.abs(a.z - p.z) > 9 || p.x < -50 || p.x > 20) continue;
    const now = p.time - (p.delays?.[i] ?? 0);
    const gap = clearance(i, now, p.x, p.z);
    if (gap > 3.5) continue;
    const next = clearance(i, now + dt, p.x, p.z);
    const rate = next < gap ? ramp(0.42, a.size < 0.8 ? 3.4 : 2.6, gap) : 1;
    const advance = rate * dt;
    if (rate === 1) continue;
    p.delays ??= herd.map(() => 0);
    p.delays[i] +=
      clearance(i, now + advance, p.x, p.z) < 0 ? dt : dt - advance;
  }
}
