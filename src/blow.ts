// How the infected are struck, and the falls that suit each cause.
export type Zone = "head" | "body" | "arm" | "leg";
export type Blow = {
  cause: "bullet" | "pellets" | "blast" | "car" | "blunt" | "blade";
  zone: Zone;
  // Where it landed and the direction it travelled.
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  // Metres to the left or right of the middle of the body.
  side: number;
  // Pellets that landed, closeness to a blast from 0 to 1, or metres a second.
  power: number;
};
export const harm: Record<Zone, number> = {
  head: 2.5,
  body: 1,
  arm: 0.6,
  leg: 0.7,
};
// A crawler stretches this far in front of and behind its own position.
export const crawler = { height: 0.62, front: 0.95, back: 0.9 };
// Where a shot first meets a crawler facing it, or nothing. `slope` is the
// climb of a shot fired from `eye` metres up, `middle` the crawler's distance.
export function meets(eye: number, slope: number, middle: number) {
  const first = middle - crawler.front;
  // The raised head first, then the lower back and legs.
  for (const [from, to, height] of [
    [first, first + 0.45, crawler.height],
    [first + 0.45, middle + crawler.back, 0.4],
  ]) {
    const at = Math.max(0.1, from, (height - eye) / Math.min(-1e-6, slope));
    if (at < to && eye + slope * at > 0) return at;
  }
}
// `at` is the height of the hit as a share of the target's own height, or for
// a crawler the metres between its front and the hit.
export function zoneAt(at: number, side: number, crawling = false): Zone {
  const off = Math.abs(side);
  if (crawling) return at < 0.45 && off < 0.18 ? "head" : "body";
  if (at > 0.8) return off < 0.18 ? "head" : "body";
  if (at < 0.46) return "leg";
  return off > 0.24 ? "arm" : "body";
}

export const styles = [
  "crumple",
  "knees",
  "back",
  "forward",
  "spin",
  "thrown",
  "flung",
  "tumble",
  "slump",
  "roll",
] as const;
export type Style = (typeof styles)[number];
function suited(b: Blow, crawling: boolean): Style[] {
  if (b.cause === "blast") return ["flung", "tumble"];
  if (b.cause === "car") return ["tumble", "flung"];
  if (crawling) return ["slump", "roll"];
  if (b.cause === "blunt") return ["thrown", "spin", "back"];
  if (b.cause === "pellets" && b.power >= 3) return ["thrown", "spin"];
  if (b.zone === "head") return ["back", "crumple", "knees"];
  if (b.zone === "leg") return ["forward", "crumple"];
  if (b.zone === "arm" || Math.abs(b.side) > 0.13)
    return ["spin", "crumple", "back"];
  return ["knees", "crumple", "forward", "back"];
}
// Never the same fall twice in a row for the same kind of hit.
export function chooser(random = Math.random) {
  let last: Style | undefined;
  return (b: Blow, crawling = false) => {
    const list = suited(b, crawling).filter((s) => s !== last);
    return (last = list[Math.floor(random() * list.length) % list.length]);
  };
}
