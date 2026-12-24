import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Weapon and hand models, built from rounded and turned shapes. Units are
// metres. The muzzle points to -z and the right hand grips the origin.
type Finish = { color: number; metal: number; rough: number };
const steel = { color: 0x666e77, metal: 0.8, rough: 0.4 },
  black = { color: 0x32363b, metal: 0.55, rough: 0.48 },
  bright = { color: 0xa9adb0, metal: 0.95, rough: 0.28 },
  polymer = { color: 0x35393c, metal: 0, rough: 0.66 },
  tan = { color: 0x7d6c50, metal: 0, rough: 0.75 },
  wood = { color: 0x6b3d1e, metal: 0, rough: 0.52 },
  pale = { color: 0x9a7244, metal: 0, rough: 0.6 },
  green = { color: 0x4a5236, metal: 0.1, rough: 0.7 },
  brass = { color: 0xb98a3a, metal: 0.9, rough: 0.3 },
  red = { color: 0x9e2318, metal: 0.15, rough: 0.45 },
  glove = { color: 0x4a4640, metal: 0, rough: 0.9 },
  pad = { color: 0x6b6350, metal: 0, rough: 0.95 },
  sleeve = { color: 0x4d5238, metal: 0, rough: 1 },
  tape = { color: 0xb8b3a4, metal: 0, rough: 0.9 };

function kit() {
  const list: T.BufferGeometry[] = [];
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    one = new T.Vector3(1, 1, 1);
  function add(
    g: T.BufferGeometry,
    f: Finish,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const a = g.index ? g.toNonIndexed() : g;
    a.deleteAttribute("uv");
    q.setFromEuler(new T.Euler(rx, ry, rz));
    a.applyMatrix4(m.compose(new T.Vector3(x, y, z), q, one));
    const n = a.attributes.position.count,
      color = new Float32Array(n * 3),
      finish = new Float32Array(n * 2),
      c = new T.Color(f.color);
    for (let i = 0; i < n; i++) {
      c.toArray(color, i * 3);
      finish[i * 2] = f.metal;
      finish[i * 2 + 1] = f.rough;
    }
    a.setAttribute("color", new T.BufferAttribute(color, 3));
    a.setAttribute("finish", new T.BufferAttribute(finish, 2));
    list.push(a);
  }
  return {
    add,
    // A box with rounded edges.
    box(
      f: Finish,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
      r = 0.004,
    ) {
      add(
        new RoundedBoxGeometry(
          w,
          h,
          d,
          2,
          Math.min(r, w / 2.1, h / 2.1, d / 2.1),
        ),
        f,
        x,
        y,
        z,
        rx,
        ry,
        rz,
      );
    },
    // A tube or rod along the barrel. `r2` is the radius at the front.
    rod(
      f: Finish,
      r: number,
      len: number,
      x: number,
      y: number,
      z: number,
      r2 = r,
      sides = 14,
    ) {
      add(
        new T.CylinderGeometry(r2, r, len, sides).rotateX(-Math.PI / 2),
        f,
        x,
        y,
        z,
      );
    },
    // A shape turned around the barrel line, given as [radius, z] pairs.
    turn(f: Finish, points: [number, number][], x = 0, y = 0, z = 0) {
      add(
        new T.LatheGeometry(
          points.map(([r, h]) => new T.Vector2(r, h)),
          16,
        ).rotateX(Math.PI / 2),
        f,
        x,
        y,
        z,
      );
    },
    // A side view given as [z, y] points, as thick as `w`, with soft edges.
    cut(f: Finish, w: number, points: [number, number][], x = 0, soft = 0.003) {
      const s = new T.Shape(points.map(([z, y]) => new T.Vector2(z, y)));
      const g = new T.ExtrudeGeometry(s, {
        depth: w - soft * 2,
        bevelEnabled: true,
        bevelThickness: soft,
        bevelSize: soft,
        bevelOffset: -soft,
        bevelSegments: 2,
        curveSegments: 6,
      });
      g.translate(0, 0, soft - w / 2).rotateY(-Math.PI / 2);
      add(g, f, x);
    },
    ring(
      f: Finish,
      r: number,
      thick: number,
      y: number,
      z: number,
      arc = Math.PI * 2,
      turn = 0,
    ) {
      add(
        new T.TorusGeometry(r, thick, 6, 18, arc)
          .rotateZ(turn)
          .rotateY(-Math.PI / 2),
        f,
        0,
        y,
        z,
      );
    },
    done: () => mergeGeometries(list)!,
  };
}
type Kit = ReturnType<typeof kit>;
export type Part = "body" | "slide" | "mag" | "extra";
type Model = Partial<Record<Part, (k: Kit) => void>>;

const guard = (k: Kit, z: number, y = 0.012) => {
  k.ring(black, 0.022, 0.0025, y, z, Math.PI, Math.PI);
  k.box(black, 0.005, 0.022, 0.006, 0, y + 0.004, z, 0.25);
};
// A raked pistol grip with its top at the origin.
const grip = (k: Kit, f: Finish, w = 0.03) =>
  k.cut(f, w, [
    [-0.022, 0.03],
    [0.03, 0.03],
    [0.033, 0.005],
    [0.052, -0.085],
    [0.014, -0.092],
    [-0.014, -0.012],
  ]);

const models: Model[] = [
  // Pistol
  {
    body(k) {
      k.cut(steel, 0.024, [
        [-0.135, 0.044],
        [0.048, 0.044],
        [0.05, 0.03],
        [0.03, 0.02],
        [-0.03, 0.02],
        [-0.135, 0.028],
      ]);
      grip(k, steel, 0.026);
      for (const s of [-1, 1]) {
        k.cut(
          wood,
          0.006,
          [
            [-0.01, 0.012],
            [0.028, 0.012],
            [0.045, -0.078],
            [0.017, -0.083],
          ],
          s * 0.0155,
          0.002,
        );
        k.add(new T.SphereGeometry(0.003, 8, 6), brass, s * 0.018, 0, 0.012);
        k.add(
          new T.SphereGeometry(0.003, 8, 6),
          brass,
          s * 0.018,
          -0.07,
          0.029,
        );
      }
      guard(k, -0.036);
      k.rod(bright, 0.0065, 0.03, 0, 0.06, -0.15);
      k.box(steel, 0.008, 0.02, 0.01, 0, 0.062, 0.057, -0.5);
    },
    slide(k) {
      k.cut(
        bright,
        0.027,
        [
          [-0.162, 0.074],
          [-0.156, 0.079],
          [0.046, 0.079],
          [0.05, 0.073],
          [0.05, 0.046],
          [-0.162, 0.046],
        ],
        0,
        0.004,
      );
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++)
          k.box(
            steel,
            0.0015,
            0.022,
            0.0025,
            s * 0.0135,
            0.062,
            0.018 + i * 0.0045,
          );
      k.box(black, 0.002, 0.014, 0.04, 0.0132, 0.068, -0.05);
      k.box(black, 0.004, 0.008, 0.01, 0, 0.083, -0.15);
      for (const s of [-1, 1])
        k.box(black, 0.007, 0.009, 0.008, s * 0.007, 0.083, 0.04);
    },
    mag(k) {
      k.box(black, 0.018, 0.1, 0.03, 0, -0.04, 0.022, -0.2);
      k.box(steel, 0.024, 0.008, 0.042, 0, -0.093, 0.033, -0.2);
      k.rod(brass, 0.005, 0.022, 0, 0.012, 0.01);
    },
  },
  // Carbine
  {
    body(k) {
      grip(k, polymer);
      k.cut(steel, 0.036, [
        [-0.19, 0.088],
        [0.075, 0.088],
        [0.085, 0.07],
        [0.07, 0.035],
        [0.035, 0.022],
        [-0.04, 0.022],
        [-0.055, 0.0],
        [-0.125, 0.0],
        [-0.13, 0.045],
        [-0.19, 0.05],
      ]);
      guard(k, -0.028, 0.02);
      // Handguard with vents, barrel and flash hider.
      k.add(
        new T.CylinderGeometry(0.03, 0.03, 0.23, 8).rotateX(Math.PI / 2),
        polymer,
        0,
        0.068,
        -0.305,
      );
      for (let i = 0; i < 6; i++)
        for (const s of [-1, 1])
          k.box(
            black,
            0.004,
            0.012,
            0.018,
            s * 0.0275,
            0.068,
            -0.215 - i * 0.034,
          );
      k.rod(black, 0.009, 0.16, 0, 0.068, -0.49);
      k.turn(
        black,
        [
          [0.0001, -0.03],
          [0.013, -0.03],
          [0.014, 0.02],
          [0.009, 0.03],
        ],
        0,
        0.068,
        -0.575,
      );
      // Rail and red dot sight.
      for (let i = 0; i < 13; i++)
        k.box(black, 0.02, 0.006, 0.01, 0, 0.092, 0.05 - i * 0.0185);
      k.box(black, 0.03, 0.012, 0.055, 0, 0.1, -0.035);
      k.add(
        new T.CylinderGeometry(0.022, 0.022, 0.05, 18, 1, true).rotateX(
          Math.PI / 2,
        ),
        { ...black, rough: 0.6 },
        0,
        0.127,
        -0.035,
      );
      k.add(new T.TorusGeometry(0.021, 0.0025, 6, 20), black, 0, 0.127, -0.06);
      k.add(new T.TorusGeometry(0.021, 0.0025, 6, 20), black, 0, 0.127, -0.01);
      // Adjustable stock.
      k.rod(black, 0.014, 0.15, 0, 0.065, 0.15);
      k.cut(polymer, 0.034, [
        [0.13, 0.085],
        [0.265, 0.09],
        [0.27, -0.03],
        [0.25, -0.032],
        [0.2, 0.035],
        [0.13, 0.043],
      ]);
      k.box({ ...tape, color: 0x4fa9a5 }, 0.0375, 0.014, 0.022, 0, 0.06, 0.02);
    },
    slide(k) {
      k.box(steel, 0.046, 0.008, 0.012, 0, 0.083, 0.082);
      k.box(bright, 0.003, 0.014, 0.05, 0.0185, 0.066, -0.03);
    },
    mag(k) {
      // Curved box.
      for (let i = 0; i < 5; i++)
        k.box(
          i === 4 ? black : polymer,
          0.022,
          0.036,
          0.058,
          0,
          -0.006 - i * 0.03,
          -0.09 - i * i * 0.0028,
          i * 0.075,
        );
      k.rod(brass, 0.005, 0.045, 0.002, 0.016, -0.09);
    },
  },
  // Scattergun
  {
    body(k) {
      k.cut(steel, 0.034, [
        [-0.14, 0.085],
        [0.05, 0.085],
        [0.075, 0.06],
        [0.055, 0.018],
        [-0.135, 0.018],
        [-0.15, 0.03],
      ]);
      guard(k, -0.028, 0.014);
      k.box(black, 0.002, 0.018, 0.06, 0.017, 0.062, -0.055);
      // Wooden stock in one piece with the wrist.
      k.cut(
        wood,
        0.034,
        [
          [0.05, 0.066],
          [0.105, 0.035],
          [0.17, 0.05],
          [0.33, 0.052],
          [0.335, -0.075],
          [0.315, -0.08],
          [0.12, -0.022],
          [0.04, 0.012],
          [0.03, 0.03],
        ],
        0,
        0.009,
      );
      k.box(black, 0.036, 0.13, 0.014, 0, -0.012, 0.34, 0.03);
      k.rod(steel, 0.0125, 0.52, 0, 0.068, -0.39);
      k.rod(steel, 0.0115, 0.4, 0, 0.034, -0.33);
      k.rod(black, 0.0135, 0.02, 0, 0.034, -0.53);
      k.box(steel, 0.02, 0.05, 0.012, 0, 0.05, -0.49);
      k.add(new T.SphereGeometry(0.004, 8, 6), brass, 0, 0.084, -0.64);
      // Shells held on the left side.
      for (let i = 0; i < 4; i++) {
        k.add(
          new T.CylinderGeometry(0.0095, 0.0095, 0.045, 10),
          red,
          -0.0275,
          0.052,
          0.02 - i * 0.024,
        );
        k.add(
          new T.CylinderGeometry(0.0102, 0.0102, 0.013, 10),
          brass,
          -0.0275,
          0.026,
          0.02 - i * 0.024,
        );
      }
    },
    slide(k) {
      k.turn(
        wood,
        [
          [0.012, -0.075],
          [0.023, -0.07],
          [0.026, -0.04],
          [0.026, 0.04],
          [0.023, 0.07],
          [0.012, 0.075],
        ],
        0,
        0.036,
        -0.32,
      );
      for (let i = 0; i < 7; i++)
        k.rod(
          { ...wood, color: 0x43240f },
          0.0268,
          0.005,
          0,
          0.036,
          -0.275 - i * 0.015,
        );
    },
    mag(k) {
      k.rod(red, 0.0095, 0.042, 0, 0.008, -0.09);
      k.rod(brass, 0.0102, 0.013, 0, 0.008, -0.068);
    },
  },
  // Marksman
  {
    body(k) {
      k.cut(
        pale,
        0.036,
        [
          [-0.42, 0.052],
          [0.02, 0.05],
          [0.05, 0.028],
          [0.1, 0.018],
          [0.15, 0.055],
          [0.34, 0.052],
          [0.345, -0.07],
          [0.325, -0.075],
          [0.13, -0.028],
          [0.055, -0.07],
          [0.018, -0.066],
          [-0.012, 0.004],
          [-0.2, 0.012],
          [-0.42, 0.026],
        ],
        0,
        0.009,
      );
      k.box(black, 0.038, 0.125, 0.014, 0, -0.01, 0.35, 0.03);
      k.rod(steel, 0.0165, 0.26, 0, 0.064, -0.09);
      k.rod(steel, 0.013, 0.55, 0, 0.064, -0.49, 0.009);
      k.turn(
        black,
        [
          [0.008, -0.035],
          [0.014, -0.033],
          [0.014, 0.03],
          [0.009, 0.034],
        ],
        0,
        0.064,
        -0.79,
      );
      guard(k, -0.028, 0.004);
      // Scope.
      k.turn(
        black,
        [
          [0.0195, -0.17],
          [0.0245, -0.17],
          [0.0245, -0.1],
          [0.0135, -0.06],
          [0.0135, 0.06],
          [0.02, 0.09],
          [0.021, 0.14],
          [0.017, 0.14],
        ],
        0,
        0.122,
        -0.06,
      );
      k.rod(
        { color: 0x35506e, metal: 0.9, rough: 0.08 },
        0.0205,
        0.004,
        0,
        0.122,
        -0.222,
      );
      k.rod(
        { color: 0x24364a, metal: 0.9, rough: 0.08 },
        0.018,
        0.004,
        0,
        0.122,
        0.074,
      );
      k.rod(black, 0.012, 0.022, 0, 0.142, -0.06);
      k.add(
        new T.CylinderGeometry(0.01, 0.01, 0.022, 12),
        black,
        0,
        0.142,
        -0.06,
      );
      for (const z of [-0.11, -0.01]) {
        k.box(steel, 0.02, 0.03, 0.018, 0, 0.09, z);
        k.rod(steel, 0.0165, 0.018, 0, 0.122, z);
      }
      k.box({ ...tape, color: 0x8aa65c }, 0.0385, 0.03, 0.02, 0, 0.038, -0.36);
    },
    slide(k) {
      k.rod(bright, 0.0095, 0.13, 0, 0.066, 0.06);
      k.add(
        new T.CylinderGeometry(0.0045, 0.0045, 0.055, 8),
        bright,
        0.032,
        0.052,
        0.045,
        0,
        0,
        1.05,
      );
      k.add(new T.SphereGeometry(0.0105, 12, 8), black, 0.057, 0.038, 0.045);
    },
    mag(k) {
      k.box(black, 0.024, 0.07, 0.085, 0, -0.008, -0.1);
      k.rod(brass, 0.0055, 0.06, 0, 0.03, -0.1);
    },
  },
  // SMG
  {
    body(k) {
      k.cut(black, 0.042, [
        [-0.2, 0.088],
        [0.08, 0.088],
        [0.085, 0.035],
        [0.04, 0.026],
        [-0.2, 0.026],
      ]);
      grip(k, polymer, 0.036);
      guard(k, -0.038, 0.016);
      k.rod(steel, 0.016, 0.03, 0, 0.058, -0.21);
      k.rod(steel, 0.0085, 0.07, 0, 0.058, -0.25);
      // Folding wire stock.
      for (const s of [-1, 1]) {
        k.rod(steel, 0.0045, 0.19, s * 0.018, 0.045, 0.17);
        k.box(steel, 0.008, 0.075, 0.008, s * 0.018, 0.01, 0.265);
      }
      k.box(steel, 0.044, 0.014, 0.01, 0, -0.024, 0.265);
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1])
          k.box(steel, 0.003, 0.03, 0.006, s * 0.021, 0.056, -0.1 - i * 0.017);
      k.box(black, 0.004, 0.026, 0.006, 0, 0.1, -0.19);
      for (const s of [-1, 1])
        k.box(black, 0.007, 0.026, 0.01, s * 0.0095, 0.1, 0.06);
      k.box({ ...tape, color: 0x8e72c4 }, 0.0435, 0.05, 0.014, 0, 0.057, 0.045);
    },
    slide(k) {
      k.box(steel, 0.02, 0.01, 0.02, -0.024, 0.066, -0.05);
    },
    mag(k) {
      k.box(steel, 0.022, 0.21, 0.034, 0, -0.1, 0.035, -0.2);
      k.box(black, 0.027, 0.01, 0.042, 0, -0.2, 0.056, -0.2);
    },
  },
  // Heavy repeater
  {
    body(k) {
      grip(k, polymer, 0.034);
      k.cut(green, 0.06, [
        [-0.24, 0.1],
        [0.08, 0.1],
        [0.09, 0.025],
        [0.03, 0.018],
        [-0.24, 0.018],
      ]);
      k.box(steel, 0.064, 0.022, 0.2, 0, 0.106, -0.06);
      k.cut(polymer, 0.042, [
        [0.08, 0.09],
        [0.3, 0.085],
        [0.305, -0.035],
        [0.28, -0.04],
        [0.18, 0.028],
        [0.08, 0.03],
      ]);
      guard(k, -0.034, 0.01);
      // Shrouded barrel with cooling holes.
      k.rod(steel, 0.026, 0.3, 0, 0.066, -0.39);
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 6; j++) {
          const a = (j / 6) * Math.PI * 2 + (i % 2) * 0.5;
          k.add(
            new T.SphereGeometry(0.0072, 8, 6),
            { color: 0x050505, metal: 0, rough: 1 },
            Math.cos(a) * 0.0235,
            0.066 + Math.sin(a) * 0.0235,
            -0.265 - i * 0.04,
          );
        }
      k.rod(black, 0.012, 0.18, 0, 0.066, -0.62);
      k.turn(
        black,
        [
          [0.01, 0.035],
          [0.013, 0.03],
          [0.021, -0.035],
          [0.014, -0.035],
        ],
        0,
        0.066,
        -0.72,
      );
      // Carrying handle and folded bipod.
      k.box(black, 0.014, 0.05, 0.014, 0, 0.13, -0.2, 0.5);
      k.rod(black, 0.0105, 0.11, 0, 0.152, -0.15);
      for (const s of [-1, 1]) {
        k.rod(steel, 0.0055, 0.24, s * 0.026, 0.028, -0.42);
        k.box(black, 0.014, 0.012, 0.03, s * 0.026, 0.026, -0.31);
      }
      k.box(black, 0.008, 0.032, 0.008, 0, 0.104, -0.53);
      k.box(red, 0.0615, 0.012, 0.3, 0, 0.07, -0.08);
    },
    slide(k) {
      k.box(bright, 0.03, 0.012, 0.016, 0.042, 0.075, -0.02);
    },
    // The drum hangs below and a belt feeds from it.
    mag(k) {
      k.add(
        new T.CylinderGeometry(0.082, 0.082, 0.085, 26).rotateZ(Math.PI / 2),
        green,
        0,
        -0.066,
        -0.13,
      );
      for (const s of [-1, 1])
        k.add(
          new T.TorusGeometry(0.06, 0.004, 6, 24).rotateY(Math.PI / 2),
          steel,
          s * 0.0435,
          -0.066,
          -0.13,
        );
      for (let i = 0; i < 6; i++)
        k.add(
          new T.CylinderGeometry(0.0055, 0.0055, 0.06, 8).rotateZ(Math.PI / 2),
          brass,
          -0.032 + 0.004 * i,
          0.018 + i * 0.012,
          -0.1 - 0.004 * i,
        );
    },
  },
  // Grenade
  {
    body(k) {
      const green2 = { ...green, color: 0x4e5a30 };
      k.add(new T.SphereGeometry(0.036, 18, 12).scale(1, 1.22, 1), green2);
      for (let i = 0; i < 3; i++)
        k.add(
          new T.TorusGeometry(
            0.0345 - (i === 1 ? -0.0015 : 0.002),
            0.0035,
            6,
            20,
          ).rotateX(Math.PI / 2),
          green2,
          0,
          (i - 1) * 0.02,
        );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        k.box(
          { ...green2, color: 0x2f371c },
          0.004,
          0.06,
          0.004,
          Math.cos(a) * 0.036,
          0,
          Math.sin(a) * 0.036,
        );
      }
      k.add(new T.CylinderGeometry(0.013, 0.015, 0.024, 12), steel, 0, 0.052);
      k.box(bright, 0.013, 0.006, 0.03, 0, 0.066, 0.006);
      k.box(bright, 0.013, 0.075, 0.004, 0, 0.03, 0.041, -0.12);
    },
    slide(k) {
      k.add(
        new T.TorusGeometry(0.013, 0.0016, 6, 18).rotateY(1.2),
        bright,
        -0.028,
        0.056,
      );
    },
  },
  // Rocket launcher
  {
    body(k) {
      k.turn(
        green,
        [
          [0.031, -0.52],
          [0.036, -0.52],
          [0.033, -0.48],
          [0.033, 0.3],
          [0.05, 0.36],
          [0.055, 0.43],
          [0.05, 0.43],
          [0.03, 0.33],
          [0.03, -0.52],
        ],
        0,
        0.09,
        0,
      );
      k.turn(
        wood,
        [
          [0.034, -0.13],
          [0.045, -0.12],
          [0.045, 0.12],
          [0.034, 0.13],
        ],
        0,
        0.09,
        0.14,
      );
      for (const z of [-0.36, -0.1, 0.02, 0.26])
        k.rod(steel, 0.036, 0.016, 0, 0.09, z);
      grip(k, wood, 0.032);
      k.box(steel, 0.022, 0.05, 0.05, 0, 0.045, 0.005);
      guard(k, -0.036, 0.018);
      k.cut(wood, 0.03, [
        [-0.23, 0.06],
        [-0.19, 0.06],
        [-0.185, -0.04],
        [-0.222, -0.045],
      ]);
      k.box(black, 0.012, 0.05, 0.012, -0.02, 0.15, -0.28);
      k.box(black, 0.012, 0.045, 0.02, -0.02, 0.148, -0.02);
    },
    mag(k) {
      k.turn(
        green,
        [
          [0.0001, -0.3],
          [0.008, -0.295],
          [0.047, -0.16],
          [0.05, -0.12],
          [0.026, -0.03],
          [0.022, 0.06],
          [0.0001, 0.06],
        ],
        0,
        0.09,
        -0.54,
      );
      k.turn(
        { ...red, color: 0xc9641c },
        [
          [0.0482, -0.152],
          [0.0505, -0.14],
          [0.0505, -0.13],
          [0.049, -0.12],
        ],
        0,
        0.09,
        -0.54,
      );
    },
  },
  // Flamethrower
  {
    body(k) {
      k.cut(green, 0.05, [
        [-0.2, 0.095],
        [0.06, 0.095],
        [0.09, 0.07],
        [0.09, 0.03],
        [0.04, 0.022],
        [-0.2, 0.022],
      ]);
      grip(k, polymer, 0.036);
      guard(k, -0.038, 0.014);
      // Fuel pipe, heat shield and nozzle.
      k.rod(steel, 0.0135, 0.4, 0, 0.06, -0.38);
      k.rod(brass, 0.006, 0.36, 0.026, 0.035, -0.36);
      k.turn(
        black,
        [
          [0.018, -0.63],
          [0.037, -0.63],
          [0.034, -0.52],
          [0.034, -0.42],
          [0.02, -0.4],
        ],
        0,
        0.06,
      );
      for (const z of [-0.6, -0.56, -0.48, -0.44])
        k.ring({ ...steel, color: 0x5a4f6a }, 0.036, 0.0035, 0.06, z);
      k.rod(brass, 0.009, 0.05, 0.026, 0.035, -0.555);
      k.rod({ ...red, color: 0x3f76ff }, 0.005, 0.01, 0.026, 0.035, -0.584);
      k.box(polymer, 0.034, 0.05, 0.13, 0, 0.034, -0.33, 0, 0, 0, 0.012);
      // Pressure gauge, facing the player.
      k.rod(steel, 0.021, 0.014, 0, 0.118, 0.03);
      k.rod({ ...tape, color: 0xe6e0c8 }, 0.0175, 0.003, 0, 0.118, 0.0385);
      k.box(red, 0.002, 0.015, 0.002, 0.003, 0.123, 0.0405, 0, 0, -0.5);
      // Wire stock.
      for (const s of [-1, 1])
        k.rod(steel, 0.0055, 0.2, s * 0.018, 0.055, 0.17);
      k.box(steel, 0.05, 0.1, 0.012, 0, 0.02, 0.272);
      // Hose from the fuel to the valve.
      k.ring(black, 0.05, 0.007, 0.03, -0.2, Math.PI, Math.PI);
    },
    mag(k) {
      k.add(
        new T.CylinderGeometry(0.046, 0.046, 0.17, 18),
        { ...red, color: 0xb3451d },
        0,
        -0.075,
        -0.13,
      );
      k.add(
        new T.SphereGeometry(0.046, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        { ...red, color: 0xb3451d },
        0,
        0.01,
        -0.13,
      );
      k.add(
        new T.CylinderGeometry(0.0475, 0.0475, 0.03, 18),
        { ...tape, color: 0xe2c23a },
        0,
        -0.09,
        -0.13,
      );
      k.add(
        new T.CylinderGeometry(0.04, 0.047, 0.014, 18),
        steel,
        0,
        -0.166,
        -0.13,
      );
    },
  },
  // Crossbow. The string is drawn in `slide` and slack in `extra`.
  {
    body(k) {
      k.cut(
        polymer,
        0.04,
        [
          [-0.42, 0.047],
          [0.05, 0.047],
          [0.1, 0.03],
          [0.29, 0.05],
          [0.31, 0.045],
          [0.305, -0.055],
          [0.27, -0.06],
          [0.1, -0.012],
          [0.05, 0.002],
          [-0.24, 0.006],
          [-0.42, 0.02],
        ],
        0,
        0.006,
      );
      k.box(steel, 0.018, 0.009, 0.47, 0, 0.051, -0.19);
      grip(k, polymer, 0.034);
      guard(k, -0.034, 0.002);
      k.box(black, 0.07, 0.042, 0.05, 0, 0.036, -0.43, 0, 0, 0, 0.01);
      for (const s of [-1, 1]) {
        k.box(tan, 0.135, 0.032, 0.013, s * 0.09, 0.044, -0.425, 0, -s * 0.25);
        k.box(tan, 0.125, 0.026, 0.01, s * 0.206, 0.044, -0.38, 0, -s * 0.5);
        k.box(black, 0.03, 0.036, 0.018, s * 0.05, 0.044, -0.433, 0, -s * 0.2);
        k.add(
          new T.CylinderGeometry(0.014, 0.014, 0.016, 14),
          black,
          s * 0.258,
          0.05,
          -0.351,
        );
      }
      // Stirrup for the foot.
      k.add(
        new T.TorusGeometry(0.034, 0.0045, 6, 18).rotateX(Math.PI / 2),
        steel,
        0,
        0.03,
        -0.485,
      );
      // A short sight on a raised rail.
      k.box(steel, 0.014, 0.03, 0.09, 0, 0.066, 0.0);
      k.turn(
        black,
        [
          [0.0145, -0.075],
          [0.0185, -0.075],
          [0.0185, -0.045],
          [0.014, -0.03],
          [0.014, 0.03],
          [0.0175, 0.045],
          [0.0175, 0.065],
          [0.0145, 0.065],
        ],
        0,
        0.1,
        -0.005,
      );
      // Spare bolts at the side.
      for (let i = 0; i < 3; i++) {
        k.rod(black, 0.0035, 0.3, -0.032, 0.036 - i * 0.013, -0.2);
        k.box(red, 0.002, 0.011, 0.034, -0.032, 0.036 - i * 0.013, -0.065);
      }
    },
    slide(k) {
      for (const s of [-1, 1])
        k.box(
          tape,
          0.367,
          0.0035,
          0.0035,
          s * 0.129,
          0.058,
          -0.22,
          0,
          s * 0.791,
        );
    },
    extra(k) {
      k.box(tape, 0.516, 0.0035, 0.0035, 0, 0.058, -0.351);
    },
    mag(k) {
      k.rod(black, 0.0038, 0.36, 0, 0.0615, -0.27);
      k.rod(bright, 0.0065, 0.035, 0, 0.0615, -0.465, 0.0005);
      for (const [x, y] of [
        [0, 0.007],
        [0.007, -0.002],
        [-0.007, -0.002],
      ])
        k.box(
          red,
          x ? 0.013 : 0.0018,
          x ? 0.0018 : 0.013,
          0.045,
          x,
          0.0615 + y,
          -0.115,
        );
    },
  },
  // Baseball bat. Blades are held upright, along +y.
  {
    body(k) {
      const line = [
        [0.0001, -0.1],
        [0.024, -0.098],
        [0.024, -0.086],
        [0.0135, -0.078],
        [0.0135, 0.2],
        [0.021, 0.36],
        [0.032, 0.5],
        [0.033, 0.66],
        [0.026, 0.69],
        [0.0001, 0.695],
      ];
      k.add(
        new T.LatheGeometry(
          line.map(([r, h]) => new T.Vector2(r, h)),
          18,
        ),
        pale,
      );
      for (let i = 0; i < 12; i++)
        k.add(
          new T.TorusGeometry(0.0138, 0.0028, 5, 14).rotateX(
            Math.PI / 2 + 0.16,
          ),
          tape,
          0,
          -0.068 + i * 0.0105,
        );
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4;
        k.add(
          new T.CylinderGeometry(0.0022, 0.0022, 0.09, 5).rotateZ(Math.PI / 2),
          steel,
          Math.cos(a) * 0.012,
          0.47 + i * 0.018,
          Math.sin(a) * 0.012,
          0,
          a,
          0.2,
        );
      }
    },
  },
  // Machete
  {
    body(k) {
      k.cut(
        bright,
        0.0035,
        [
          [0.018, 0.05],
          [-0.02, 0.06],
          [-0.032, 0.32],
          [-0.052, 0.48],
          [-0.03, 0.55],
          [0.012, 0.5],
          [0.02, 0.3],
        ],
        0,
        0.0012,
      );
      k.cut(
        { ...black, rough: 0.8 },
        0.0042,
        [
          [0.019, 0.05],
          [0.004, 0.05],
          [0.004, 0.3],
          [-0.004, 0.45],
          [0.008, 0.5],
          [0.02, 0.3],
        ],
        0,
        0.0012,
      );
      k.cut(
        { ...polymer, color: 0x3a2c1c },
        0.026,
        [
          [0.022, 0.055],
          [-0.02, 0.055],
          [-0.014, 0],
          [-0.022, -0.075],
          [0.014, -0.085],
          [0.018, -0.02],
        ],
        0,
        0.007,
      );
      for (const y of [0.03, -0.045])
        k.add(
          new T.CylinderGeometry(0.004, 0.004, 0.028, 8).rotateZ(Math.PI / 2),
          brass,
          0,
          y,
          0,
        );
    },
  },
  // Fire axe
  {
    body(k) {
      k.cut(
        pale,
        0.026,
        [
          [0.02, -0.16],
          [-0.026, -0.17],
          [-0.018, -0.1],
          [-0.016, 0.3],
          [-0.02, 0.62],
          [0.018, 0.62],
          [0.016, 0.3],
          [0.014, -0.08],
        ],
        0,
        0.008,
      );
      k.cut(
        red,
        0.03,
        [
          [0.022, 0.5],
          [0.024, 0.6],
          [-0.022, 0.61],
          [-0.085, 0.625],
          [-0.085, 0.475],
          [-0.022, 0.5],
        ],
        0,
        0.006,
      );
      k.cut(
        bright,
        0.009,
        [
          [-0.078, 0.622],
          [-0.108, 0.635],
          [-0.122, 0.55],
          [-0.108, 0.465],
          [-0.078, 0.478],
        ],
        0,
        0.004,
      );
      k.add(
        new T.ConeGeometry(0.02, 0.1, 10).rotateX(Math.PI / 2),
        red,
        0,
        0.55,
        0.065,
      );
    },
  },
  // Combat knife, held upright
  {
    body(k) {
      k.cut(
        bright,
        0.004,
        [
          [0.014, 0.055],
          [-0.014, 0.055],
          [-0.015, 0.16],
          [-0.002, 0.225],
          [0.013, 0.17],
        ],
        0,
        0.0014,
      );
      k.box(steel, 0.022, 0.009, 0.056, 0, 0.05, 0);
      k.add(new T.CapsuleGeometry(0.014, 0.085, 4, 12), polymer, 0, -0.002, 0);
      for (let i = 0; i < 4; i++)
        k.add(
          new T.TorusGeometry(0.0142, 0.0022, 5, 14).rotateX(Math.PI / 2),
          black,
          0,
          -0.035 + i * 0.02,
          0,
        );
    },
  },
  // Minigun, carried at the hip. `slide` holds the barrels.
  {
    body(k) {
      grip(k, polymer, 0.034);
      k.box(black, 0.13, 0.15, 0.26, 0, 0.06, -0.16, 0, 0, 0, 0.02);
      k.box(green, 0.15, 0.05, 0.2, 0, 0.12, -0.15, 0, 0, 0, 0.012);
      // Carrying handle over the housing.
      k.box(polymer, 0.026, 0.026, 0.2, 0, 0.2, -0.2, 0, 0, 0, 0.01);
      for (const z of [-0.11, -0.29])
        k.box(black, 0.02, 0.08, 0.02, 0, 0.165, z);
      k.turn(steel, [
        [0.05, -0.33],
        [0.078, -0.32],
        [0.078, -0.28],
        [0.06, -0.27],
      ]);
      // Drum with the belt.
      k.add(
        new T.CylinderGeometry(0.1, 0.1, 0.12, 22).rotateZ(Math.PI / 2),
        green,
        0.13,
        -0.02,
        -0.13,
      );
      k.add(
        new T.CylinderGeometry(0.05, 0.05, 0.126, 16).rotateZ(Math.PI / 2),
        black,
        0.13,
        -0.02,
        -0.13,
      );
      for (let i = 0; i < 6; i++)
        k.rod(brass, 0.007, 0.05, 0.075 + i * 0.012, 0.07 - i * 0.004, -0.13);
      k.box(polymer, 0.03, 0.09, 0.03, 0, -0.03, -0.27, 0.1);
    },
    slide(k) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        k.rod(
          steel,
          0.012,
          0.56,
          Math.cos(a) * 0.041,
          Math.sin(a) * 0.041,
          -0.58,
          0.012,
          10,
        );
        k.rod(
          { color: 0x0c0d0e, metal: 0, rough: 1 },
          0.008,
          0.004,
          Math.cos(a) * 0.041,
          Math.sin(a) * 0.041,
          -0.861,
        );
      }
      for (const z of [-0.42, -0.62, -0.82])
        k.rod(black, 0.058, 0.018, 0, 0, z, 0.058, 20);
    },
  },
  // Sticky bomb
  {
    body(k) {
      k.box(green, 0.13, 0.05, 0.17, 0, 0, 0, 0, 0, 0, 0.012);
      k.box(tape, 0.134, 0.054, 0.028, 0, 0, 0.045);
      k.box(tape, 0.134, 0.054, 0.028, 0, 0, -0.045);
      k.box(black, 0.06, 0.022, 0.07, 0, 0.032, 0, 0, 0, 0, 0.006);
      k.rod(red, 0.008, 0.01, 0.018, 0.047, 0.02);
      k.rod(brass, 0.0028, 0.09, -0.035, 0.036, 0.02);
      k.rod(red, 0.0028, 0.08, 0.04, 0.034, -0.02);
    },
  },
  // Silencer, with its thread at the origin
  {
    body(k) {
      k.turn(black, [
        [0.0001, 0.004],
        [0.012, 0.004],
        [0.019, -0.006],
        [0.019, -0.165],
        [0.014, -0.176],
        [0.007, -0.176],
        [0.007, -0.17],
      ]);
      for (const z of [-0.03, -0.045, -0.06])
        k.rod(steel, 0.0194, 0.004, 0, 0, z);
    },
  },
  // Laser sight, hung below a barrel
  {
    body(k) {
      k.box(black, 0.024, 0.026, 0.07, 0, 0, 0, 0, 0, 0, 0.005);
      k.rod(red, 0.006, 0.006, 0, 0, -0.037);
    },
  },
];

// A gloved right hand closed around a grip that runs along y.
function fist(k: Kit, r: number, trigger: boolean) {
  const at = (a: number, y: number, out: number) =>
    new T.Vector3(Math.cos(a) * out, y, -Math.sin(a) * out);
  const bone = (a: T.Vector3, b: T.Vector3, w: number, f = glove) => {
    const g = new T.CapsuleGeometry(w, a.distanceTo(b), 4, 10);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        b.clone().sub(a).normalize(),
      ),
    );
    const m = a.clone().add(b).multiplyScalar(0.5);
    k.add(g, f, m.x, m.y, m.z);
  };
  // Angles run from the right side of the grip (0) round the front.
  for (let i = 0; i < 4; i++) {
    const y = -0.004 - i * 0.0205,
      w = 0.0098 - (i === 3 ? 0.0012 : 0),
      out = r + w * 0.9;
    if (i === 0 && trigger) {
      const a = new T.Vector3(out, 0.012, 0.012),
        b = new T.Vector3(out + 0.004, 0.018, -0.03),
        c = new T.Vector3(out * 0.72, 0.016, -0.052);
      bone(a, b, w);
      bone(b, c, w * 0.95);
      continue;
    }
    const joints = [-0.35, 0.95, 2.1, 3.05].map((a) => at(a, y, out));
    bone(joints[0], joints[1], w);
    bone(joints[1], joints[2], w * 0.96);
    bone(joints[2], joints[3], w * 0.9);
    // Knuckle guard.
    const n = at(0.1, y, out + w * 0.75);
    k.add(new T.SphereGeometry(0.0075, 8, 6), pad, n.x, n.y, n.z);
  }
  k.box(glove, 0.03, 0.086, 0.05, r + 0.004, -0.034, 0.024, 0, 0.5, 0, 0.013);
  k.box(glove, 0.03, 0.07, 0.036, r * 0.4, -0.03, r + 0.012, 0, 0, 0, 0.014);
  k.box(pad, 0.012, 0.05, 0.036, r + 0.019, -0.036, 0.026, 0, 0.5, 0, 0.006);
  // Thumb over the top on the far side.
  const base = new T.Vector3(r * 0.2, 0.006, r + 0.012),
    mid = new T.Vector3(-r - 0.007, 0.014, r * 0.5),
    tip = new T.Vector3(-r - 0.007, 0.012, -0.022);
  bone(base, mid, 0.0118);
  bone(mid, tip, 0.0102);
}
// From the wrist along +z to the elbow.
function forearm(k: Kit) {
  k.turn(glove, [
    [0.024, -0.02],
    [0.03, 0],
    [0.034, 0.05],
    [0.036, 0.075],
  ]);
  k.rod(pad, 0.0365, 0.012, 0, 0, 0.066);
  k.turn(sleeve, [
    [0.03, 0.066],
    [0.041, 0.07],
    [0.038, 0.1],
    [0.044, 0.14],
    [0.045, 0.2],
    [0.055, 0.3],
    [0.058, 0.42],
  ]);
}

const cache = new Map<string, T.BufferGeometry>();
function shape(key: string, make: (k: Kit) => void) {
  if (!cache.has(key)) {
    const k = kit();
    make(k);
    cache.set(key, k.done());
  }
  // Callers dispose their own copy with the scene.
  return cache.get(key)!.clone();
}
type Skin = T.MeshStandardMaterial & { defines: Record<string, unknown> };
// `fine` adds wear, grain and scratches, which weak graphics chips can skip.
export const material = (fine = true) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true }) as Skin;
  m.defines = { ...m.defines, FINE: fine ? 1 : 0 };
  // A colour for the metal parts. The alpha is how strongly it covers.
  const paint = { value: new T.Vector4() };
  m.userData.paint = paint.value;
  m.onBeforeCompile = (s) => {
    s.uniforms.uPaint = paint;
    s.vertexShader =
      "attribute vec2 finish;varying vec2 vFinish;varying vec3 vLocal;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvFinish=finish;vLocal=position;",
      );
    s.fragmentShader =
      `uniform vec4 uPaint;varying vec2 vFinish;varying vec3 vLocal;
float grain(vec3 p){return fract(sin(dot(floor(p),vec3(12.99,78.23,37.72)))*43758.5);}
float soft(vec3 p){vec3 f=fract(p);f=f*f*(3.-2.*f);vec3 i=floor(p);
return mix(mix(mix(grain(i),grain(i+vec3(1,0,0)),f.x),mix(grain(i+vec3(0,1,0)),grain(i+vec3(1,1,0)),f.x),f.y),
mix(mix(grain(i+vec3(0,0,1)),grain(i+vec3(1,0,1)),f.x),mix(grain(i+vec3(0,1,1)),grain(i+1.),f.x),f.y),f.z);}
` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
float patches=.5,scratch=0.;
#if FINE
float wear=soft(vLocal*vec3(160.,140.,38.));
patches=soft(vLocal*26.);
scratch=smoothstep(.86,.97,soft(vLocal*vec3(900.,620.,45.)+7.))*smoothstep(.35,.75,patches);
// Bare metal shows through scratches. Wood gets grain, cloth gets weave.
diffuseColor.rgb*=mix(mix(.72,1.12,wear),mix(.86,1.08,patches),vFinish.x);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55),scratch*.55*vFinish.x);
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,uPaint.rgb*(.45+2.2*dot(diffuseColor.rgb,vec3(.333))),uPaint.a*smoothstep(.3,.7,vFinish.x));`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=clamp(vFinish.y+(patches-.5)*.22-scratch*.15,.05,1.);",
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "float metalnessFactor=vFinish.x;",
        );
  };
  return m;
};
export type Rig = T.Group & { parts: Partial<Record<Part, T.Mesh>> };
export function model(i: number, skin: T.Material) {
  const root = new T.Group() as Rig;
  root.parts = {};
  for (const [name, make] of Object.entries(models[i])) {
    const mesh = new T.Mesh(shape(i + name, make), skin);
    root.parts[name as Part] = mesh;
    root.add(mesh);
  }
  return root;
}
export function hand(skin: T.Material, r: number, trigger: boolean) {
  return new T.Mesh(
    shape("hand" + r + trigger, (k) => fist(k, r, trigger)),
    skin,
  );
}
export const arm = (skin: T.Material) =>
  new T.Mesh(shape("arm", forearm), skin);
// A little sky, floor and window light for metal to reflect.
export function studio(renderer: T.WebGLRenderer) {
  const scene = new T.Scene(),
    pmrem = new T.PMREMGenerator(renderer);
  const wall = (color: number, x: number, y: number, z: number, s: number) => {
    const mesh = new T.Mesh(
      new T.BoxGeometry(s, s, s),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  scene.background = new T.Color(0x3d3a36);
  wall(0xd9e2ee, 0, 14, 0, 12);
  wall(0x8a7d6c, 12, 2, 4, 9);
  wall(0x6d7480, -12, 3, -5, 9);
  wall(0x241f1a, 0, -12, 0, 14);
  const target = pmrem.fromScene(scene, 0.03);
  scene.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  pmrem.dispose();
  return target;
}
// Distance from the grip to the muzzle and height of the barrel.
export const muzzles: [number, number][] = [
  [0.166, 0.06],
  [0.606, 0.068],
  [0.65, 0.068],
  [0.825, 0.064],
  [0.285, 0.058],
  [0.755, 0.066],
  [0, 0],
  [0.55, 0.09],
  [0.64, 0.06],
  [0.48, 0.06],
];
// Models that only exist outside the first-person arms.
export const spare = {
  bat: 10,
  knife: 13,
  minigun: 14,
  bomb: 15,
  silencer: 16,
  laser: 17,
};
