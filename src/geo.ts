import type { Id } from "./types";

// Integer lattice, wrapped only for the optional tiled surface noise.
export function hash(x: number, z: number) {
  let n = Math.imul(374761393, x) + Math.imul(668265263, z) + 74939;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function smooth(x: number) {
  return x * x * (3 - 2 * x);
}
export function ramp(a: number, b: number, v: number) {
  return smooth(Math.max(0, Math.min(1, (v - a) / (b - a))));
}
function mix(a: number, b: number, f: number) {
  return a + f * (b - a);
}
export function noise(x: number, z: number, period = 0) {
  let i = Math.floor(x),
    j = Math.floor(z);
  const u = smooth(x - i),
    v = smooth(z - j);
  const k = period ? (i + 1) % period : i + 1,
    l = period ? (j + 1) % period : j + 1;
  return mix(mix(hash(i, j), hash(k, j), u), mix(hash(i, l), hash(k, l), u), v);
}

export function river(z: number) {
  return (
    19 +
    12 * Math.sin(z / 52) +
    ramp(45, 380, Math.abs(z)) * 125 * Math.sin(z / 134)
  );
}

export const clearings = {
  "Amber prairie": [-95, -36],
  "Sunlit basin": [490, -115],
  "High fern downs": [-430, 310],
} as const;

export const caldera = { x: -750, z: -550, rim: 126 };
export function ventDistance(x: number, z: number) {
  return Math.hypot(x - caldera.x, z - caldera.z);
}
export function height(id: Id, x: number, z: number) {
  if (id === "city") return 0;
  const bank = Math.abs(x - river(z));
  const ford = 1 - ramp(2, 9, Math.abs(z - 60));
  const ripple = noise(x * 0.23, z * 0.23) - 0.5;
  // Channel with a gravel bar above water, then mud and a low grassy floodplain
  const shelf = 2.4 * ramp(3, 16, bank) + 0.14 * ripple;
  const shore = mix(-1.1 + ford * 1.5, shelf, ramp(2, 9, bank));
  if (bank < 16)
    return shore - 10 * ramp(70, 54, Math.abs(z + 300)) * ramp(9, 4, bank);
  const valley = ramp(16, 95, bank);
  const hills = noise(x / 46 + 12, z / 46);
  const crags = 1 - Math.abs(2 * noise(x / 123, z / 123) - 1);
  const ridges = noise(x / 275 + 8, z / 275 + 3);
  const mountains = ramp(55, 195, Math.max(Math.abs(x), Math.abs(z)));
  const plain = 1 - 0.83 * ramp(160, 40, Math.hypot(x - 950, z + 650));
  const ridge =
    mountains *
    plain *
    valley *
    (10 +
      hills * 10 +
      ridges ** 2 * (62 + 78 * crags) +
      noise(x / 16, z / 16) * 5);
  const ground =
    shore +
    valley * 7 * hills +
    ridge +
    (0.2 + valley) * noise(x / 9, z / 9) * ramp(16, 40, bank);
  const r = ventDistance(x, z);
  if (r >= 235) return ground;
  const a = Math.atan2(x - caldera.x, z - caldera.z);
  const folds =
    Math.sin(13 * a + 0.05 * r) * 3 +
    Math.sin(23 * a) * 1.7 +
    6 * (noise(x / 7, z / 7) - 0.5);
  const cone =
    caldera.rim -
    22 * ramp(14, 6, r) -
    Math.max(0, r - 14) * 0.66 +
    folds * ramp(5, 28, r);
  // A remnant of the outer rim gives a clear view over the southern lava field.
  const lookout =
    35 * ramp(68, 12, Math.hypot(x - caldera.x, z - caldera.z - 170));
  return mix(
    ground,
    Math.max(26 + 5 * hills + lookout, cone),
    ramp(235, 171, r),
  );
}
