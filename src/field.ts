// A map of the way to one place on foot, for everybody around it. It spreads
// from the target a few cells at a time, so that no single frame pays for it.
type Spot = { x: number; z: number };
const cell = 1.5,
  half = 64,
  bin = 6,
  n = half * 2 + 1;
const around = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
// Blocks sorted by place, so that a question about one spot stays cheap.
export class Bins<B extends { x: number; z: number; w: number; d: number }> {
  private map = new Map<number, B[]>();
  constructor(list: B[], at: Spot, reach = half * cell + 2) {
    const clip = (v: number, c: number) =>
      Math.floor(Math.max(c - reach, Math.min(c + reach, v)) / bin);
    for (const b of list) {
      if (
        Math.abs(b.x - at.x) > b.w / 2 + reach ||
        Math.abs(b.z - at.z) > b.d / 2 + reach
      )
        continue;
      const x1 = clip(b.x + b.w / 2 + 0.6, at.x),
        z1 = clip(b.z + b.d / 2 + 0.6, at.z);
      for (let i = clip(b.x - b.w / 2 - 0.6, at.x); i <= x1; i++)
        for (let j = clip(b.z - b.d / 2 - 0.6, at.z); j <= z1; j++) {
          const k = i * 65536 + j,
            q = this.map.get(k);
          if (q) q.push(b);
          else this.map.set(k, [b]);
        }
    }
  }
  at(x: number, z: number): B[] {
    return (
      this.map.get(Math.floor(x / bin) * 65536 + Math.floor(z / bin)) ?? none
    );
  }
}
const none: never[] = [];
type Sheet = {
  // The middle cell, and the steps from there to every other one.
  cx: number;
  cz: number;
  steps: Int16Array;
  floor: Float32Array;
};
const sheet = (): Sheet => ({
  cx: 1e6,
  cz: 1e6,
  steps: new Int16Array(n * n).fill(-1),
  floor: new Float32Array(n * n),
});
export class Field {
  private now = sheet();
  private next = sheet();
  private queue = new Int32Array(n * n);
  private head = 0;
  private tail = 0;
  private pause = 0;
  private wanted = 0;
  // `floor` gives the height of the ground at a place that can be reached
  // from the height `y` at another one, or nothing where nobody can stand.
  constructor(
    private floor: (
      x: number,
      z: number,
      y: number,
      fromX: number,
      fromZ: number,
    ) => number | undefined,
    // Called before the map spreads anew.
    private fresh = () => {},
  ) {}
  // Everything is out of date, after a jump to somewhere else.
  reset() {
    this.now.cx = 1e6;
    this.head = this.tail = this.pause = 0;
  }
  step(dt: number, to: Spot & { y: number }, budget = 1800) {
    if ((this.wanted -= dt) <= 0) return;
    if (this.head === this.tail) {
      if ((this.pause -= dt) > 0) return;
      this.pause = 0.3;
      this.fresh();
      const s = this.next;
      s.cx = Math.round(to.x / cell);
      s.cz = Math.round(to.z / cell);
      s.steps.fill(-1);
      const mid = half * n + half;
      s.steps[mid] = 0;
      s.floor[mid] = to.y;
      this.queue[0] = mid;
      this.head = 0;
      this.tail = 1;
    }
    const { steps, floor, cx, cz } = this.next;
    while (this.head < this.tail && budget-- > 0) {
      const at = this.queue[this.head++],
        i = at % n,
        j = (at - i) / n;
      for (const [a, b] of around) {
        const x = i + a,
          z = j + b,
          k = z * n + x;
        if (x < 0 || z < 0 || x >= n || z >= n || steps[k] !== -1) continue;
        // Not round a corner that is too tight.
        if (a && b && (steps[j * n + x] < 0 || steps[z * n + i] < 0)) continue;
        const y = this.floor(
          (cx + x - half) * cell,
          (cz + z - half) * cell,
          floor[at],
          (cx + i - half) * cell,
          (cz + j - half) * cell,
        );
        // Another way may still reach it at another height.
        if (y === undefined) continue;
        steps[k] = steps[at] + 1;
        floor[k] = y;
        this.queue[this.tail++] = k;
      }
    }
    if (this.head === this.tail) {
      [this.now, this.next] = [this.next, this.now];
      this.head = this.tail = 0;
    }
  }
  // The next place on the way from `q`, or nothing if there is no way.
  way(q: Spot & { y: number }): Spot | undefined {
    this.wanted = 1.5;
    const { cx, cz, steps, floor } = this.now;
    let i = Math.round(q.x / cell) - cx + half,
      j = Math.round(q.z / cell) - cz + half;
    const read = (i: number, j: number) =>
      i < 0 || j < 0 || i >= n || j >= n ? -1 : steps[j * n + i];
    let best = read(i, j);
    // Too close to a wall: first to the nearest free place, not across.
    if (best < 0) {
      let near = Infinity,
        to: Spot | undefined;
      for (const [a, b] of around) {
        if (read(i + a, j + b) < 0) continue;
        const x = (cx + i + a - half) * cell,
          z = (cz + j + b - half) * cell,
          d = Math.hypot(x - q.x, z - q.z);
        if (d < near) {
          near = d;
          to = { x, z };
        }
      }
      return to;
    }
    if (Math.abs(floor[j * n + i] - q.y) > 1.2) return;
    const i0 = i,
      j0 = j;
    // Two cells ahead make a smoother line than one, if nothing is between.
    for (let hop = 0; hop < 2; hop++) {
      let to: [number, number] | undefined;
      for (const [a, b] of around) {
        const s = read(i + a, j + b);
        if (s < 0 || s >= best) continue;
        if (a && b && (read(i + a, j) < 0 || read(i, j + b) < 0)) continue;
        best = s;
        to = [i + a, j + b];
      }
      if (!to) break;
      let open = true;
      for (let x = Math.min(i0, to[0]); x <= Math.max(i0, to[0]); x++)
        for (let z = Math.min(j0, to[1]); z <= Math.max(j0, to[1]); z++)
          open &&= read(x, z) >= 0;
      if (hop && !open) break;
      [i, j] = to;
    }
    return { x: (cx + i - half) * cell, z: (cz + j - half) * cell };
  }
}
