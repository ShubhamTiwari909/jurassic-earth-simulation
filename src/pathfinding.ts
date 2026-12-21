// Obstacles are already expanded by the walker's clearance, in meters.
export type Point = { x: number; z: number };
export type Rect = { left: number; right: number; near: number; far: number };
export function rect(x: number, z: number, rx: number, rz = rx): Rect {
  return { left: x - rx, right: x + rx, near: z - rz, far: z + rz };
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
function contains(b: Rect, p: Point) {
  return p.x >= b.left && p.x <= b.right && p.z >= b.near && p.z <= b.far;
}

// Clip a whole segment against the two slabs. Checking only endpoints
// would allow diagonal shortcuts across display cases and thin glass.
export function clear(a: Point, b: Point, obstacles: Rect[]) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  for (const r of obstacles) {
    if (
      Math.max(a.x, b.x) < r.left ||
      Math.min(a.x, b.x) > r.right ||
      Math.max(a.z, b.z) < r.near ||
      Math.min(a.z, b.z) > r.far
    )
      continue;
    if (!dx || !dz) return false;
    const x1 = (r.left - a.x) / dx,
      x2 = (r.right - a.x) / dx;
    const z1 = (r.near - a.z) / dz,
      z2 = (r.far - a.z) / dz;
    if (
      Math.max(Math.min(x1, x2), Math.min(z1, z2)) <=
      Math.min(Math.max(x1, x2), Math.max(z1, z2))
    )
      return false;
  }
  return true;
}

// A* on the visible corners of local obstacles. The graph is implicit, so
// empty aisles cost one visibility check and need no grid or baked mesh.
export function route(
  a: Point,
  b: Point,
  bounds: Rect,
  obstacles: Rect[],
): Point[] {
  if (!contains(bounds, b) || obstacles.some((r) => contains(r, b))) return [];
  if (clear(a, b, obstacles)) return [b];
  const nodes: Point[] = [a, b];
  for (const r of obstacles) {
    for (const x of [r.left - 0.035, r.right + 0.035])
      for (const z of [r.near - 0.035, r.far + 0.035]) {
        const p = { x, z };
        if (contains(bounds, p) && !obstacles.some((o) => contains(o, p)))
          nodes.push(p);
      }
  }
  const cost = nodes.map(() => Infinity),
    estimate = cost.slice(),
    parent = new Int32Array(nodes.length);
  const closed = new Uint8Array(nodes.length);
  cost[0] = 0;
  estimate[0] = distance(a, b);
  for (;;) {
    let best = Infinity,
      current = -1;
    for (let i = 0; i < nodes.length; i++) {
      if (!closed[i] && estimate[i] < best) {
        current = i;
        best = estimate[i];
      }
    }
    if (current < 0) return [];
    if (current === 1) {
      const path: Point[] = [];
      for (let i = 1; i !== 0; i = parent[i]) path.push(nodes[i]);
      return path.reverse();
    }
    closed[current] = 1;
    const here = nodes[current];
    for (let i = 1; i < nodes.length; i++) {
      if (closed[i]) continue;
      const next = nodes[i],
        via = cost[current] + distance(here, next);
      if (via >= cost[i] || !clear(here, next, obstacles)) continue;
      cost[i] = via;
      parent[i] = current;
      estimate[i] = via + distance(next, b);
    }
  }
}

export class Pathfinder {
  private path: Point[] = [];
  private retry = 0;
  private target?: Point;
  private bounds?: Rect;
  next(
    position: Point,
    target: Point,
    bounds: Rect,
    obstacles: Rect[],
    dt: number,
  ) {
    if (
      bounds !== this.bounds ||
      !this.target ||
      distance(this.target, target) > 0.01
    ) {
      this.target = target;
      this.bounds = bounds;
      this.path = [];
      this.retry = 0;
    }
    if (clear(position, target, obstacles)) {
      this.path = [];
      this.retry = 0;
      return target;
    }
    // Take a shortcut as soon as a previously blocked segment opens up.
    while (this.path.length && distance(position, this.path[0]) < 0.004)
      this.path.shift();
    while (this.path.length > 1 && clear(position, this.path[1], obstacles))
      this.path.shift();
    if (this.path.length && clear(position, this.path[0], obstacles))
      return this.path[0];
    if ((this.retry -= dt) > 0) return;
    this.path = route(position, target, bounds, obstacles);
    this.retry = this.path.length ? 0.12 : 0.5;
    return this.path[0];
  }
}
