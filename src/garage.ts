import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { radial } from "./coachwork";
import {
  enamel,
  flow,
  glow,
  mesher,
  pane,
  satin,
  shell,
  type Lines,
} from "./bodywork";
import { models, wheelRadius } from "./driving";

const dark = 0x15181c,
  rubber = 0x1c1f23,
  chrome = 0xcfd8dc,
  tint = 0x18262f,
  white = 0xfaffff,
  red = 0xff2f24;
type Style = Lines & {
  rim: "turbine" | "five" | "steel" | "blade";
  metal: number;
};
// Every car is an original. Each borrows only the general manner of a well
// known kind: a rear-engined coupe, a boxy off-roader, a late sixties muscle
// car, an eighties wedge and a plain city sedan.
const coupe: Style = {
    sill: 0.2,
    belt: [
      [-1, 0.6],
      [-0.86, 0.74],
      [-0.58, 0.83],
      [-0.2, 0.86],
      [0.3, 0.89],
      [0.62, 0.93],
      [0.86, 0.86],
      [1, 0.7],
    ],
    deck: [
      [-1, 0.6],
      [-0.86, 0.72],
      [-0.5, 0.82],
      [-0.3, 0.92],
      [0.6, 1.0],
      [0.8, 0.94],
      [1, 0.76],
    ],
    plan: [
      [-1, 0.84],
      [-0.8, 0.95],
      [-0.5, 0.98],
      [0, 0.955],
      [0.55, 1],
      [0.85, 0.96],
      [1, 0.86],
    ],
    bow: [0.24, 0.2],
    flare: 0.05,
    cabin: [-0.72, -0.05, 0.72, 1.92],
    roof: 1.41,
    wide: [0.82, 0.55],
    glass: 0.8,
    post: 0.66,
    doors: [-0.62, 0.62],
    rim: "blade",
    metal: 0xb9c2c7,
  },
  boxy: Style = {
    sill: 0.36,
    belt: [
      [-1, 1.0],
      [-0.96, 1.08],
      [-0.4, 1.1],
      [1, 1.12],
    ],
    deck: [
      [-1, 1.02],
      [-0.95, 1.12],
      [-0.4, 1.15],
      [1, 1.14],
    ],
    plan: [
      [-1, 0.93],
      [-0.94, 0.955],
      [1, 0.955],
    ],
    bow: [0.05, 0.02],
    flare: 0.045,
    cabin: [-0.98, -0.72, 2.2, 2.3],
    roof: 1.8,
    wide: [0.88, 0.79],
    glass: 0.97,
    post: 0.42,
    doors: [-0.86, 0.38, 1.3],
    rim: "five",
    metal: 0x8f999e,
  },
  muscle: Style = {
    sill: 0.22,
    belt: [
      [-1, 0.74],
      [-0.94, 0.84],
      [-0.4, 0.87],
      [0.05, 0.84],
      [0.48, 0.95],
      [0.86, 0.94],
      [1, 0.86],
    ],
    deck: [
      [-1, 0.76],
      [-0.93, 0.88],
      [-0.3, 0.93],
      [0.5, 0.97],
      [0.88, 0.97],
      [1, 0.88],
    ],
    plan: [
      [-1, 0.93],
      [-0.85, 0.97],
      [-0.4, 0.975],
      [0.05, 0.94],
      [0.5, 1],
      [0.9, 0.96],
      [1, 0.92],
    ],
    bow: [0.07, 0.05],
    flare: 0.035,
    cabin: [-0.42, 0.24, 0.98, 1.72],
    roof: 1.38,
    wide: [0.84, 0.6],
    glass: 0.72,
    post: 0.62,
    doors: [-0.38, 0.86],
    rim: "five",
    metal: 0xc6ced2,
  },
  wedge: Style = {
    sill: 0.16,
    belt: [
      [-1, 0.46],
      [-0.86, 0.68],
      [-0.58, 0.82],
      [-0.3, 0.75],
      [0.05, 0.77],
      [0.4, 0.9],
      [0.8, 0.92],
      [1, 0.86],
    ],
    deck: [
      [-1, 0.46],
      [-0.86, 0.62],
      [-0.55, 0.72],
      [-0.3, 0.8],
      [0.4, 0.98],
      [0.8, 0.95],
      [1, 0.88],
    ],
    plan: [
      [-1, 0.8],
      [-0.75, 0.95],
      [-0.4, 0.98],
      [0, 0.93],
      [0.5, 1],
      [0.88, 1],
      [1, 0.95],
    ],
    bow: [0.42, 0.06],
    flare: 0.05,
    cabin: [-1.12, -0.12, 0.5, 1.5],
    roof: 1.17,
    wide: [0.8, 0.52],
    glass: 0.74,
    post: 0.9,
    doors: [-0.72, 0.52],
    rim: "turbine",
    metal: 0xd0b26a,
  },
  sedan: Style = {
    sill: 0.24,
    belt: [
      [-1, 0.68],
      [-0.9, 0.82],
      [-0.4, 0.92],
      [0.6, 0.97],
      [0.92, 0.95],
      [1, 0.84],
    ],
    deck: [
      [-1, 0.7],
      [-0.9, 0.86],
      [-0.4, 0.98],
      [0.6, 1.04],
      [0.92, 1.02],
      [1, 0.88],
    ],
    plan: [
      [-1, 0.86],
      [-0.82, 0.95],
      [-0.3, 0.97],
      [0.4, 0.97],
      [0.85, 0.95],
      [1, 0.88],
    ],
    bow: [0.15, 0.12],
    flare: 0.03,
    cabin: [-0.92, -0.22, 1.02, 1.66],
    roof: 1.47,
    wide: [0.83, 0.62],
    glass: 0.86,
    post: 0.46,
    doors: [-0.78, 0.3, 1.22],
    rim: "steel",
    metal: 0x9aa4a9,
  };
// Drivers sit further back where the windscreen starts further back.
export const sit = (index: number) =>
  Math.max(0, (styles[index]?.cabin[0] ?? -1) + 0.95);
export const styles: Record<number, Style> = {
  0: coupe,
  1: boxy,
  5: muscle,
  6: wedge,
  7: sedan,
  8: sedan,
};

// A tyre with a rim, spokes, brake disc and caliper.
export function wheel(index: number, rim: Style["rim"], metal: number) {
  const bus = index === 4,
    bike = index === 2 || index === 3,
    r = wheelRadius(index),
    wide = bus ? 0.36 : bike ? 0.17 : 0.25,
    group = new T.Group(),
    tire = radial(r, wide, bike);
  tire.rotation.z = Math.PI / 2;
  group.add(tire);
  const m = mesher(),
    inner = r * 0.72,
    across: [number, number, number] = [0, 0, Math.PI / 2];
  const faces = bike || bus ? [-1, 1] : [-1, 1];
  m.add(
    new T.CylinderGeometry(inner * 0.98, inner * 0.98, wide * 0.5, 24, 1, true),
    dark,
    [0, 0, 0],
    across,
  );
  m.add(
    new T.CylinderGeometry(inner * 0.72, inner * 0.72, 0.03, 20),
    0x767d82,
    [0, 0, 0],
    across,
  );
  for (const s of faces) {
    const x = s * wide * 0.5;
    m.add(
      new T.TorusGeometry(inner * 0.97, r * 0.035, 6, 28),
      metal,
      [x * 0.98, 0, 0],
      [0, Math.PI / 2, 0],
    );
    m.add(
      new T.CylinderGeometry(r * 0.15, r * 0.17, 0.05, 12),
      metal,
      [x * 0.82, 0, 0],
      across,
    );
    if (rim === "steel") {
      m.add(
        new T.CylinderGeometry(inner * 0.94, inner * 0.94, 0.02, 24),
        metal,
        [x * 0.72, 0, 0],
        across,
      );
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        m.add(
          new T.CylinderGeometry(r * 0.055, r * 0.055, 0.03, 8),
          dark,
          [x * 0.76, Math.cos(a) * inner * 0.7, Math.sin(a) * inner * 0.7],
          across,
        );
      }
      continue;
    }
    const count = rim === "turbine" ? 5 : rim === "blade" ? 10 : 5;
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count;
      if (rim === "turbine") {
        // Large round openings between a solid star.
        m.box(
          x * 0.76,
          Math.cos(a) * inner * 0.52,
          Math.sin(a) * inner * 0.52,
          0.035,
          inner * 0.92,
          r * 0.27,
          metal,
          a,
        );
        continue;
      }
      const thin = rim === "blade" ? 0.075 : 0.2;
      m.box(
        x * 0.8,
        Math.cos(a) * inner * 0.54,
        Math.sin(a) * inner * 0.54,
        0.036,
        inner * 0.9,
        r * thin,
        metal,
        a,
      );
    }
  }
  const mesh = m.finish(satin());
  mesh.name = "Rim";
  group.add(mesh);
  return group;
}

export function car(index: number, coat?: number) {
  const size = models[index],
    { w, d } = size,
    style = styles[index],
    paint = coat ?? size.paint,
    suv = index === 1,
    fast = index === 6,
    old = index === 5,
    police = index === 8,
    cab = index === 7;
  const s = shell(style, size, wheelRadius(index)),
    skin = mesher(),
    matt = mesher(),
    glass = mesher(),
    lamps = mesher(),
    fine = mesher(),
    chain = s.sheet[0].length,
    [c0, h0, h1, c1] = style.cabin,
    mid = (chain - 1) / 2;
  const tone = (z: number, side: boolean) =>
    police && !(side && z > style.doors[0] && z < style.doors[2])
      ? 0x14171b
      : paint;
  skin.skin(
    s.sheet,
    (i, j) =>
      tone(
        (s.stations[i] + s.stations[i + 1]) / 2,
        Math.abs(j + 0.5 - mid) > 3.2,
      ),
    // The cabin is open under its glass.
    (i, j) =>
      s.stations[i] > c0 + 0.1 &&
      s.stations[i + 1] < c1 - (suv ? 0 : 0.1) &&
      Math.abs(j + 0.5 - mid) < 2.2,
  );
  // Close the nose and the tail.
  for (const end of [0, s.sheet.length - 1]) {
    const row = s.sheet[end],
      low = row.slice(0, mid + 1),
      high = row.slice(mid).reverse();
    const strip = low.map((p, i) => {
      const q = high[i],
        out: T.Vector3[] = [];
      for (let k = 0; k <= 8; k++) {
        const v = p.clone().lerp(q, k / 8);
        v.z = s.bowed(v.x, s.stations[end]);
        out.push(v);
      }
      return out;
    });
    skin.skin(strip, tone(s.stations[end], false));
  }
  // Dark wheel houses, and the floor between them.
  for (const a of s.axle)
    for (const side of [-1, 1]) {
      const grid = Array.from({ length: 13 }, (_, i) => {
        const t = (i * Math.PI) / 12,
          z = a - Math.cos(t) * s.arch,
          y = Math.max(style.sill, s.hub + Math.sin(t) * s.arch);
        return [0.99, 0.6].map(
          (k) => new T.Vector3(side * s.half(z) * k, y, z),
        );
      });
      const wall = new T.CircleGeometry(s.arch, 18, 0, Math.PI);
      matt.skin(side > 0 ? grid : grid.map((q) => q.reverse()), 0x0b0d0f);
      matt.add(
        wall,
        0x0b0d0f,
        [side * (w / 2) * 0.58, s.hub, a],
        [0, (side * Math.PI) / 2, 0],
      );
    }
  matt.box(0, style.sill + 0.05, 0, w * 0.56, 0.1, d * 0.9, dark);
  for (const z of s.axle)
    matt.box(
      0,
      (style.sill + s.hub) / 2,
      z,
      w * 0.58,
      s.hub - style.sill + 0.1,
      2 * s.arch,
      dark,
    );
  matt.box(
    0,
    style.sill + 0.05,
    0,
    w * 0.9,
    0.1,
    size.base - 2 * s.arch - 0.04,
    dark,
  );
  // --- Cabin ---
  const [bw, rw] = style.wide,
    top = style.roof;
  const belt = (z: number) => flow(style.belt, (2 * z) / d) - 0.012,
    deck = (z: number) => flow(style.deck, (2 * z) / d) - 0.012;
  const crown = suv ? 0.035 : 0.05;
  // Width and height along the upright of the cabin.
  const upright = (v: number) =>
    bw + (rw - bw) * (suv ? v : v * 0.86 + 0.14 * v * v);
  const roofline = (z: number) => {
    const t = (z - h0) / (h1 - h0);
    return top - (suv ? 0.015 : 0.05) * t * t - 0.012 * (1 - t) ** 2;
  };
  function screen(back: boolean) {
    const foot = back ? c1 : c0,
      head = back ? h1 : h0,
      sign = back ? 1 : -1,
      n = 9;
    return Array.from({ length: 7 }, (_, i) => {
      const v = i / 6;
      return Array.from({ length: n }, (_, j) => {
        const u = (j / (n - 1)) * 2 - 1,
          y0 = deck(foot) + (belt(foot) - deck(foot)) * u * u,
          y1 = roofline(head) + crown * (1 - u * u);
        return new T.Vector3(
          u * upright(v),
          y0 + (y1 - y0) * v + (suv ? 0 : 0.045 * Math.sin(v * Math.PI)),
          foot +
            (head - foot) * v +
            sign * (suv ? 0.03 : 0.13) * (1 - u * u) * (1 - v * 0.75),
        );
      });
    });
  }
  const front = screen(false),
    rear = screen(true);
  glass.skin(front, tint);
  if (fast) {
    // Louvres over the engine.
    skin.skin(rear, tone(1, false));
    for (let i = 0; i < 6; i++) {
      const v = (i + 0.7) / 7;
      matt.box(
        0,
        belt(c1) + (top - belt(c1)) * v + 0.055,
        c1 + (h1 - c1) * v + 0.09,
        upright(v) * 1.35,
        0.03,
        0.12,
        dark,
        0.16,
      );
    }
  } else glass.skin(rear, tint);
  const cap = Array.from({ length: 9 }, (_, i) => {
    const z = h0 + ((h1 - h0) * i) / 8;
    return Array.from({ length: 11 }, (_, j) => {
      const u = (j / 10) * 2 - 1;
      return new T.Vector3(
        u * rw,
        roofline(z) + crown * (1 - u * u) - 0.02 * Math.abs(u) ** 6,
        z + (i === 0 ? -1 : i === 8 ? 1 : 0) * 0.0325 * (1 - u * u),
      );
    });
  });
  skin.skin(cap, police ? paint : tone(0, false));
  for (const side of [-1, 1]) {
    // One pane from the windscreen pillar to the tail pillar.
    const wall = (f: number, v: number, out = 0) => {
      const a = c0 + (h0 - c0) * v,
        b = c1 + (h1 - c1) * v,
        z = a + (b - a) * f,
        foot = belt(z);
      return new T.Vector3(
        side * (upright(v) + out + (suv ? 0 : 0.018 * Math.sin(v * Math.PI))),
        foot + (roofline(Math.min(h1, Math.max(h0, z))) - foot) * v,
        z,
      );
    };
    const sheet = (from: number, to: number, a: number, b: number, out = 0) =>
      Array.from({ length: 7 }, (_, i) =>
        Array.from({ length: 5 }, (_, j) =>
          wall(from + ((to - from) * i) / 6, a + ((b - a) * j) / 4, out),
        ),
      );
    const facing = (g: T.Vector3[][]) =>
      side > 0 ? g.map((r) => r.slice().reverse()) : g;
    glass.skin(facing(sheet(0.02, style.glass, 0.02, 0.95)), tint);
    const body = tone(style.doors[0] + 0.2, !police);
    skin.skin(
      facing(sheet(style.glass, 1, 0, 1, 0.004)),
      police ? 0x14171b : body,
    );
    // Frame above the glass, pillars and a seal along the bottom.
    skin.skin(facing(sheet(0, 1, 0.94, 1, 0.006)), police ? 0x14171b : body);
    fine.skin(facing(sheet(0, 1, -0.02, 0.035, 0.008)), old ? chrome : dark);
    const post = style.post * style.glass;
    matt.skin(facing(sheet(post - 0.022, post + 0.022, 0, 0.97, 0.007)), dark);
    if (suv) matt.skin(facing(sheet(0.74, 0.775, 0, 0.97, 0.007)), dark);
    const bar = (f: number, r: number) => {
      for (let i = 0; i < 4; i++) {
        const a = wall(f, (i / 4) * 0.96),
          b = wall(f, ((i + 1) / 4) * 0.96);
        skin.rod(
          [a.x, a.y, a.z],
          [b.x, b.y, b.z],
          r,
          police ? 0x14171b : body,
          6,
        );
      }
    };
    bar(0.002, 0.026);
    bar(0.998, 0.022);
    // Shut lines follow the skin of the doors.
    const gap = (z: number, a = 0.06, b = 1) => {
      const grid = [-0.005, 0.005].map((e) =>
        Array.from({ length: 9 }, (_, i) => {
          const p = s.side(z + e, a + ((b - a) * i) / 8, 0.003);
          p.x *= side;
          return p;
        }),
      );
      fine.skin(side > 0 ? grid.reverse() : grid, 0x090b0d);
    };
    for (const z of style.doors) gap(z);
    const sill = [0.06, 0.075].map((f) =>
      Array.from({ length: 12 }, (_, i) => {
        const z =
          style.doors[0] + ((style.doors.at(-1)! - style.doors[0]) * i) / 11;
        const p = s.side(z, f, 0.003);
        p.x *= side;
        return p;
      }),
    );
    fine.skin(sill, 0x090b0d);
    // Handles, mirrors, and the dark sill below the doors.
    style.doors.slice(1).forEach((z) => {
      const p = s.side(z - 0.17, 0.8, 0.012);
      fine.box(
        side * p.x,
        p.y,
        p.z,
        0.026,
        0.028,
        0.17,
        old || suv ? chrome : body,
      );
    });
    const m = wall(0.09, 0.1);
    skin.add(
      new T.SphereGeometry(1, 10, 8),
      police ? 0x14171b : body,
      [m.x + side * 0.15, m.y + 0.05, m.z + 0.06],
      [0, 0, 0],
      [0.105, suv ? 0.1 : 0.07, 0.075],
    );
    matt.rod(
      [m.x, m.y, m.z + 0.05],
      [m.x + side * 0.1, m.y + 0.035, m.z + 0.06],
      0.018,
      dark,
    );
    fine.box(
      m.x + side * 0.15,
      m.y + 0.05,
      m.z + 0.132,
      0.16,
      0.095,
      0.012,
      0x9fb6c4,
    );
    const skirt = [0.02, 0.06, 0.1].map((_, k) =>
      Array.from({ length: 10 }, (_, i) => {
        const z =
          -size.base / 2 +
          s.arch +
          0.02 +
          ((size.base - 2 * s.arch - 0.04) * i) / 9;
        const p = s.side(z, k * 0.075, 0.008);
        p.x *= side;
        return p;
      }),
    );
    matt.skin(skirt, suv || fast ? dark : 0x22272b);
  }
  // --- Inside ---
  const eye = suv ? 1.52 : fast ? 1.02 : 1.255,
    seat = style.sill + 0.14,
    leather = suv ? 0x5d4736 : old ? 0x6d1d1a : fast ? 0xb59a72 : 0x2d3036,
    from = c0 + 0.08,
    to = c1 - (suv ? 0.03 : 0.12);
  // Door cards, floor, and the shelf behind the seats.
  for (const side of [-1, 1])
    matt.skin(
      Array.from({ length: 12 }, (_, i) =>
        [0.12, 0.6, 0.985].map((f) => {
          const p = s.side(from + ((to - from) * i) / 11, f, -0.045);
          p.x *= side;
          return p;
        }),
      ),
      0x24272c,
    );
  matt.box(
    0,
    style.sill + 0.11,
    (from + to) / 2,
    w * 0.88,
    0.03,
    to - from,
    0x1b1d21,
  );
  const seats =
      suv || cab || police
        ? [0.42 + sit(index), 1.22 + sit(index)]
        : [0.42 + sit(index)],
    shelf = seats.at(-1)! + 0.2;
  if (to > shelf)
    matt.box(
      0,
      deck(shelf) - 0.075,
      (shelf + to) / 2,
      bw * 1.86,
      0.05,
      to - shelf,
      0x1f2226,
      0.02,
    );
  const soft = (
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    tilt = 0,
  ) =>
    matt.add(
      new RoundedBoxGeometry(a, b, c, 2, Math.min(a, b, c) * 0.42),
      leather,
      [x, y, z],
      [tilt, 0, 0],
    );
  matt.add(new RoundedBoxGeometry(bw * 1.84, 0.24, 0.38, 2, 0.05), 0x24272c, [
    0,
    eye - 0.38,
    c0 + (suv ? 0.2 : 0.23),
  ]);
  matt.box(
    0,
    eye - 0.256,
    c0 + (suv ? 0.2 : 0.23),
    bw * 1.78,
    0.012,
    0.36,
    dark,
  );
  fine.box(
    0,
    eye - 0.35,
    c0 + (suv ? 0.395 : 0.425),
    0.36,
    0.13,
    0.02,
    0x17333f,
  );
  matt.box(0, seat + 0.03, 0.1, 0.2, 0.22, 1.2, 0x22262b);
  for (const z of seats)
    for (const side of [-1, 1]) {
      const x = side * (z !== seats[0] ? 0.36 : 0.4),
        h = eye - 0.1 - seat;
      soft(x, seat + 0.07, z - 0.22, 0.5, 0.15, 0.52, 0.06);
      soft(x, seat + 0.05 + h / 2, z + 0.06, 0.48, h, 0.13, -0.16);
      for (const e of [-1, 1])
        soft(
          x + e * 0.21,
          seat + 0.05 + h / 2,
          z + 0.02,
          0.09,
          h * 0.85,
          0.14,
          -0.16,
        );
      soft(x, eye + 0.02, z + 0.12, 0.27, 0.16, 0.1, -0.1);
    }
  // The headlining ends before the pillars.
  matt.box(
    0,
    top - 0.035,
    (h0 + h1) / 2,
    rw * 1.6,
    0.015,
    (h1 - h0) * 0.78,
    0x33363b,
  );
  fine.box(0, top - 0.12, h0 + 0.05, 0.25, 0.06, 0.02, 0x9fb6c4);
  // --- Face and tail ---
  const stops = mesher(),
    turns = [mesher(), mesher()];
  // A shape that follows the curve of the nose (-1) or the tail (1).
  function panel(
    m: ReturnType<typeof mesher>,
    end: number,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    out: number,
    color: number,
    // How far the top edge leans back and rises towards the outside.
    lean = 0,
    rise = 0,
  ) {
    const n = Math.max(2, Math.ceil(Math.abs(x1 - x0) / 0.1)),
      line = (y: number, o: number, back: number) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const x = x0 + ((x1 - x0) * i) / n;
          return new T.Vector3(
            x,
            y + rise * Math.abs((x - x0) / (x1 - x0)),
            s.bowed(x, (end * d) / 2) + end * (o - back),
          );
        });
    const low = line(y0, out, 0),
      high = line(y1, out, lean),
      lowIn = line(y0, -0.04, 0),
      highIn = line(y1, -0.04, lean);
    m.skin([low, high], color);
    m.skin([lowIn, low], color);
    m.skin([high, highIn], color);
    for (const k of [0, n])
      m.skin(
        [
          [lowIn[k], highIn[k]],
          [low[k], high[k]],
        ],
        color,
      );
  }
  const pair = (
    m: ReturnType<typeof mesher>,
    end: number,
    a: number,
    b: number,
    ...rest: [number, number, number, number, number?, number?]
  ) => {
    for (const side of [-1, 1]) panel(m, end, side * a, side * b, ...rest);
  };
  const flat: [number, number, number] = [Math.PI / 2, 0, 0];
  // A round lamp with a bright ring, a bowl and a lens.
  function lamp(
    x: number,
    y: number,
    z: number,
    r: number,
    tilt = 0,
    ring = chrome,
  ) {
    const at = (o: number): [number, number, number] => [
      x,
      y + Math.sin(-tilt) * -o,
      z - o,
    ];
    fine.add(new T.TorusGeometry(r, r * 0.14, 8, 24), ring, at(0.012), [
      tilt,
      0,
      0,
    ]);
    fine.add(new T.CylinderGeometry(r, r, 0.05, 20), 0x39444b, at(-0.02), [
      Math.PI / 2 + tilt,
      0,
      0,
    ]);
    lamps.add(new T.CircleGeometry(r * 0.88, 20), 0x93a4ac, at(0.01), [
      Math.PI + tilt,
      0,
      0,
    ]);
    lamps.add(new T.CircleGeometry(r * 0.46, 16), white, at(0.016), [
      Math.PI + tilt,
      0,
      0,
    ]);
  }
  const amber = 0xffa21c,
    bright = 0xff6a52,
    plate = (end: number, y: number, out = 0.02) =>
      panel(fine, end, -0.26, 0.26, y - 0.06, y + 0.06, out, 0xe8ecea);
  const turn = (
    end: number,
    a: number,
    b: number,
    y0: number,
    y1: number,
    out: number,
  ) => {
    for (const i of [0, 1]) {
      const side = i ? 1 : -1;
      panel(turns[i], end, side * a, side * b, y0, y1, out, 0xffb01f);
    }
  };
  if (index === 0) {
    for (const side of [-1, 1]) {
      const x = side * 0.665,
        z = -d / 2 + 0.3;
      skin.add(
        new T.SphereGeometry(1, 18, 12),
        paint,
        [x, 0.705, z + 0.2],
        [-0.12, 0, 0],
        [0.165, 0.155, 0.36],
      );
      lamp(x, 0.735, z - 0.155, 0.118, 0.42, paint);
    }
    panel(skin, -1, -0.76, 0.76, 0.27, 0.5, 0.03, paint, 0.012);
    panel(matt, -1, -0.34, 0.34, 0.31, 0.4, 0.042, dark);
    pair(matt, -1, 0.42, 0.7, 0.3, 0.42, 0.042, dark);
    pair(lamps, -1, 0.44, 0.7, 0.45, 0.47, 0.044, white);
    turn(-1, 0.44, 0.7, 0.43, 0.48, 0.05);
    panel(lamps, 1, -0.74, 0.74, 0.66, 0.685, 0.016, red);
    pair(lamps, 1, 0.42, 0.75, 0.635, 0.7, 0.014, red);
    pair(stops, 1, 0.42, 0.75, 0.63, 0.705, 0.02, bright);
    turn(1, 0.6, 0.75, 0.6, 0.63, 0.018);
    panel(skin, 1, -0.76, 0.76, 0.28, 0.56, 0.035, paint, 0.02);
    panel(matt, 1, -0.62, 0.62, 0.24, 0.34, 0.045, dark);
    plate(1, 0.47, 0.044);
    for (let i = 0; i < 8; i++)
      matt.box(
        0,
        deck(1.96 + i * 0.03) + 0.018,
        1.95 + i * 0.034,
        0.78,
        0.01,
        0.014,
        dark,
      );
  } else if (suv) {
    for (const side of [-1, 1]) {
      lamp(side * 0.7, 0.86, -d / 2 - 0.02, 0.115);
      matt.box(side * 0.72, 1.075, -d / 2 + 0.26, 0.13, 0.05, 0.13, dark);
      lamps.box(side * 0.72, 1.078, -d / 2 + 0.192, 0.1, 0.032, 0.01, amber);
    }
    turn(-1, 0.6, 0.8, 0.66, 0.71, 0.02);
    panel(matt, -1, -0.55, 0.55, 0.73, 0.99, 0.012, dark);
    for (let i = 0; i < 3; i++)
      panel(
        fine,
        -1,
        -0.53,
        0.53,
        0.765 + i * 0.075,
        0.795 + i * 0.075,
        0.028,
        0x5b6368,
      );
    panel(matt, -1, -0.92, 0.92, 0.46, 0.63, 0.13, 0x22262a);
    panel(matt, 1, -0.92, 0.92, 0.46, 0.63, 0.1, 0x22262a);
    panel(fine, -1, -0.45, 0.45, 0.36, 0.46, 0.08, 0x9aa1a4, -0.1);
    pair(lamps, 1, 0.74, 0.86, 0.72, 0.98, 0.022, red);
    pair(stops, 1, 0.74, 0.86, 0.72, 0.9, 0.03, bright);
    turn(1, 0.74, 0.86, 0.9, 0.98, 0.032);
    const spare = wheel(1, "five", 0x8f999e);
    spare.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const g = o.geometry.clone();
      g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(o.rotation));
      matt.add(
        g,
        o.name === "Rim" ? 0x8f999e : rubber,
        [0.12, 1.02, d / 2 + 0.17],
        [0, Math.PI / 2, 0],
        [0.94, 0.94, 0.94],
      );
      o.geometry.dispose();
      o.material.dispose();
    });
    for (const side of [-1, 1]) {
      const x = side * 0.7,
        y = top + 0.075;
      matt.rod([x, y, h0 + 0.2], [x, y, h1 - 0.1], 0.02, dark);
      for (const z of [h0 + 0.3, 0.75, h1 - 0.25])
        matt.rod([x, top - 0.01, z], [x, y, z], 0.015, dark);
      matt.box(side * (w / 2 - 0.05), 0.36, 0.02, 0.19, 0.04, 1.9, dark);
    }
    for (let i = 0; i < 6; i++) {
      const z = h0 + 0.3 + i * 0.47;
      matt.rod([-0.7, top + 0.075, z], [0.7, top + 0.075, z], 0.012, dark);
    }
    panel(fine, 1, -0.78, -0.4, 0.7, 0.81, 0.02, 0xe8ecea);
    // A breather for deep water.
    matt.rod(
      [0.9, 1.05, c0 - 0.12],
      [0.82, top + 0.05, h0 - 0.05],
      0.035,
      dark,
    );
    matt.box(0.82, top + 0.09, h0 - 0.06, 0.09, 0.11, 0.1, dark);
  } else if (old) {
    panel(matt, -1, -0.84, 0.84, 0.57, 0.78, 0.006, dark);
    panel(fine, -1, -0.86, 0.86, 0.775, 0.795, 0.02, chrome);
    for (let i = 0; i < 6; i++)
      panel(
        fine,
        -1,
        -0.43,
        0.43,
        0.592 + i * 0.03,
        0.6 + i * 0.03,
        0.014,
        0x8f989c,
      );
    for (const side of [-1, 1])
      for (const x of [0.54, 0.74])
        lamp(side * x, 0.675, s.bowed(x, -d / 2) - 0.004, 0.078);
    for (const [end, y] of [
      [-1, 0.49],
      [1, 0.5],
    ]) {
      panel(fine, end, -0.87, 0.87, y - 0.05, y + 0.045, 0.075, chrome, 0.012);
      panel(matt, end, -0.8, 0.8, y - 0.17, y - 0.05, 0.02, dark);
    }
    turn(-1, 0.6, 0.8, 0.39, 0.43, 0.03);
    panel(matt, 1, -0.84, 0.84, 0.6, 0.79, 0.008, dark);
    panel(fine, 1, -0.86, 0.86, 0.785, 0.8, 0.018, chrome);
    for (const x of [0.34, 0.5, 0.66]) {
      pair(lamps, 1, x, x + 0.13, 0.63, 0.76, 0.018, red);
      pair(stops, 1, x, x + 0.13, 0.63, 0.76, 0.026, bright);
    }
    turn(1, 0.66, 0.79, 0.63, 0.76, 0.03);
    plate(1, 0.69, 0.024);
    const lid = (z: number, x: number) =>
      s.over(z, 1 - Math.abs(x) / (s.half(z) * 0.89), 0.005).y;
    const stripes = (
      a: number,
      b: number,
      y: (z: number, x: number) => number,
    ) => {
      for (const x of [-0.19, 0.19])
        fine.skin(
          Array.from({ length: 19 }, (_, i) => {
            const z = a + ((b - a) * i) / 18;
            return [-0.095, 0, 0.095].map(
              (e) => new T.Vector3(x + e, y(z, x + e), z),
            );
          }),
          0x101316,
        );
    };
    stripes(-d / 2 + 0.09, c0 - 0.16, lid);
    stripes(c1 + 0.14, d / 2 - 0.09, lid);
    stripes(
      h0,
      h1,
      (z, x) => roofline(z) + crown * (1 - (x / rw) ** 2) + 0.005,
    );
    // Bonnet scoop, and a lip on the boot.
    skin.add(
      new RoundedBoxGeometry(0.62, 0.16, 0.8, 3, 0.07),
      paint,
      [0, 0.915, -1.12],
      [0.05, 0, 0],
    );
    matt.box(0, 0.955, -1.52, 0.48, 0.05, 0.02, dark);
    skin.add(
      new RoundedBoxGeometry(w * 0.84, 0.05, 0.22, 2, 0.02),
      paint,
      [0, 0.965, d / 2 - 0.15],
      [-0.2, 0, 0],
    );
  } else if (fast) {
    panel(matt, -1, -0.6, 0.6, 0.23, 0.31, 0.03, dark);
    panel(skin, -1, -0.74, 0.74, 0.19, 0.23, 0.07, paint);
    turn(-1, 0.55, 0.74, 0.34, 0.38, 0.012);
    for (const side of [-1, 1]) {
      const top = (z: number, x: number) => {
        const p = s.over(z, 1 - Math.abs(x) / (s.half(z) * 0.89), 0.006);
        p.x *= Math.sign(x);
        return p;
      };
      // Wide lamps under glass, set back from the nose.
      const strip = (
        a: number,
        b: number,
        z0: number,
        z1: number,
        up: number,
      ) =>
        [0, 1].map((k) =>
          Array.from({ length: 6 }, (_, i) => {
            const x = a + ((b - a) * i) / 5,
              v = top(z0 + (z1 - z0) * k + (x - a) * 0.5, side * x);
            v.y += up;
            return v;
          }),
        );
      fine.skin(strip(0.3, 0.68, -1.98, -1.84, 0), 0x20282d);
      lamps.skin(strip(0.33, 0.66, -1.95, -1.92, 0.003), white);
      lamps.skin(strip(0.33, 0.45, -1.9, -1.86, 0.003), white);
      // Air for the engine behind the doors.
      const p = s.side(0.74, 0.74);
      matt.add(
        new RoundedBoxGeometry(0.16, 0.24, 0.42, 2, 0.05),
        dark,
        [side * (p.x - 0.045), p.y, 0.78],
        [0.35, side * 0.1, 0],
      );
      matt.add(
        new RoundedBoxGeometry(0.03, 0.2, 0.24, 1, 0.01),
        dark,
        [side * 0.55, 1.03, d / 2 - 0.36],
        [0.3, 0, 0],
      );
      skin.add(new RoundedBoxGeometry(0.03, 0.17, 0.4, 1, 0.012), paint, [
        side * 0.93,
        1.12,
        d / 2 - 0.3,
      ]);
    }
    skin.add(
      new RoundedBoxGeometry(1.88, 0.035, 0.36, 1, 0.015),
      paint,
      [0, 1.15, d / 2 - 0.28],
      [-0.1, 0, 0],
    );
    panel(matt, 1, -0.86, 0.86, 0.6, 0.79, 0.006, dark);
    for (const x of [0.36, 0.53, 0.7]) {
      pair(lamps, 1, x, x + 0.13, 0.63, 0.76, 0.016, red);
      pair(stops, 1, x, x + 0.13, 0.63, 0.76, 0.024, bright);
    }
    turn(1, 0.7, 0.83, 0.63, 0.76, 0.028);
    plate(1, 0.69, 0.02);
    panel(matt, 1, -0.84, 0.84, 0.2, 0.46, 0.03, 0x1b1e22);
    for (let i = -3; i <= 3; i++)
      matt.box(i * 0.15, 0.28, d / 2 + 0.05, 0.016, 0.16, 0.18, 0x2a2e33);
  } else {
    pair(fine, -1, 0.46, 0.765, 0.6, 0.735, 0.012, 0x2c363c, 0.05, -0.02);
    pair(lamps, -1, 0.5, 0.75, 0.655, 0.71, 0.024, white, 0.03, -0.015);
    turn(-1, 0.5, 0.75, 0.615, 0.645, 0.026);
    panel(matt, -1, -0.42, 0.42, 0.57, 0.73, 0.01, dark);
    panel(fine, -1, -0.43, 0.43, 0.73, 0.748, 0.022, chrome);
    for (let i = 0; i < 5; i++)
      panel(
        fine,
        -1,
        -0.41,
        0.41,
        0.588 + i * 0.029,
        0.596 + i * 0.029,
        0.018,
        chrome,
      );
    panel(
      skin,
      -1,
      -0.765,
      0.765,
      0.3,
      0.54,
      0.035,
      police ? 0x14171b : paint,
      -0.02,
    );
    panel(matt, -1, -0.55, 0.55, 0.32, 0.41, 0.045, dark);
    pair(lamps, 1, 0.42, 0.78, 0.68, 0.8, 0.014, red, 0.01);
    pair(stops, 1, 0.5, 0.78, 0.68, 0.76, 0.022, bright);
    turn(1, 0.42, 0.56, 0.76, 0.8, 0.024);
    panel(fine, 1, -0.42, 0.42, 0.745, 0.765, 0.016, chrome);
    plate(1, 0.66, 0.014);
    panel(
      skin,
      1,
      -0.78,
      0.78,
      0.3,
      0.56,
      0.04,
      police ? 0x14171b : paint,
      0.02,
    );
    panel(matt, 1, -0.6, 0.6, 0.27, 0.35, 0.05, dark);
  }
  if (!suv)
    for (const side of [-1, 1])
      fine.add(
        new T.CylinderGeometry(0.045, 0.045, 0.16, 14, 1, true),
        chrome,
        [side * 0.62 * (w / 2), 0.29, d / 2 + 0.005],
        flat,
      );
  const body = new T.Group();
  const beacons: T.Mesh[] = [];
  if (cab) {
    for (const side of [-1, 1])
      for (let i = 0; i < 14; i++)
        for (const k of [0, 1]) {
          const z = style.doors[0] + 0.08 + i * 0.135,
            p = s.side(z, 0.56 + k * 0.09, 0.004);
          fine.box(
            side * p.x,
            p.y,
            p.z,
            0.004,
            0.04,
            0.066,
            (i + k) % 2 ? 0xf4f4ee : 0x111316,
          );
        }
    matt.box(0, top + 0.07, 0.3, 0.62, 0.05, 0.2, dark);
    lamps.box(0, top + 0.15, 0.3, 0.56, 0.13, 0.16, 0xffe9a8);
    fine.box(0, top + 0.15, 0.218, 0.34, 0.05, 0.004, dark);
    fine.box(0, top + 0.15, 0.382, 0.34, 0.05, 0.004, dark);
  }
  if (police) {
    matt.box(0, top + 0.062, 0.3, 1.16, 0.04, 0.24, dark);
    for (const side of [-1, 1]) {
      const m = mesher();
      m.box(
        side * 0.32,
        top + 0.125,
        0.3,
        0.44,
        0.095,
        0.2,
        side < 0 ? 0xff2320 : 0x2f6bff,
      );
      const lamp = m.finish(glow());
      beacons.push(lamp);
      body.add(lamp);
      fine.box(
        side * 0.32,
        top + 0.122,
        0.3,
        0.45,
        0.085,
        0.205,
        side < 0 ? 0x571414 : 0x15275c,
      );
      for (const y of [0.42, 0.5])
        fine.rod([-0.5, y, -d / 2 - 0.11], [0.5, y, -d / 2 - 0.11], 0.02, dark);
      matt.box(side * 0.34, 0.52, -d / 2 - 0.09, 0.05, 0.42, 0.08, dark);
    }
  }
  const hull = skin.finish(enamel());
  hull.name = "Hull";
  hull.castShadow = true;
  const panes = glass.finish(pane());
  panes.renderOrder = 1;
  const cabin = new T.Group();
  cabin.add(fine.finish(satin()));
  body.add(hull, matt.finish(satin()), panes, lamps.finish(glow()), cabin);
  const stop = stops.finish(glow()),
    indicators = turns.map((m) => m.finish(glow()));
  for (const m of [stop, ...indicators]) {
    m.visible = false;
    body.add(m);
  }
  return {
    body,
    cabin,
    beacons,
    stop,
    indicators,
    panes,
    rider: undefined,
  };
}
