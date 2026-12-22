import { service, localLine } from "./rail-clock";
import type { Pose } from "./navigation";
import { schedule, track, period } from "./transit";

const stops = [
  { x: 0, z: -100, side: 1, name: "Garden Exchange" },
  { x: 500, z: -600, side: -1, name: "North Terminal" },
] as const;
export const platformHeight = 9.4;
export type Deck = 0 | 1 | "train";
const clamp = (x: number, r: number) => Math.max(-r, Math.min(r, x));

function car(time: number) {
  const { d } = schedule(time);
  const pos = track(d),
    next = track(d + 0.1);
  const yaw = Math.atan2(pos.y - next.y, next.x - pos.x);
  return { x: pos.x + 3 * Math.cos(yaw), z: pos.y - 3 * Math.sin(yaw), yaw };
}
export function moveDeck(p: Pose, dx: number, dz: number, dt: number) {
  if (p.deck === "train") {
    const t = service(p, localLine, p.time),
      now = car(t),
      before = car(t - dt);
    const change = now.yaw - before.yaw;
    p.yaw += Math.atan2(Math.sin(change), Math.cos(change));
    p.x = now.x;
    p.z = now.z;
  } else if (p.deck === 0 || p.deck === 1) {
    const s = stops[p.deck];
    p.x = s.x + clamp(p.x + dx - s.x, 19);
    p.z = s.z + 4.6 * s.side + clamp(p.z + dz - s.z - 4.6 * s.side, 2.3);
  }
}
export function validDeck(p: Pose) {
  if (p.deck === undefined) return true;
  if (p.deck !== 0 && p.deck !== 1 && p.deck !== "train") return false;
  const copy = { ...p };
  moveDeck(copy, 0, 0, 0);
  return Math.hypot(copy.x - p.x, copy.z - p.z) < 0.001;
}
function platform(p: Pose, index: 0 | 1) {
  const s = stops[index];
  Object.assign(p, {
    deck: index,
    x: s.x,
    z: s.z + 4.6 * s.side,
    pitch: 0,
    yaw: index * Math.PI,
  });
}
export function transitAction(p: Pose) {
  const { segment, local, open } = schedule(service(p, localLine, p.time));
  const current = segment === 0 ? 0 : 1;
  const next = current === 0 ? 1 : 0;
  if (p.deck === "train") {
    if (local < 2)
      return {
        label: "Wait for doors at " + stops[current].name,
        run: () => {
          p.time += 3 - local;
        },
      };
    if (open === 1)
      return {
        label: "Exit at " + stops[current].name,
        run: () => platform(p, current),
      };
    return {
      label: "Skip to " + stops[next].name,
      run: () => {
        p.time += period - local + 3;
        platform(p, next);
      },
    };
  }
  if (p.deck !== undefined) {
    const index = p.deck,
      s = stops[index];
    if (Math.abs(p.x - s.x) >= 9)
      return {
        label: "Lift to street",
        run: () => {
          delete p.deck;
          Object.assign(p, {
            x: s.x,
            z: s.z + s.side * 11,
            yaw: (1 - index) * Math.PI,
            pitch: 0,
          });
        },
      };
    if (current === index && open === 1)
      return {
        label: "Board for " + stops[next].name,
        run: () => {
          Object.assign(p, car(service(p, localLine, p.time)), {
            deck: "train",
            pitch: 0,
          });
        },
      };
    return {
      label: "Wait for train · fast-forward",
      run: () => {
        const until = current === index ? (local < 2 ? 0 : 2 * period) : period;
        p.time += until - local + 3;
      },
    };
  }
  for (const index of [0, 1] as const) {
    const s = stops[index];
    if (Math.abs(p.x - s.x) < 18 && Math.abs(p.z - s.z - 8 * s.side) < 5)
      return {
        label: "Lift to " + s.name + " platform",
        run: () => platform(p, index),
      };
  }
}
