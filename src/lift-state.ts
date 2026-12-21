import type { Pose } from "./navigation";
import { level, validHeight } from "./storey";
import { building } from "./venues";
export const sill = -6;
// The two landings and elapsed time determine both the doors and car.
// Storing these three values avoids restoring a car at a different height.
export type LiftState = {
  from: number;
  to: number;
  elapsed: number;
  pending?: number;
  reserved?: number;
};
export const doorTime = 0.68;
export const duration = (s: LiftState) => 1.1 + Math.abs(s.to - s.from) * 1.45;
const easing = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export function travel(s: LiftState) {
  const idle = s.from === s.to;
  const t = (s.elapsed - doorTime) / duration(s);
  return {
    height: level * (s.from + (s.to - s.from) * easing(t)),
    open: idle
      ? 1
      : 1 -
        easing(s.elapsed / doorTime) +
        easing((s.elapsed - doorTime - duration(s)) / doorTime),
    landing: t < 0.5 ? s.from : s.to,
    idle,
  };
}
export function validLift(p: Pose) {
  const v = building(p.x, p.z),
    s = p.lift;
  if (!v || p.elevation === undefined) return false;
  const onFloor = validHeight(p.x, p.z, p.elevation);
  if (!("floors" in v)) return s === undefined && onFloor;
  const inCar = Math.abs(p.x - v.x) < 1.89 && p.z - v.z < sill;
  if (s === undefined) return !inCar && onFloor;
  if (!validCar(s, v.floors.length)) return false;
  if (inCar) return Math.abs(p.elevation - travel(s).height) < 0.09;
  return onFloor;
}

export function validCar(s: LiftState, floors: number) {
  const landing = (n: number) => Number.isInteger(n) && n >= 0 && n < floors;
  return (
    !!s &&
    typeof s === "object" &&
    landing(s.from) &&
    landing(s.to) &&
    Number.isFinite(s.elapsed) &&
    s.elapsed >= 0 &&
    s.elapsed <= 2 * doorTime + duration(s) &&
    (s.reserved === undefined ||
      (Number.isFinite(s.reserved) && s.reserved >= 0 && s.reserved <= 8)) &&
    (s.pending === undefined ||
      (s.from === s.to && landing(s.pending) && s.pending !== s.from))
  );
}
