import * as T from "three";
import { finishMap } from "./coachwork";

// Collects painted shapes and hands them over as one mesh, so that a detailed
// car costs a few draw calls.
export function mesher() {
  const position: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    uv: number[] = [];
  const c = new T.Color(),
    v = new T.Vector3(),
    m = new T.Matrix4(),
    n = new T.Matrix3(),
    e = new T.Euler(),
    q = new T.Quaternion(),
    one = new T.Vector3(1, 1, 1);
  function add(
    geometry: T.BufferGeometry,
    paint: number,
    at: [number, number, number] = [0, 0, 0],
    turn: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] | undefined = undefined,
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    m.compose(
      v.set(...at).clone(),
      q.setFromEuler(e.set(...turn)),
      scale ? new T.Vector3(...scale) : one,
    );
    n.getNormalMatrix(m);
    c.set(paint);
    const p = g.attributes.position,
      r = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      position.push(v.x, v.y, v.z);
      uv.push(v.x + v.y * 0.7, v.z);
      v.fromBufferAttribute(r, i).applyMatrix3(n).normalize();
      normal.push(v.x, v.y, v.z);
      color.push(c.r, c.g, c.b);
    }
    if (g !== geometry) g.dispose();
    geometry.dispose();
  }
  // A smooth surface through a grid of points. Holes are left out.
  function skin(
    grid: T.Vector3[][],
    paint: number | ((i: number, j: number) => number),
    open?: (i: number, j: number) => boolean,
  ) {
    const rows = grid.length,
      cols = grid[0].length,
      flat = new T.BufferGeometry();
    flat.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        grid.flat().flatMap((p) => [p.x, p.y, p.z]),
        3,
      ),
    );
    const faces: number[] = [];
    for (let i = 0; i + 1 < rows; i++)
      for (let j = 0; j + 1 < cols; j++) {
        const a = i * cols + j;
        faces.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
      }
    flat.setIndex(faces);
    flat.computeVertexNormals();
    const p = flat.attributes.position,
      r = flat.attributes.normal;
    for (let i = 0; i + 1 < rows; i++)
      for (let j = 0; j + 1 < cols; j++) {
        if (open?.(i, j)) continue;
        c.set(typeof paint === "number" ? paint : paint(i, j));
        const a = i * cols + j;
        for (const k of [a, a + 1, a + cols, a + 1, a + cols + 1, a + cols]) {
          position.push(p.getX(k), p.getY(k), p.getZ(k));
          normal.push(r.getX(k), r.getY(k), r.getZ(k));
          uv.push(p.getX(k) + p.getY(k) * 0.7, p.getZ(k));
          color.push(c.r, c.g, c.b);
        }
      }
    flat.dispose();
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    paint: number,
    tilt = 0,
    roll = 0,
    yaw = 0,
  ) => add(new T.BoxGeometry(w, h, d), paint, [x, y, z], [tilt, yaw, roll]);
  // A round bar between two points.
  function rod(
    a: [number, number, number],
    b: [number, number, number],
    r: number,
    paint: number,
    sides = 8,
  ) {
    const from = new T.Vector3(...a),
      way = new T.Vector3(...b).sub(from),
      long = way.length();
    q.setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize());
    const turn = new T.Euler().setFromQuaternion(q);
    add(
      new T.CylinderGeometry(r, r, long, sides),
      paint,
      from.addScaledVector(way, long / 2).toArray(),
      [turn.x, turn.y, turn.z],
    );
  }
  function finish(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    return new T.Mesh(g, material);
  }
  return {
    add,
    skin,
    box,
    rod,
    finish,
    get size() {
      return position.length / 9;
    },
  };
}
export const enamel = () =>
  new T.MeshStandardMaterial({
    vertexColors: true,
    map: finishMap,
    metalness: 0.42,
    roughness: 0.24,
    side: T.DoubleSide,
  });
export const satin = () =>
  new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.25,
    roughness: 0.62,
    side: T.DoubleSide,
  });
export const glow = () =>
  new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
export const pane = () =>
  new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.5,
    roughness: 0.08,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    side: T.DoubleSide,
  });

type Line = [number, number][];
// A smooth curve through points that never overshoots them.
export function flow(line: Line, x: number) {
  if (x <= line[0][0]) return line[0][1];
  const last = line.length - 1;
  if (x >= line[last][0]) return line[last][1];
  let i = 0;
  while (x > line[i + 1][0]) i++;
  const slope = (k: number) => {
    if (k < 0 || k >= last) return 0;
    return (line[k + 1][1] - line[k][1]) / (line[k + 1][0] - line[k][0]);
  };
  const tangent = (k: number) => {
    const a = slope(k - 1),
      b = slope(k);
    if (k === 0) return b;
    if (k === last) return a;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [x0, y0] = line[i],
    [x1, y1] = line[i + 1],
    h = x1 - x0,
    t = (x - x0) / h,
    a = tangent(i) * h,
    b = tangent(i + 1) * h;
  return (
    y0 +
    t * a +
    t * t * (3 * (y1 - y0) - 2 * a - b) +
    t * t * t * (2 * (y0 - y1) + a + b)
  );
}

// The lines of one car. Lengths in metres. Lists run from the nose (-1) to
// the tail (1).
export type Lines = {
  sill: number;
  // Height of the shoulder and of the middle of the bonnet and boot.
  belt: Line;
  deck: Line;
  // Share of the full width.
  plan: Line;
  // How far the corners are drawn back at the nose and tail.
  bow: [number, number];
  flare: number;
  // Windscreen base, front and back of the roof, and the rear window's base.
  cabin: [number, number, number, number];
  roof: number;
  // Half widths of the cabin at the belt and at the roof.
  wide: [number, number];
  // Share of the side that is glass, and where the pillar between doors is.
  glass: number;
  post: number;
  doors: number[];
};
const ring = [
  [0.93, 0],
  [0.975, 0.1],
  [0.995, 0.3],
  [1, 0.5],
  [0.995, 0.68],
  [0.97, 0.84],
  [0.945, 0.94],
  [0.89, 1],
] as const;
// Shares of the way from the shoulder to the middle.
const top = [0.3, 0.62, 1];

export function shell(
  lines: Lines,
  size: { w: number; d: number; base: number },
  wheel: number,
) {
  const { w, d, base } = size,
    arch = wheel + 0.055,
    axle = [-base / 2, base / 2],
    hub = wheel + 0.006;
  const at = (z: number) => (2 * z) / d;
  const near = (z: number) => Math.min(...axle.map((a) => Math.abs(z - a)));
  function sill(z: number) {
    const e = near(z);
    // The underside rises towards both ends.
    const rise = 0.11 * Math.max(0, Math.abs(at(z)) - 0.72) ** 1.2 * 3;
    return e < arch
      ? Math.max(lines.sill + rise, hub + Math.sqrt(arch * arch - e * e))
      : lines.sill + rise;
  }
  const half = (z: number) =>
    (w / 2) * flow(lines.plan, at(z)) * (1 - lines.flare) +
    (w / 2) *
      lines.flare *
      Math.max(0, 1 - Math.max(0, near(z) - arch * 0.7) / 0.34) ** 1.5 *
      flow(lines.plan, at(z));
  // The nose and tail are drawn back towards the corners.
  const bowed = (x: number, z: number) => {
    const t = at(z),
      side = Math.min(1, Math.abs(x) / (w / 2)) ** 2.4;
    return (
      z +
      side *
        (lines.bow[0] * Math.max(0, -t - 0.55) * 2.2 -
          lines.bow[1] * Math.max(0, t - 0.55) * 2.2)
    );
  };
  // A point on the outside: along the car and up its side, 0 to 1.
  function side(z: number, f: number, out = 0) {
    let k = 0;
    while (k + 2 < ring.length && f > ring[k + 1][1]) k++;
    const [a, b] = [ring[k], ring[k + 1]],
      s = (f - a[1]) / (b[1] - a[1]),
      low = sill(z),
      x = half(z) * (a[0] + (b[0] - a[0]) * s) + out;
    return new T.Vector3(
      x,
      low + (flow(lines.belt, at(z)) - low) * f,
      bowed(x, z),
    );
  }
  function over(z: number, u: number, up = 0) {
    const x = half(z) * ring[ring.length - 1][0] * (1 - u),
      a = flow(lines.belt, at(z)),
      b = flow(lines.deck, at(z));
    return new T.Vector3(
      x,
      a + (b - a) * Math.sin((u * Math.PI) / 2) + up,
      bowed(x, z),
    );
  }
  const stations: number[] = [];
  for (let i = 0; i <= 26; i++) stations.push(-d / 2 + (d * i) / 26);
  for (const a of axle) {
    for (let i = 0; i <= 14; i++)
      stations.push(a - arch * 0.9995 * Math.cos((i * Math.PI) / 14));
    stations.push(a - arch - 0.004, a + arch + 0.004);
  }
  for (const e of [0.012, 0.035, 0.08]) stations.push(-d / 2 + e, d / 2 - e);
  stations.push(lines.cabin[0], lines.cabin[3]);
  stations.sort((a, b) => a - b);
  // Round the edges of the nose and tail.
  const soft = (z: number) => {
    const e = Math.max(0, 1 - (d / 2 - Math.abs(z)) / 0.08);
    return 1 - 0.055 * e * e;
  };
  // Both halves in one sheet, from the left sill over the top to the right.
  const sheet = stations.map((z) => {
    const right = [
      ...ring.map(([, f]) => side(z, f)),
      ...top.map((u) => over(z, u)),
    ];
    const s = soft(z),
      mid = (sill(z) + flow(lines.belt, at(z))) / 2;
    for (const p of right) {
      p.x *= s;
      p.z = bowed(p.x, z);
      p.y = mid + (p.y - mid) * s;
    }
    const left = right.slice(0, -1).map((p) => new T.Vector3(-p.x, p.y, p.z));
    return [...left, ...right.reverse()];
  });
  return { stations, sheet, side, over, half, sill, bowed, arch, hub, axle };
}
