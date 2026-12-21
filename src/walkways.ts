import { highrise } from "./highrise";
import { publicTower } from "./west";
import { edge, end, level, start, storey, type Solid } from "./storey";
import { floorCount, type Venue } from "./venues";
import { rect, type Point, type Rect } from "./pathfinding";

const cache = new Map<Venue, ReturnType<typeof build>>();
function build(v: Venue) {
  const floors = Array.from({ length: floorCount(v) }, (_, i) => {
    // Reserve the entire stair opening and lift shaft. Only the dedicated
    // transition states can move a pedestrian through either portal.
    const obstacles: Rect[] = [
      { left: edge - 0.44, right: 12, near: end - 0.42, far: start + 0.42 },
    ];
    if ("floors" in v) obstacles.push(rect(0, -8, 2.48, 2.42));
    return {
      obstacles,
      bounds: { left: -9.95, right: 10.04, near: -9.35, far: i ? 9.42 : 18.8 },
    };
  });
  const solid: Solid = (x, y, z, w, h, d) => {
    for (const [index, f] of floors.entries()) {
      const feet = index * level;
      if (y + h / 2 > feet + 0.01 && y - h / 2 < feet + 1.85)
        f.obstacles.push(rect(x, z, w / 2 + 0.38, d / 2 + 0.38));
    }
  };
  const noop = () => {};
  if ("floors" in v) highrise(v, true, noop, solid);
  else {
    publicTower(v, true, noop, (x, z, w, d, h = 5, base = 0) =>
      solid(x - v.x, base + h / 2, z - v.z, w, h, d),
    );
    storey(v, noop, solid);
  }
  return floors;
}
export function walkway(v: Venue, floor: number) {
  if (!cache.has(v)) cache.set(v, build(v));
  return cache.get(v)![floor];
}

// An approaching person or rolling prop can enter the comfort margin.
// Trim that margin to permit moving away without cutting through the body.
export function avoid(
  list: Rect[],
  from: Point,
  x: number,
  z: number,
  r: number,
) {
  const room = Math.max(Math.abs(from.x - x), Math.abs(from.z - z));
  list.push(rect(x, z, Math.min(r, Math.max(0.01, room - 0.001))));
}
