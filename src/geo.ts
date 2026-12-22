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

export const glacier = { x: 1850, z: -650 };
export function frost(x: number, z: number) {
  return x < 1150
    ? 0
    : ramp(690, 430, Math.hypot(x - glacier.x, z - glacier.z));
}
export function lake(x: number, z: number) {
  return Math.hypot((x - glacier.x) / 42, (z - glacier.z + 45) / 31);
}
export const clearings = {
  "Amber prairie": [-95, -36],
  "Sunlit basin": [490, -115],
  "High fern downs": [-430, 310],
} as const;

export const earthBounds = { x: 6400, z: 2500 } as const;
export const caldera = {
  x: -3900,
  z: 0,
  rim: 1260,
  scale: 10,
  radius: 2350,
  lookout: 1700,
  lip: 140,
} as const;
// East ridge trail runs west from River bend and circles the crater.
export function trailDistance(x: number, z: number) {
  const r = ventDistance(x, z);
  return Math.min(
    Math.abs(r - caldera.lip),
    x >= caldera.x + caldera.lip && x <= 0 ? Math.abs(z) : Infinity,
  );
}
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
  if (x > 950) {
    const dz = z - glacier.z,
      dist = Math.hypot(x - glacier.x, dz);
    const peaks =
      ramp(73, 210, dist) *
      ramp(440, 280, dist) *
      (35 + 122 * noise(x / 55, z / 55) + 30 * noise(x / 14, z / 14));
    const basin =
      30 + ramp(1, 2, lake(x, z)) * (3 * noise(x / 23, z / 23) + peaks);
    const approach =
      ramp(950, 1040, x) * ramp(115, 20, Math.abs(dz)) * ramp(1840, 1650, x);
    return mix(mix(ground, basin, frost(x, z)), 30, approach);
  }
  const r = ventDistance(x, z);
  if (r >= caldera.radius && !(x < 0 && x > caldera.x && Math.abs(z) < 100))
    return ground;
  const trail = trailDistance(x, z);
  const shoulder = ramp(95, 5, trail) * ramp(16, 90, -x);
  const foothills = mix(
    ground,
    14 + 66 * ramp(60, 600, -x) + 8 * Math.sin(x / 120),
    shoulder,
  );
  if (r >= caldera.radius) return foothills;
  // Broad rounded rim and bounded radial grade. Fade fluting out at the lip
  // so it cannot trap the walker between steep ridges.
  const angle = Math.atan2(x - caldera.x, z - caldera.z);
  const folds =
    (Math.sin(13 * angle + 0.003 * r) * 19 +
      Math.sin(23 * angle) * 9 +
      12 * (noise(x / 95, z / 95) - 0.5)) *
    ramp(190, 970, r) *
    (1 - shoulder);
  const cone =
    caldera.rim -
    65 * ramp(130, 25, r) -
    Math.max(0, r - caldera.lip) * 0.69 +
    folds;
  const lookout =
    275 * ramp(490, 32, Math.hypot(x - caldera.x - caldera.lookout, z));
  return mix(
    foothills,
    Math.max(75 + lookout, cone),
    ramp(caldera.radius, 1950, r),
  );
}
