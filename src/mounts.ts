import type { Pose } from "./navigation";
import { safe } from "./navigation";
import { clearOfHerd } from "./wildlife";
import type { Block } from "./types";
export function mountLabel(p: Pose, blocks: Block[]) {
  if (p.depth !== undefined) return "";
  if (p.mount === "sky")
    return safe("earth", p.x, p.z, blocks) && clearOfHerd(p, p.x, p.z)
      ? "Land"
      : "Find open ground";
  if (p.mount) return "Dismount";
  if (Math.hypot(p.x + 430, p.z - 306) < 7) return "Fly pterosaur";
  if (p.bond?.trust === 3 && Math.hypot(p.bond.x - p.x, p.bond.z - p.z) < 6)
    return "Ride Fern";
  return "";
}
export function toggleMount(p: Pose, blocks: Block[]) {
  const label = mountLabel(p, blocks);
  if (!label || label === "Find open ground") return;
  if (p.mount) {
    delete p.mount;
    if (p.bond && !p.bond.stay) {
      p.bond.x = p.x + 2;
      p.bond.z = p.z;
    }
  } else if (label === "Fly pterosaur") p.mount = "sky";
  else {
    p.mount = "fern";
    p.bond!.stay = false;
  }
  p.pitch = -0.17;
}
