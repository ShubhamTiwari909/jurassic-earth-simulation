import { start, end, level, steps } from "./storey";

const run = (start - end) / steps;
const rise = level / steps;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Keep alternate shoes planted on the actual nosings as the body follows
// the smooth pitch. Each shoe swings across two treads in one gait cycle.
export function stairFoot(z: number, side: number, direction: number) {
  const tread = (start - z) / run;
  const parity = side === 1 ? 1 : 0;
  const index = 2 * Math.floor((tread - parity) / 2) + parity;
  const t = clamp(tread - index - 1);
  const eased = t * t * (3 - 2 * t);
  const support = index + 2 * eased;
  const arch = Math.sin(Math.PI * t);
  return {
    reach: (support + 0.5 - tread) * run * direction,
    height:
      (clamp((support + 1) / steps) - clamp(tread / steps)) * level +
      rise * arch * (1 + 0.5 * direction * Math.cos(Math.PI * t)),
    swing: arch,
  };
}
