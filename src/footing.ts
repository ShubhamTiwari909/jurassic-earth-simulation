// Explorer segment lengths in metres from the bind pose.
const thigh = 0.433,
  shin = 0.511;
export type Surface = (x: number, z: number) => number;
const limit = (x: number, m: number) => Math.max(-m, Math.min(m, x));
export function contact(
  surface: Surface,
  x: number,
  z: number,
  yaw: number,
  side: number,
  hip: number,
  knee: number,
  floor: number,
) {
  const reach = -thigh * Math.sin(hip) - shin * Math.sin(hip + knee);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const fx = x - side * 0.12 * c - reach * s,
    fz = z + side * 0.12 * s - reach * c;
  const y = surface(fx, fz);
  return {
    rise: limit(y - floor, 0.14),
    pitch: limit(
      Math.atan2(y - surface(fx - 0.16 * s, fz - 0.16 * c), 0.16),
      0.48,
    ),
  };
}
// Shorten a leg vertically without pulling the planted ankle backwards.
export function flex(hip: number, knee: number, lift: number) {
  const x = thigh * Math.sin(hip) + shin * Math.sin(hip + knee);
  const y = thigh * Math.cos(hip) + shin * Math.cos(hip + knee) - lift;
  const bend = Math.acos(
    limit(
      (x * x + y * y - thigh * thigh - shin * shin) / (2 * shin * thigh),
      1,
    ),
  );
  const angle =
    Math.atan2(x, y) -
    Math.atan2(shin * Math.sin(bend), thigh + shin * Math.cos(bend));
  return { hip: angle, knee: bend, ankle: hip + knee - angle - bend };
}
