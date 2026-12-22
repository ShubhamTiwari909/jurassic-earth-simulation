import { activity } from "./eruption";
import { caldera, ramp } from "./geo";

// A herd grazes above the Ember Peak lookout. Each eruption sends it down the
// lava-free lane past the visitor. It trots back before the next warning.
export const count = 9;
const start = caldera.x + caldera.lookout - 78,
  run = 112;
export function runner(
  i: number,
  t: number,
  p?: { x: number; z: number },
  event = activity(t),
) {
  const lag = (i % 4) * 0.35 + Math.floor(i / 3) * 0.25;
  const out = ramp(0.1 + lag, 11.5 + lag, event.age),
    back = ramp(13.6 + lag * 0.5, 27.6, event.age),
    u = out - back;
  const x =
    start + (i % 3) * 4.2 - Math.floor(i / 3) * 3.4 + u * run + Math.sin(i * 5);
  let z = caldera.z + ((i * 5) % 9) * 1.35 - 5.4 + 0.5 * Math.sin(t * 0.5 + i);
  // Split around a person standing in the lane.
  if (p) {
    const near = ramp(9, 1.5, Math.abs(p.x - x)),
      side = z - p.z >= 0 ? 1 : -1,
      gap = Math.abs(z - p.z);
    if (gap < 3) z += side * near * (3 - gap);
  }
  return {
    x,
    z,
    fleeing: out > 0.005 && out < 0.995 && back < 0.005,
    returning: back > 0.005 && back < 0.995,
  };
}
