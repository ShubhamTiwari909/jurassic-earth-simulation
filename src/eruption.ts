import { caldera, hash, ramp, ventDistance } from "./geo";
import type { Pose } from "./navigation";

// One random seed per browser. Seeking or resuming world time replays the same event.
function loadSeed() {
  const key = "wb-ember-seed";
  const seed = Math.floor(Math.random() * 0x7fffffff);
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null && Number.isSafeInteger(Number(saved)))
      return Number(saved);
    localStorage.setItem(key, String(seed));
  } catch {}
  return seed;
}
let browserSeed: number | undefined;
type Event = {
  age: number;
  duration: number;
  warning: number;
  blast: number;
  power: number;
  surge: number;
};
// Eruption Escape holds one long eruption. Exploration never sets this.
let held: Event | undefined;
export function hold(event?: Event) {
  held = event;
}
export function activity(
  t: number,
  seed = (browserSeed ??= loadSeed()),
): Event {
  if (held) return held;
  // Offset the slot boundary so the final evacuation always finishes before the next warning.
  const slot = Math.floor((t - 3) / 48);
  const start = slot * 48 + 8 + hash(slot, seed) * 15;
  const age = t - start;
  const duration = 8 + 6 * hash(slot, seed + 1);
  const strength = 0.68 + 0.32 * hash(slot, seed + 2);
  const warning = ramp(-4, 0, age) * ramp(0.2, 0, age);
  const blast = ramp(0, 0.15, age) * Math.exp(-Math.max(0, age) * 1.45);
  const power =
    strength * ramp(0, 0.55, age) * ramp(duration, duration - 3, age);
  const surge =
    strength * ramp(0.2, 6, age) * ramp(duration + 7, duration - 1, age);
  return { age, duration, warning, blast, power, surge };
}

// Match the ground shader's molten core, excluding the reflected orange glow.
export function molten(x: number, z: number, surge: number) {
  const r = ventDistance(x, z) / caldera.scale;
  if (r < 12) return true;
  if (
    r > 148 ||
    Math.abs(r - 14) < 0.75 ||
    (x > caldera.x && r > 14 && Math.abs(z) < 7)
  )
    return false;
  const a = Math.atan2(x - caldera.x, z - caldera.z + 0.001);
  const phase =
    a * 5 + 0.43 * Math.sin(0.14 * r + a * 3) + 0.21 * Math.sin(r * 0.41);
  const edge = Math.abs(Math.sin(phase)) * r * 0.2;
  const extent = 86 + 32 * Math.cos(a * 3) + 7 * Math.sin(a * 8) + 22 * surge;
  return edge < 1.46 + surge * 1.4 && r < extent - 6;
}
export function alarm(x: number, z: number, t: number) {
  const range = ventDistance(x, z);
  if (range > caldera.radius) return false;
  const e = activity(t);
  return e.warning > 0 || e.power > 0 || e.surge > 0.2;
}
export function exposure(p: Pose, feet: number, floor: number, dt: number) {
  const event = activity(p.time);
  const burning =
    p.mount !== "sky" && feet - floor < 0.16 && molten(p.x, p.z, event.surge);
  if (burning) {
    p.health = Math.max(0, (p.health ?? 100) - dt * (25 + event.surge * 14));
    p.burnTime = p.time;
  } else if (p.health !== undefined && p.time - (p.burnTime ?? 0) > 4) {
    p.health = Math.min(100, p.health + dt * 7);
    if (p.health === 100) {
      delete p.health;
      delete p.burnTime;
    }
  }
  return burning;
}

// Animals split to either side of the lookout, then return after the flows cool.
export function escapeRoute(i: number, t: number, event = activity(t)) {
  const side = i % 2 ? 1 : -1;
  const delay = hash(i, 93) * 1.6;
  const flee = ramp(-1.7 + delay, 5 + delay, event.age);
  const back = ramp(
    event.duration + 2 + delay,
    event.duration + 11 + delay,
    event.age,
  );
  const progress = flee * (1 - back);
  const z =
    caldera.z +
    side * (4 + Math.floor(i / 2) * 3.6 + progress * 15) +
    0.7 * Math.sin(t * 0.54 + i);
  const x =
    caldera.x +
    caldera.lookout -
    15 +
    (i % 3) * 1.7 +
    progress * 18 +
    0.6 * Math.cos(t * 0.4 + i);
  return { x, z, running: flee > 0 && flee < 1, grazing: progress < 0.01 };
}
