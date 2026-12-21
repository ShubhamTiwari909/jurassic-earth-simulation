import { launch, roost } from "./soaring";
import { homes, lead, nearest, resident, rider } from "./bond";
import type { Pose } from "./navigation";
import { safe } from "./navigation";
import { clearOfHerd } from "./wildlife";
import type { Block } from "./types";
export function landingClear(p: Pose, blocks: Block[]) {
  return safe("earth", p.x, p.z, blocks) && clearOfHerd(p, p.x, p.z);
}
export function mountLabel(p: Pose, blocks: Block[]) {
  if (p.depth !== undefined) return "";
  if (p.mount === "sky")
    return p.air?.landing
      ? "Cancel landing"
      : landingClear(p, blocks)
        ? "Land"
        : "Find open ground";
  if (p.mount) return "Dismount";
  const perch = p.perch ?? roost;
  if (Math.hypot(p.x - perch.x, p.z - perch.z) < 7) return "Fly pterosaur";
  const id = nearest(p, true);
  if (id >= 0) return "Ride " + homes[id].name;
  return "";
}
export function toggleMount(p: Pose, blocks: Block[]) {
  const label = mountLabel(p, blocks);
  if (!label || label === "Find open ground") return;
  if (p.mount === "sky" && p.air && p.air.wing > 0) {
    p.air.landing = !p.air.landing;
    return;
  }
  if (p.mount) {
    delete p.air;
    const id = rider(p);
    if (id >= 0) {
      const a = resident(p, id);
      a.x = p.x + 3 * Math.cos(p.yaw);
      a.z = p.z - 3 * Math.sin(p.yaw);
    }
    delete p.mount;
  } else if (label === "Fly pterosaur") {
    p.mount = "sky";
    p.air = launch(p);
  } else {
    const id = nearest(p, true);
    lead(p, id);
    p.mount = id || "fern";
  }
  p.pitch = -0.17;
}
