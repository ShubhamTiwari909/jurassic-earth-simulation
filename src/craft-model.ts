// Models of the planes, boats and the heavy helicopter. All point north. Their
// hulls are smooth skins through a row of cross-sections.
import * as T from "three";
import { patch, shell, type Machine } from "./army";
import { rider } from "./bikes";
import { mesher } from "./bodywork";
import type { Craft } from "./craft";

const { PI, sin, cos, sign, abs } = Math;
const dark = 0x181b1e,
  pane = 0x122733,
  steel = 0x9aa3a8;
type Mesher = ReturnType<typeof mesher>;
// One cross-section: place along the hull, half width, up, down, middle, and
// how boxy it is.
type Rib = [
  z: number,
  w: number,
  up: number,
  down: number,
  y: number,
  box?: number,
];
function hull(
  m: Mesher,
  ribs: Rib[],
  paint: number | ((i: number, j: number) => number),
  n = 20,
) {
  const grid = ribs.map(([z, w, up, down, y, box = 1]) =>
    Array.from({ length: n + 1 }, (_, j) => {
      const a = (j / n) * PI * 2,
        s = sin(a),
        c = cos(a),
        soft = (v: number) => sign(v) * abs(v) ** box;
      return new T.Vector3(soft(s) * w, y + soft(c) * (c > 0 ? up : down), z);
    }),
  );
  m.skin(grid, paint);
}
// A wing: a flat body between two chords, thick in front and thin behind.
function wing(
  m: Mesher,
  a: [x: number, y: number, z: number, chord: number, thick: number],
  b: [x: number, y: number, z: number, chord: number, thick: number],
  paint: number,
) {
  const side = ([x, y, z, chord, thick]: typeof a) =>
    [
      [0, 0],
      [0.12, 0.5],
      [0.4, 0.55],
      [1, 0.04],
      [1, -0.04],
      [0.4, -0.35],
      [0.12, -0.35],
      [0, 0],
    ].map(([u, v]) => new T.Vector3(x, y + v * thick, z + u * chord));
  const flip = b[0] < a[0];
  m.skin(flip ? [side(b), side(a)] : [side(a), side(b)], paint);
  // The tip.
  m.box(b[0], b[1], b[2] + b[3] / 2, 0.05, b[4] * 0.7, b[3], paint);
}
// An upright fin.
function fin(
  m: Mesher,
  x: number,
  low: [y: number, z: number, chord: number],
  high: [y: number, z: number, chord: number],
  thick: number,
  paint: number,
  lean = 0,
) {
  const row = ([y, z, c]: typeof low, dx: number) =>
    [
      [0, 0],
      [thick / 2, c * 0.3],
      [0, c],
      [-thick / 2, c * 0.3],
      [0, 0],
    ].map(([u, v]) => new T.Vector3(x + dx + u, y, z + v));
  m.skin([row(low, 0), row(high, lean)], paint);
  m.box(
    x + lean,
    high[0],
    high[1] + high[2] / 2,
    thick * 0.7,
    0.04,
    high[2],
    paint,
  );
}
const tyre = (
  m: Mesher,
  x: number,
  y: number,
  z: number,
  r: number,
  w = 0.16,
) => {
  m.add(new T.CylinderGeometry(r, r, w, 16), dark, [x, y, z], [0, 0, PI / 2]);
  m.add(
    new T.CylinderGeometry(r * 0.5, r * 0.5, w + 0.02, 10),
    steel,
    [x, y, z],
    [0, 0, PI / 2],
  );
};
function disc(r: number, upright: boolean) {
  const g = new T.CircleGeometry(r, 36),
    blur = new T.Mesh(
      upright ? g : g.rotateX(-PI / 2),
      new T.MeshBasicMaterial({
        color: 0x20262a,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
  blur.name = "blur";
  return blur;
}
const group = () => new T.Group();
function captain(body: T.Object3D, x: number, y: number, z: number) {
  const r = rider(true);
  r.position.set(x, y, z);
  r.visible = false;
  body.add(r);
  return r;
}
function lamp(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  color: number,
) {
  const l = new T.Mesh(
    new T.SphereGeometry(0.07, 8, 6),
    new T.MeshBasicMaterial({ color, toneMapped: false }),
  );
  l.position.set(x, y, z);
  parent.add(l);
}

// A small high-winged plane, red and cream.
function prop(): Machine {
  const root = group(),
    body = group(),
    top = group(),
    m = mesher(),
    cream = 0xf1e9d6,
    red = 0xb5322b;
  root.add(patch(2.4, 7), body);
  hull(
    m,
    [
      [-2.95, 0.14, 0.14, 0.14, 1.28],
      [-2.9, 0.42, 0.36, 0.4, 1.26, 0.8],
      [-2.2, 0.55, 0.4, 0.5, 1.28, 0.7],
      [-1.5, 0.6, 0.44, 0.56, 1.3, 0.66],
      [0.4, 0.58, 0.42, 0.54, 1.3, 0.66],
      [2.4, 0.3, 0.28, 0.28, 1.42, 0.8],
      [4.1, 0.09, 0.14, 0.12, 1.52],
      [4.2, 0.01, 0.02, 0.02, 1.52],
    ],
    (i, j) => (i < 1 ? steel : j > 5 && j < 15 ? red : cream),
  );
  // Cabin of glass under the wing.
  hull(
    m,
    [
      [-1.56, 0.42, 0.02, 0.1, 1.62, 0.6],
      [-0.95, 0.52, 0.58, 0.1, 1.62, 0.55],
      [0.5, 0.5, 0.56, 0.1, 1.62, 0.55],
      [1.5, 0.3, 0.02, 0.1, 1.6, 0.6],
    ],
    (i) => (i === 2 ? cream : pane),
  );
  for (const s of [-1, 1]) {
    m.box(s * 0.53, 1.92, -0.2, 0.03, 0.56, 0.07, cream);
    m.box(s * 0.5, 1.92, 0.52, 0.03, 0.56, 0.07, cream);
    wing(
      m,
      [s * 0.2, 2.26, -1.0, 1.5, 0.24],
      [s * 5.1, 2.42, -0.82, 1.12, 0.16],
      cream,
    );
    wing(
      m,
      [s * 4.4, 2.425, -0.86, 1.2, 0.2],
      [s * 5.12, 2.44, -0.84, 1.15, 0.17],
      red,
    );
    wing(
      m,
      [s * 0.05, 1.56, 3.3, 0.95, 0.1],
      [s * 1.7, 1.58, 3.5, 0.62, 0.07],
      cream,
    );
    m.rod([s * 0.55, 1.0, -0.6], [s * 2.6, 2.26, -0.5], 0.04, steel);
    // Fixed wheels in drops of metal.
    m.rod([s * 0.4, 0.92, -0.7], [s * 1.0, 0.36, -0.7], 0.05, cream);
    tyre(m, s * 1.02, 0.3, -0.7, 0.3, 0.17);
    m.add(
      new T.SphereGeometry(0.3, 12, 8),
      red,
      [s * 1.02, 0.46, -0.66],
      [0, 0, 0],
      [0.45, 0.6, 1.35],
    );
  }
  fin(m, 0, [1.55, 2.95, 1.25], [2.75, 3.6, 0.66], 0.1, red);
  m.rod([0, 1.0, -2.3], [0, 0.4, -2.35], 0.045, steel);
  tyre(m, 0, 0.24, -2.35, 0.24, 0.14);
  m.rod([0.3, 0.85, -2.5], [0.36, 0.72, -1.7], 0.05, dark);
  shell(body, m);
  lamp(body, -5.15, 2.44, -0.4, 0xff3b2f);
  lamp(body, 5.15, 2.44, -0.4, 0x3dff7a);
  const r = mesher();
  r.add(
    new T.ConeGeometry(0.17, 0.42, 14),
    red,
    [0, 0, -0.16],
    [-PI / 2, 0, 0],
  );
  for (const s of [-1, 1])
    r.box(0, s * 0.5, 0, 0.13, 1.0, 0.035, 0x2a2420, 0, 0, s * 0.35);
  shell(top, r);
  top.add(disc(1.02, true));
  top.position.set(0, 1.28, -2.98);
  body.add(top);
  return { root, body, top, wheels: [] };
}
// A swept fighter with two fins.
function jet(): Machine {
  const root = group(),
    body = group(),
    top = group(),
    m = mesher(),
    legs = mesher(),
    coat = 0x66717a,
    under = 0x8a959c,
    shade = 0x47515a;
  root.add(patch(4.5, 12.6), body);
  hull(
    m,
    [
      [-7.4, 0.01, 0.01, 0.01, 1.62],
      [-6.6, 0.16, 0.14, 0.14, 1.64],
      [-5.4, 0.38, 0.34, 0.3, 1.7],
      [-3.8, 0.58, 0.52, 0.46, 1.76, 0.9],
      [-2, 0.72, 0.6, 0.6, 1.76, 0.8],
      [0.5, 0.96, 0.56, 0.66, 1.72, 0.7],
      [3.2, 1.0, 0.46, 0.58, 1.72, 0.7],
      [5.2, 0.84, 0.36, 0.42, 1.74, 0.75],
      [5.9, 0.7, 0.3, 0.32, 1.74, 0.8],
    ],
    (_, j) => (j > 6 && j < 14 ? under : coat),
    24,
  );
  hull(
    m,
    [
      [-4.9, 0.06, 0.03, 0.05, 1.98],
      [-4.2, 0.32, 0.34, 0.1, 2.02],
      [-3.2, 0.42, 0.56, 0.1, 2.06],
      [-2.2, 0.4, 0.44, 0.1, 2.1],
      [-1, 0.24, 0.12, 0.1, 2.16],
    ],
    (i) => (i === 3 ? coat : pane),
    16,
  );
  for (const s of [-1, 1]) {
    // Intakes along the body.
    m.box(s * 0.98, 1.68, -1.05, 0.62, 0.86, 2.9, coat, 0, 0, s * 0.03);
    m.box(s * 1.0, 1.68, -2.52, 0.5, 0.72, 0.06, dark);
    wing(
      m,
      [s * 0.8, 1.72, -1.7, 5.2, 0.24],
      [s * 4.7, 1.64, 2.0, 1.3, 0.1],
      coat,
    );
    wing(
      m,
      [s * 0.7, 1.72, 4.1, 2, 0.14],
      [s * 2.6, 1.7, 5.3, 0.95, 0.07],
      shade,
    );
    fin(m, s * 0.95, [2.0, 3.0, 2.3], [3.9, 4.75, 0.9], 0.12, shade, s * 0.42);
    // Missiles on rails.
    for (const [x, z] of [
      [2.5, 0.2],
      [3.5, 1.2],
    ]) {
      m.box(s * x, 1.52, z + 0.9, 0.09, 0.16, 1.3, shade);
      m.rod([s * x, 1.36, z - 0.7], [s * x, 1.36, z + 1.9], 0.085, 0xe8ecee);
      m.add(
        new T.ConeGeometry(0.085, 0.3, 10),
        0xc8452f,
        [s * x, 1.36, z - 0.85],
        [-PI / 2, 0, 0],
      );
      m.box(s * x, 1.36, z + 1.75, 0.42, 0.03, 0.26, steel);
    }
    m.add(
      new T.CylinderGeometry(0.4, 0.34, 0.8, 18, 1, true),
      dark,
      [s * 0.42, 1.74, 6.15],
      [PI / 2, 0, 0],
    );
    legs.rod([s * 1.0, 1.4, 1.5], [s * 1.3, 0.45, 1.6], 0.07, steel);
    tyre(legs, s * 1.36, 0.36, 1.6, 0.36, 0.22);
  }
  legs.rod([0, 1.4, -4.1], [0, 0.4, -4.3], 0.06, steel);
  tyre(legs, 0, 0.28, -4.3, 0.28, 0.18);
  shell(body, m);
  // Pulled in once it flies.
  const gear = shell(body, legs);
  lamp(body, -4.72, 1.64, 2.6, 0xff3b2f);
  lamp(body, 4.72, 1.64, 2.6, 0x3dff7a);
  // Two flames, as long as the speed.
  for (const s of [-1, 1]) {
    const f = new T.Mesh(
      new T.ConeGeometry(0.3, 2.6, 14, 1, true)
        .rotateX(PI / 2)
        .translate(0, 0, 1.3),
      new T.MeshBasicMaterial({
        color: 0x7fb4ff,
        transparent: true,
        opacity: 0.65,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    f.position.set(s * 0.42, 0, 0);
    top.add(f);
  }
  top.position.set(0, 1.74, 6.4);
  body.add(top);
  return { root, body, top, wheels: [gear] };
}
// Two rotors, one behind the other, and a ramp.
function cargo(): Machine {
  const root = group(),
    body = group(),
    top = group(),
    tail = group(),
    m = mesher(),
    coat = 0x5b6146,
    trim = 0x3b402f;
  root.add(patch(4, 12), body);
  hull(
    m,
    [
      [-5.6, 0.2, 0.2, 0.2, 1.5],
      [-5.3, 0.85, 0.6, 0.6, 1.5, 0.8],
      [-4.5, 1.25, 1.1, 0.95, 1.6, 0.65],
      [-3.2, 1.38, 1.3, 1.1, 1.75, 0.55],
      [3.4, 1.38, 1.3, 1.1, 1.75, 0.55],
      [5, 1.2, 1.5, 0.5, 2.0, 0.55],
      [6.4, 0.7, 1.3, 0.2, 2.2, 0.6],
    ],
    (_, j) => (j > 8 && j < 16 ? trim : coat),
    24,
  );
  // Front window, towers for the rotors, tanks at the sides.
  hull(
    m,
    [
      [-5.4, 0.8, 0.45, 0.3, 1.75, 0.7],
      [-4.75, 1.22, 0.86, 0.3, 1.8, 0.6],
      [-4.2, 1.3, 0.92, 0.3, 1.8, 0.6],
    ],
    pane,
    20,
  );
  m.box(0, 3.3, -3.7, 0.95, 0.8, 1.9, coat, 0.12);
  m.box(0, 3.75, 4.9, 0.95, 2.1, 2.3, coat, -0.2);
  for (const s of [-1, 1]) {
    m.rod([s * 1.5, 1.05, -1.8], [s * 1.5, 1.05, 2.4], 0.42, coat, 14);
    m.rod([s * 0.72, 3.9, 4.4], [s * 0.72, 3.9, 6.1], 0.32, trim, 14);
    for (let i = 0; i < 4; i++)
      m.add(
        new T.CylinderGeometry(0.2, 0.2, 0.04, 16),
        pane,
        [s * 1.375, 2.1, -2.4 + i * 1.5],
        [0, 0, PI / 2],
      );
    for (const z of [-3.2, 3]) {
      m.rod([s * 1.1, 0.8, z], [s * 1.45, 0.4, z], 0.07, dark);
      tyre(m, s * 1.5, 0.38, z, 0.38, 0.24);
    }
  }
  m.box(0, 0.66, 0, 0.5, 0.14, 0.5, dark);
  shell(body, m);
  lamp(body, 0, 0.55, -3.6, 0x7dff9a);
  for (const [g, y, z, turn] of [
    [top, 3.86, -3.7, 0],
    [tail, 5.0, 5.2, PI / 3],
  ] as const) {
    const r = mesher();
    r.add(new T.CylinderGeometry(0.16, 0.2, 0.5, 10), dark, [0, 0, 0]);
    for (let i = 0; i < 3; i++)
      r.add(
        new T.BoxGeometry(5.1, 0.05, 0.42).translate(2.6, 0.2, 0),
        0x24282a,
        [0, 0, 0],
        [0, (i * PI * 2) / 3 + turn, 0],
      );
    shell(g, r);
    const blur = disc(5.1, false);
    blur.position.y = 0.22;
    g.add(blur);
    g.position.set(0, y, z);
    body.add(g);
  }
  return { root, body, top, tail, wheels: [] };
}
// The lower body of a boat, open to the deck.
function keel(
  m: Mesher,
  long: number,
  wide: number,
  high: number,
  paint: number,
  low: number,
) {
  const n = 10,
    rows = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n,
        z = -long / 2 + u * long,
        // Pointed in front, full from the middle on.
        w = (wide / 2) * Math.min(1, (u * 1.9) ** 0.55) || 0.01,
        rise = 0.42 * (1 - Math.min(1, u * 1.7)) ** 2,
        y = high + 0.24 * (1 - u) ** 2;
      return { z, w, y, bottom: -0.35 + rise * 1.7 };
    });
  m.skin(
    rows.map(({ z, w, y, bottom }) => [
      new T.Vector3(-w, y, z),
      new T.Vector3(-w * 0.94, y * 0.45, z),
      new T.Vector3(-w * 0.72, bottom + 0.2, z),
      new T.Vector3(0, bottom, z),
      new T.Vector3(w * 0.72, bottom + 0.2, z),
      new T.Vector3(w * 0.94, y * 0.45, z),
      new T.Vector3(w, y, z),
    ]),
    (_, j) => (j > 0 && j < 5 ? low : paint),
  );
  const { w, y } = rows[n];
  m.box(0, y / 2 - 0.1, long / 2, w * 1.9, y + 0.2, 0.05, paint);
  return rows;
}
function deck(
  m: Mesher,
  rows: ReturnType<typeof keel>,
  from: number,
  to: number,
  paint: number,
  drop = 0.02,
) {
  m.skin(
    rows
      .slice(from, to + 1)
      .map(({ z, w, y }) => [
        new T.Vector3(w * 0.99, y - drop, z),
        new T.Vector3(0, y + 0.07 - drop, z),
        new T.Vector3(-w * 0.99, y - drop, z),
      ]),
    paint,
  );
}
// Wood, chrome and a big engine.
function speeder(): Machine {
  const root = group(),
    body = group(),
    top = group(),
    m = mesher(),
    coat = 0xf4f1e8,
    wood = 0x8a4a24,
    seat = 0xe7d9bd;
  root.add(body);
  const rows = keel(m, 7, 2.3, 0.62, coat, 0x1d5c78);
  deck(m, rows, 0, 5, wood);
  deck(m, rows, 5, 9, 0x3a2a1e, 0.5);
  deck(m, rows, 9, 10, wood);
  for (let i = 1; i < 5; i++)
    m.box(0, 0.8 - i * 0.018, -3.3 + i * 0.6, 0.02, 0.02, 0.9, seat);
  for (const s of [-1, 1]) {
    m.box(s * 1.13, 0.64, 1.6, 0.07, 0.07, 3.8, wood);
    m.box(s * 0.5, 0.52, 1.0, 0.72, 0.26, 0.62, seat);
    m.box(s * 0.5, 0.86, 1.36, 0.72, 0.5, 0.14, seat, 0.18);
    m.box(s * 0.5, 1.02, -0.06, 0.96, 0.44, 0.03, 0x9fc4cf, -0.6, 0, -s * 0.22);
  }
  m.box(0, 0.52, 2.35, 1.9, 0.26, 0.6, seat);
  m.box(0, 0.86, 2.7, 1.9, 0.5, 0.14, seat, 0.18);
  m.add(
    new T.TorusGeometry(0.17, 0.02, 6, 18),
    dark,
    [-0.5, 0.86, 0.44],
    [-0.5, 0, 0],
  );
  m.box(0, 0.78, 0.2, 1.8, 0.16, 0.24, wood, 0.3);
  m.box(0, 0.75, 3.55, 0.5, 0.75, 0.5, dark);
  m.box(0, 1.16, 3.56, 0.54, 0.16, 0.6, coat);
  m.rod([0, 0.3, 3.65], [0, -0.55, 3.72], 0.08, dark);
  m.add(new T.SphereGeometry(0.07, 8, 6), steel, [0, 0.95, -3.2]);
  shell(body, m);
  body.add(top);
  return {
    root,
    body,
    top,
    wheels: [],
    rider: captain(body, -0.5, -0.28, 0.72),
  };
}
function ski(): Machine {
  const root = group(),
    body = group(),
    top = group(),
    m = mesher(),
    coat = 0xf0b51f;
  root.add(body);
  const rows = keel(m, 2.9, 1.1, 0.34, coat, 0x22262a);
  deck(m, rows, 0, 10, 0x22262a);
  hull(
    m,
    [
      [-1.2, 0.05, 0.03, 0.05, 0.5],
      [-0.7, 0.3, 0.22, 0.1, 0.48],
      [-0.25, 0.28, 0.42, 0.1, 0.48],
      [0.1, 0.2, 0.3, 0.1, 0.46],
      [1.15, 0.19, 0.3, 0.1, 0.46, 0.7],
      [1.25, 0.12, 0.1, 0.1, 0.46],
    ],
    (i) => (i < 3 ? coat : dark),
    14,
  );
  m.rod([0, 0.85, -0.3], [0, 1.04, -0.12], 0.04, dark);
  m.rod([-0.36, 1.05, -0.08], [0.36, 1.05, -0.08], 0.025, dark);
  for (const s of [-1, 1]) m.box(s * 0.44, 0.4, 0.3, 0.12, 0.05, 1.5, 0x3a4046);
  shell(body, m);
  body.add(top);
  return { root, body, top, wheels: [], rider: captain(body, 0, -0.14, 0.18) };
}
function patrol(): Machine {
  const root = group(),
    body = group(),
    top = group(),
    m = mesher(),
    white = 0xe9eef0,
    blue = 0x1c3f7a;
  root.add(body);
  const rows = keel(m, 8.4, 2.8, 0.85, white, blue);
  deck(m, rows, 0, 10, 0x8c979d, 0.08);
  m.box(0, 1.5, 0.4, 1.9, 1.3, 2.6, white);
  m.box(0, 1.78, -0.98, 1.74, 0.6, 0.08, pane, -0.25);
  m.box(0, 2.2, 0.4, 2.1, 0.09, 2.9, blue);
  m.rod([0, 2.2, 1.2], [0, 3.6, 1.35], 0.05, steel);
  m.rod([-0.5, 3.1, 1.3], [0.5, 3.1, 1.3], 0.03, steel);
  m.box(0, 1.2, 3.7, 1.2, 0.8, 0.7, dark);
  for (const s of [-1, 1]) {
    m.box(s * 0.96, 1.78, 0.35, 0.03, 0.56, 1.9, pane);
    for (let i = 0; i < 4; i++)
      m.rod(
        [s * (0.7 + i * 0.13), 0.95, -3 + i * 0.7],
        [s * (0.7 + i * 0.13), 1.5, -3 + i * 0.7],
        0.02,
        steel,
      );
    m.rod([s * 0.7, 1.5, -3], [s * 1.12, 1.5, -0.9], 0.022, steel);
  }
  shell(body, m);
  for (const [i, color] of [0x2f62ff, 0xff3324].entries()) {
    const l = new T.Mesh(
      new T.BoxGeometry(0.42, 0.13, 0.22),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
    );
    l.position.set(i ? 0.4 : -0.4, 2.32, -0.2);
    top.add(l);
  }
  body.add(top);
  return { root, body, top, wheels: [] };
}
export const craftModel = (craft: Craft): Machine =>
  ({ prop, jet, cargo, speeder, ski, patrol })[craft]();
