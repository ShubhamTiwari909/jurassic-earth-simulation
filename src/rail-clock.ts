import type { Pose } from "./navigation";
export type RailClock = { offsets?: number[] };
export const localLine = 2;
export const service = (p: RailClock, line: number, t: number) =>
  t + (p.offsets?.[line] ?? 0);
export const onboard = (p: Pose) => p.rail !== undefined || p.deck === "train";
export function validCab(p: Pose) {
  if (
    p.offsets !== undefined &&
    (!Array.isArray(p.offsets) ||
      p.offsets.length !== 3 ||
      p.offsets.some(
        (d) => !Number.isFinite(d) || p.time + d < 0 || p.time + d > 2e9,
      ))
  )
    return false;
  const c = p.cab;
  return (
    c === undefined ||
    (!!c &&
      onboard(p) &&
      p.vehicle === undefined &&
      !p.express &&
      p.elevation === undefined &&
      p.streetY === undefined &&
      Number.isFinite(c.speed) &&
      c.speed >= 0 &&
      c.speed <= 48 &&
      Number.isFinite(c.hold) &&
      c.hold >= 0 &&
      c.hold <= 3)
  );
}
