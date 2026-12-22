import { clearOfHerd } from "./wildlife";
import { alarm } from "./eruption";
import { earthBounds, caldera, ventDistance, river } from "./geo";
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
    Number.isFinite(b.x) &&
    Number.isFinite(b.z) &&
    Math.abs(b.x) < earthBounds.x + 10 &&
    Math.abs(b.z) < earthBounds.z + 10
  );
}

export const breeds = ["Runner", "Stegosaurus", "Camarasaurus", "Raptor"];
export const pace = [8, 5, 6, 12];
// Append new residents to preserve saved rider IDs. Fern keeps the legacy bond.
export const homes = [
  { name: "Fern", kind: 0, x: -90, z: -36 },
  { name: "Ember", kind: 1, x: 2.3, z: -5.4 },
  { name: "Willow", kind: 2, x: 490, z: -121 },
  { name: "Flint", kind: 3, x: 950, z: -655 },
  { name: "Cedar", kind: 1, x: -950, z: -855 },
  { name: "Juniper", kind: 2, x: 850, z: 945 },
  { name: "Swift", kind: 3, x: river(60) - 10, z: 55 },
  { name: "Maple", kind: 1, x: river(800) - 8, z: 800 },
  { name: "Brook", kind: 0, x: river(-300) - 13, z: -305 },
  { name: "Dune", kind: 3, x: -950, z: 945 },
  { name: "Moss", kind: 2, x: -725, z: 665 },
  { name: "Ochre", kind: 1, x: 735, z: 345 },
  { name: "Ash", kind: 3, x: 340, z: 765 },
  { name: "Pine", kind: 0, x: -415, z: -595 },
  { name: "Ivy", kind: 2, x: 430, z: -885 },
  { name: "Frost", kind: 3, x: 1847, z: -654 },
  { name: "Tundra", kind: 1, x: 1850, z: -663 },
];
export function resident(p: Pose, i: number) {
  const b = i === 0 ? p.bond : p.friends?.[i];
  return b ?? { x: homes[i].x, z: homes[i].z, trust: 0, fed: -10, stay: false };
}
export function rider(p: Pose) {
  return p.mount === "fern" ? 0 : typeof p.mount === "number" ? p.mount : -1;
}
export function nearest(p: Pose, trusted = false) {
  let best = -1,
    score = Infinity;
  for (let i = 0; i < homes.length; i++) {
    const b = resident(p, i);
    if (trusted && b.trust !== 3) continue;
    const d = Math.hypot(p.x - b.x, p.z - b.z);
    if (d > (trusted ? 6 : 7)) continue;
    // A following animal should not prevent feeding a new one.
    const weight =
      d -
      (!trusted && b.trust < 3
        ? 7
        : b.trust === 3 && p.time - b.fed < 4
          ? 4
          : 0);
    if (weight < score) {
      best = i;
      score = weight;
    }
  }
  return best;
}
export function lead(p: Pose, id: number) {
  homes.forEach((_, i) => {
    const a = resident(p, i);
    if (a.trust === 3) a.stay = i !== id;
  });
}
export function befriend(p: Pose) {
  const i = nearest(p);
  if (i < 0) return;
  const b = resident(p, i),
    { name, kind } = homes[i],
    ready = p.time - b.fed >= 3;
  return {
    label:
      b.trust === 3
        ? name + (b.stay ? " · Follow me" : " · Stay here")
        : (ready
            ? "Offer shoots · " + name + " · " + breeds[kind]
            : name + " is eating") +
          " " +
          b.trust +
          "/3",
    run() {
      if (b.trust === 3) {
        if (b.stay) lead(p, i);
        else b.stay = true;
      } else if (ready) {
        if (i === 0) p.bond = b;
        else (p.friends ??= {})[i] = b;
        b.trust++;
        b.fed = p.time;
        if (b.trust === 3) lead(p, i);
      }
    },
  };
}
export function follow(p: Pose, dt: number, wild: Footprint[] = []) {
  if (p.depth || p.mount === "sky") return;
  homes.forEach((_, i) => {
    const b = resident(p, i);
    if (b.trust < 3 || b.stay) return;
    if (rider(p) === i) {
      b.x = p.x;
      b.z = p.z;
      return;
    }
    function advance(x: number, z: number) {
      if (
        !blockedByAnimal(p, i, b, x, z, wild) &&
        clearOfHerd(p, x, z, radius(i) - 0.35, b)
      ) {
        b.x = x;
        b.z = z;
      }
    }
    if (alarm(b.x, b.z, p.time)) {
      const r = ventDistance(b.x, b.z);
      if (r < 1960) {
        advance(
          b.x + dt * 8 * (r ? (b.x - caldera.x) / r : 1),
          b.z + dt * 8 * (r ? (b.z - caldera.z) / r : 0),
        );
      }
      return;
    }
    const d = Math.hypot(p.x - b.x, p.z - b.z);
    if (d > 55) {
      advance(p.x - 4 * Math.cos(p.yaw), p.z + 4 * Math.sin(p.yaw));
    } else if (d > 3) {
      const step = Math.min(d - 3, dt * 5);
      const x = b.x + ((p.x - b.x) * step) / d,
        z = b.z + ((p.z - b.z) * step) / d;
      advance(x, z);
    }
  });
}

// Ground footprints cover the legs and torso, leaving room for tails to swing.
export const radii = [1.1, 1.95, 2.45, 1.45];
export function radius(i: number) {
  return i < 0 ? 0.35 : radii[homes[i].kind];
}
export type Footprint = { x: number; z: number; radius: number };
export function approaching(
  a: { x: number; z: number },
  x: number,
  z: number,
  b: { x: number; z: number },
  gap: number,
) {
  const d = (x - b.x) ** 2 + (z - b.z) ** 2;
  return d < gap * gap && d < (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
}
export function blockedByAnimal(
  p: Pose,
  i: number,
  from: { x: number; z: number },
  x: number,
  z: number,
  wild: Footprint[],
) {
  const r = radius(i);
  return (
    homes.some(
      (_, j) =>
        i !== j && approaching(from, x, z, resident(p, j), r + radius(j)),
    ) || wild.some((a) => approaching(from, x, z, a, r + a.radius))
  );
}
