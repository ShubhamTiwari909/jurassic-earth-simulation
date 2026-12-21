import type { Id } from "./types";
import type { Pose } from "./navigation";

export function lastVisit(requested: string | null, reload: boolean) {
  const direct =
    requested === "earth" || requested === "city" ? requested : null;
  try {
    const s = JSON.parse(localStorage.getItem("wb-session") || "null");
    if (
      s?.version === 1 &&
      (s.id === "city" || s.id === "earth") &&
      (reload || !direct || direct === s.id)
    ) {
      return {
        id: s.id as Id,
        started: true,
        playing: reload && s.playing === true,
      };
    }
  } catch {}
  return { id: direct ?? ("earth" as Id), started: false, playing: false };
}
export function persist(id: Id, p: Pose, playing: boolean) {
  try {
    const position = Math.hypot(p.x, p.z + 32) <= 3 ? { ...p, z: -27 } : p;
    localStorage.setItem(
      "wb-" + id,
      JSON.stringify({ version: 1, p: position }),
    );
    localStorage.setItem(
      "wb-session",
      JSON.stringify({ version: 1, id, playing }),
    );
    return true;
  } catch {
    return false;
  }
}
