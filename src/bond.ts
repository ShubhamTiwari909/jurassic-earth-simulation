import type { Pose } from "./navigation";
export type Bond = {
  x: number;
  z: number;
  trust: number;
  fed: number;
  stay: boolean;
};
export function validBond(b: Bond, t: number) {
  return (
    !!b &&
    Number.isInteger(b.trust) &&
    b.trust >= 1 &&
    b.trust <= 3 &&
    Number.isFinite(b.fed) &&
    b.fed <= t &&
    typeof b.stay === "boolean" &&
    [b.x, b.z].every((v) => Number.isFinite(v) && Math.abs(v) < 1510)
  );
}
export function befriend(p: Pose) {
  const b = p.bond ?? { x: -90, z: -36, trust: 0, fed: -10, stay: false };
  if (Math.hypot(p.x - b.x, p.z - b.z) > 7) return;
  const ready = p.time - b.fed >= 3;
  return {
    label:
      b.trust === 3
        ? b.stay
          ? "Fern · Follow me"
          : "Fern · Stay here"
        : ready
          ? "Offer shoots · Fern " + b.trust + "/3"
          : "Fern is eating · " + b.trust + "/3",
    run() {
      if (b.trust === 3) b.stay = !b.stay;
      else if (ready) {
        p.bond = b;
        b.trust++;
        b.fed = p.time;
      }
    },
  };
}
export function follow(p: Pose, dt: number) {
  const b = p.bond;
  if (!b || b.trust < 3 || b.stay) return;
  const d = Math.hypot(p.x - b.x, p.z - b.z);
  if (d > 55) {
    b.x = p.x + 4 * Math.cos(p.yaw);
    b.z = p.z - 4 * Math.sin(p.yaw);
  } else if (d > 3) {
    const step = Math.min(d - 3, dt * 5);
    b.x += ((p.x - b.x) * step) / d;
    b.z += ((p.z - b.z) * step) / d;
  }
}
