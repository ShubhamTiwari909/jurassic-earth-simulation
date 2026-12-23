// Solid blocks with a bottom and a top, and routes across the surfaces they
// make. Streets are the ground layer. Roofs, floors and tunnels sit on others.
export type Block = {
  x: number;
  z: number;
  w: number;
  d: number;
  // Top and bottom in metres. Blocks start at the ground unless `lo` is set.
  h: number;
  lo?: number;
  // A ramp climbs from `lo` to `h` along +x, -x, +z or -z. It is 0.3 m thick.
  ramp?: "+x" | "-x" | "+z" | "-z";
  // Zombies may walk on top.
  deck?: boolean;
  // Colour of blocks that are drawn as they are.
  look?: number;
};
export type Spot = { x: number; y: number; z: number };
export type Ladder = {
  x: number;
  z: number;
  lo: number;
  hi: number;
  // Where a climber stands before and after.
  foot: Spot;
  head: Spot;
  // Direction from the ladder towards the wall.
  nx: number;
  nz: number;
  // Loose ladders can be kicked away and set up again.
  loose?: boolean;
  // Drawn as a vine.
  vine?: boolean;
  down?: boolean;
};
export type Zip = { from: Spot; to: Spot };
export const stepUp = 0.5;
export const reach = 1.75;

export function topAt(b: Block, x: number, z: number) {
  if (!b.ramp) return b.h;
  const lo = b.lo ?? 0,
    along = b.ramp[1] === "x" ? (x - b.x) / b.w + 0.5 : (z - b.z) / b.d + 0.5,
    t = Math.min(1, Math.max(0, b.ramp[0] === "+" ? along : 1 - along));
  return lo + (b.h - lo) * t;
}
export const baseAt = (b: Block, x: number, z: number) =>
  b.ramp ? topAt(b, x, z) - 0.3 : (b.lo ?? 0);

const size = 8;
export function solids(ground: (x: number, z: number, y: number) => number) {
  const cells = new Map<number, Block[]>(),
    none: Block[] = [];
  const key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;
  function add(b: Block) {
    for (
      let i = Math.floor((b.x - b.w / 2 - 1) / size);
      i <= Math.floor((b.x + b.w / 2 + 1) / size);
      i++
    )
      for (
        let j = Math.floor((b.z - b.d / 2 - 1) / size);
        j <= Math.floor((b.z + b.d / 2 + 1) / size);
        j++
      ) {
        const k = key(i, j),
          list = cells.get(k);
        if (list) list.push(b);
        else cells.set(k, [b]);
      }
  }
  // Every block within a metre of a point, and some further ones.
  const at = (x: number, z: number) =>
    cells.get(key(Math.floor(x / size), Math.floor(z / size))) ?? none;
  const over = (b: Block, x: number, z: number, r: number) =>
    Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r;
  // The highest surface at or just above the feet.
  function floor(x: number, z: number, y: number, r = 0.18) {
    let best = ground(x, z, y);
    for (const b of at(x, z)) {
      if (!over(b, x, z, r)) continue;
      const top = topAt(b, x, z);
      if (top <= y + stepUp && top > best) best = top;
    }
    return best;
  }
  // Whether a body of this height has room at a point.
  function fits(x: number, z: number, y: number, tall = 1.7, r = 0.3) {
    for (const b of at(x, z))
      if (
        over(b, x, z, r) &&
        topAt(b, x, z) > y + stepUp &&
        baseAt(b, x, z) < y + tall
      )
        return false;
    return true;
  }
  // The lowest underside above a point.
  function ceiling(x: number, z: number, y: number) {
    let best = Infinity;
    for (const b of at(x, z)) {
      const base = baseAt(b, x, z);
      if (over(b, x, z, 0.2) && base > y && base < best) best = base;
    }
    return best;
  }
  const inside = (x: number, y: number, z: number) =>
    at(x, z).some(
      (b) => over(b, x, z, 0) && topAt(b, x, z) >= y && baseAt(b, x, z) <= y,
    );
  // A set of blocks around a wider area, each listed once.
  function around(x: number, z: number, r: number) {
    const found = new Set<Block>();
    for (
      let i = Math.floor((x - r) / size);
      i <= Math.floor((x + r) / size);
      i++
    )
      for (
        let j = Math.floor((z - r) / size);
        j <= Math.floor((z + r) / size);
        j++
      )
        for (const b of cells.get(key(i, j)) ?? none)
          if (over(b, x, z, r)) found.add(b);
    return [...found];
  }
  return { add, at, floor, fits, ceiling, inside, around };
}
export type Solids = ReturnType<typeof solids>;

// Distance along a ray to the first block it enters, up to `far`. The ray
// climbs `slope` metres for each metre covered along (dx, dz).
export function sight(
  list: Iterable<Block>,
  x: number,
  y: number,
  z: number,
  dx: number,
  dz: number,
  slope: number,
  far: number,
  // Filled with the block that was hit.
  hit?: { block?: Block },
) {
  let nearest = far;
  for (const b of list) {
    const tx = (b.x - x) / dx,
      tz = (b.z - z) / dz,
      rx = Math.abs(b.w / dx / 2),
      rz = Math.abs(b.d / dz / 2);
    let from = Math.max(tx - rx, tz - rz, 0),
      to = Math.min(tx + rx, tz + rz, nearest);
    if (from > to) continue;
    if (b.ramp) {
      // Walk through the ramp in short steps.
      for (let t = from; t <= to; t += 0.2) {
        const px = x + dx * t,
          pz = z + dz * t,
          h = y + slope * t;
        if (h <= topAt(b, px, pz) && h >= baseAt(b, px, pz)) {
          nearest = t;
          if (hit) hit.block = b;
          break;
        }
      }
      continue;
    }
    const lo = b.lo ?? 0,
      s = Math.abs(slope) < 1e-9 ? 1e-9 : slope,
      a = (lo - y) / s,
      c = (b.h - y) / s;
    from = Math.max(from, Math.min(a, c));
    to = Math.min(to, Math.max(a, c));
    if (from <= to && from < nearest) {
      nearest = from;
      if (hit) hit.block = b;
    }
  }
  return nearest;
}

// Walking routes above and below the streets. Ground cells keep the numbers of
// the street grid and layered nodes follow on from them.
export type Link = {
  from: number;
  to: number;
  ladder?: Ladder;
  drop?: boolean;
};
export function layers(
  world: Solids,
  decks: Block[],
  ladders: Ladder[],
  grid: {
    cells: number;
    index: (x: number, z: number) => number;
    open: (k: number) => boolean;
  },
) {
  const xs: number[] = [],
    ys: number[] = [],
    zs: number[] = [];
  // Nodes above one another form a chain from `heads` through `next`.
  const heads = new Int32Array(grid.cells).fill(-1),
    next: number[] = [];
  // Ladders, drops and joins to the street that lead to a node, so a search
  // from the player runs backwards. Level neighbours sit in `beside`.
  const into = new Map<number, Link[]>();
  const add = (link: Link) => {
    const list = into.get(link.to);
    if (list) list.push(link);
    else into.set(link.to, [link]);
  };
  const both = (a: number, b: number, ladder?: Ladder) => {
    add({ from: a, to: b, ladder });
    add({ from: b, to: a, ladder });
  };
  for (const b of decks)
    for (
      let x = Math.ceil(b.x - b.w / 2 + 0.05);
      x <= Math.floor(b.x + b.w / 2 - 0.05);
      x++
    )
      for (
        let z = Math.ceil(b.z - b.d / 2 + 0.05);
        z <= Math.floor(b.z + b.d / 2 - 0.05);
        z++
      ) {
        const y = topAt(b, x, z),
          k = grid.index(x, z);
        if (!world.fits(x, z, y, 1.6, 0.25)) continue;
        // Another surface a little higher covers this one.
        if (world.floor(x, z, y, 0) > y + 0.02) continue;
        let taken = false;
        for (let i = heads[k]; i >= 0 && !taken; i = next[i])
          taken = Math.abs(ys[i] - y) < 0.3;
        if (taken) continue;
        next.push(heads[k]);
        heads[k] = xs.length;
        xs.push(x);
        ys.push(y);
        zs.push(z);
      }
  const height = (n: number) => (n < grid.cells ? 0 : ys[n - grid.cells]);
  // The node under a pair of feet, or -1.
  function nodeAt(x: number, z: number, y: number) {
    const k = grid.index(x, z);
    let best = -1,
      gap = 0.9;
    for (let i = heads[k] ?? -1; i >= 0; i = next[i]) {
      const off = Math.abs(ys[i] - y);
      if (off < gap) {
        gap = off;
        best = grid.cells + i;
      }
    }
    return best >= 0 ? best : Math.abs(y) < 0.9 ? k : -1;
  }
  // As above, but looks around when the feet are on an edge or in the air.
  function nearest(x: number, z: number, y: number) {
    let best = -1,
      gap = Infinity;
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const k = grid.index(x + i, z + j),
          flat = Math.hypot(i, j);
        const weigh = (n: number, h: number) => {
          const off = y - h;
          // Someone in the air comes down, not up.
          const cost = flat + (off < -0.6 ? 6 - off * 2 : Math.abs(off) * 0.35);
          if (cost < gap) {
            gap = cost;
            best = n;
          }
        };
        for (let n = heads[k] ?? -1; n >= 0; n = next[n])
          weigh(grid.cells + n, ys[n]);
        if (grid.open(k)) weigh(k, 0);
      }
    return best;
  }
  const beside = new Int32Array(xs.length * 4).fill(-1);
  for (let i = 0; i < xs.length; i++) {
    const a = grid.cells + i;
    for (const [side, [dx, dz]] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].entries()) {
      const k = grid.index(xs[i] + dx, zs[i] + dz);
      let level = false;
      for (let n = heads[k] ?? -1; n >= 0; n = next[n])
        if (Math.abs(ys[n] - ys[i]) <= 0.65) {
          level = true;
          beside[i * 4 + side] = grid.cells + n;
        }
      if (grid.open(k) && Math.abs(ys[i]) <= 0.65) {
        level = true;
        both(a, k);
      }
      if (level) continue;
      // Off the edge, onto whatever is below. Only short drops.
      const x = xs[i] + dx,
        z = zs[i] + dz;
      if (!world.fits(x, z, ys[i], 1.6, 0.2)) continue;
      const below = world.floor(x, z, ys[i] - 0.6, 0),
        n = nodeAt(x, z, below);
      if (n < 0 || ys[i] - below > 8.6) continue;
      if (n >= grid.cells || grid.open(n)) add({ from: a, to: n, drop: true });
    }
  }
  for (const l of ladders) {
    const a = nearest(l.foot.x, l.foot.z, l.foot.y),
      b = nearest(l.head.x, l.head.z, l.head.y);
    if (a >= 0 && b >= 0 && a !== b) both(a, b, l);
  }
  // Marks the nodes found in `into`, because a search visits them all.
  const joined = new Uint8Array(grid.cells + xs.length);
  for (const n of into.keys()) joined[n] = 1;
  return {
    count: xs.length,
    into,
    joined,
    beside,
    height,
    nodeAt,
    nearest,
    x: (n: number) => xs[n - grid.cells],
    z: (n: number) => zs[n - grid.cells],
  };
}
