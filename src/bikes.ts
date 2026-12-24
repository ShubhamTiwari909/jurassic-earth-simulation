import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { enamel, flow, glow, mesher, pane, satin } from "./bodywork";
import { models, wheelRadius } from "./driving";

type Point = [number, number, number];
const dark = 0x171a1e,
  steel = 0x8d979c,
  chrome = 0xd2dade,
  leather = 0x26282c,
  white = 0xfaffff;

// A closed body between rings along the bike: [z, middle height, half height,
// half width], from the front to the back.
function pod(rings: [number, number, number, number][], steps = 18) {
  const by = (k: 1 | 2 | 3) =>
    rings.map((r) => [r[0], r[k]] as [number, number]);
  const [y, h, w] = [by(1), by(2), by(3)],
    from = rings[0][0],
    to = rings[rings.length - 1][0];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps,
      z = from + (to - from) * t,
      cap = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 8));
    return Array.from({ length: 17 }, (_, j) => {
      const a = (j / 16) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      return new T.Vector3(
        flow(w, z) * cap * Math.sign(s) * Math.abs(s) ** 0.8,
        flow(y, z) + flow(h, z) * cap * Math.sign(c) * Math.abs(c) ** 0.8,
        z,
      );
    });
  });
}

// Two originals: a sharp sports bike and a long, low cruiser.
export function bike(index: number, coat?: number) {
  const cruiser = index === 3,
    size = models[index],
    paint = coat ?? size.paint,
    axle = size.base / 2,
    r = wheelRadius(index),
    hub = r + 0.006,
    skin = mesher(),
    matt = mesher(),
    fine = mesher(),
    lamps = mesher(),
    glass = mesher(),
    stops = mesher(),
    turns = [mesher(), mesher()];
  const flat: Point = [Math.PI / 2, 0, 0];
  const both = (run: (side: number) => void) => [-1, 1].forEach(run);
  const head: Point = cruiser ? [0, 0.98, -0.47] : [0, 0.95, -0.42];
  both((s) => {
    // Fork legs, swing arm, and the frame between them.
    const leg = 0.115 * s;
    fine.rod(
      [leg, head[1] + 0.06, head[2]],
      [leg, hub + 0.2, -axle + 0.1],
      0.024,
      chrome,
      10,
    );
    matt.rod(
      [leg, hub + 0.3, -axle + 0.16],
      [leg, hub - 0.02, -axle],
      0.034,
      dark,
      10,
    );
    matt.rod([0.1 * s, 0.46, 0.2], [0.125 * s, hub, axle], 0.03, steel, 8);
    matt.rod(
      [0.05 * s, head[1] - 0.05, head[2] + 0.04],
      [0.13 * s, 0.6, 0.2],
      0.026,
      cruiser ? dark : steel,
      8,
    );
    matt.rod(
      [0.05 * s, head[1] - 0.14, head[2] + 0.05],
      [0.13 * s, 0.34, -0.2],
      0.024,
      dark,
      8,
    );
    matt.rod([0.13 * s, 0.34, -0.2], [0.13 * s, 0.4, 0.26], 0.024, dark, 8);
    matt.rod([0.13 * s, 0.6, 0.2], [0.1 * s, 0.84, 0.62], 0.02, dark, 8);
    // Brake discs, foot rests and levers.
    fine.add(
      new T.CylinderGeometry(r * 0.46, r * 0.46, 0.008, 24),
      0xaab3b8,
      [0.09 * s, hub, -axle],
      [0, 0, Math.PI / 2],
    );
    matt.box(0.095 * s, hub + 0.1, -axle + 0.12, 0.045, 0.1, 0.08, 0xb3261e);
    fine.rod(
      [0.13 * s, 0.4, cruiser ? -0.3 : 0.3],
      [0.29 * s, 0.4, cruiser ? -0.3 : 0.3],
      0.018,
      dark,
      6,
    );
  });
  // Engine with finned cylinders.
  const engine = (z: number, tilt: number) => {
    matt.add(
      new T.CylinderGeometry(0.105, 0.115, 0.3, 14),
      steel,
      [0, 0.58, z],
      [tilt, 0, 0],
    );
    for (let i = 0; i < 6; i++) {
      const k = (i - 2.2) * 0.045;
      matt.add(
        new T.CylinderGeometry(0.135, 0.135, 0.014, 14),
        cruiser ? chrome : 0x4a5056,
        [0, 0.6 + Math.cos(tilt) * k, z + Math.sin(tilt) * k],
        [tilt, 0, 0],
      );
    }
  };
  matt.add(
    new RoundedBoxGeometry(0.27, 0.27, 0.46, 3, 0.09),
    0x3c4247,
    [0, 0.41, 0.02],
  );
  both((s) =>
    matt.add(
      new T.CylinderGeometry(0.105, 0.105, 0.05, 18),
      cruiser ? chrome : 0x565d63,
      [0.15 * s, 0.42, 0.06],
      [0, 0, Math.PI / 2],
    ),
  );
  if (cruiser) {
    engine(-0.1, -0.4);
    engine(0.12, 0.4);
  } else engine(-0.08, -0.5);
  // Chain and rear spring.
  matt.box(
    0.16,
    hub + 0.03,
    axle / 2 + 0.08,
    0.012,
    0.03,
    axle - 0.2,
    0x2a2e32,
  );
  both((s) =>
    fine.rod(
      cruiser ? [0.16 * s, 0.78, 0.5] : [0.02 * s, 0.72, 0.22],
      cruiser ? [0.16 * s, hub + 0.02, axle - 0.08] : [0.02 * s, 0.46, 0.36],
      0.028,
      chrome,
      10,
    ),
  );
  if (cruiser) {
    // Teardrop tank, deep mudguards, a sprung saddle and long pipes.
    skin.skin(
      pod([
        [-0.46, 0.93, 0.05, 0.04],
        [-0.3, 0.92, 0.12, 0.155],
        [-0.12, 0.9, 0.115, 0.16],
        [0.12, 0.84, 0.05, 0.05],
      ]),
      paint,
    );
    fine.box(0, 1.03, -0.24, 0.07, 0.012, 0.16, chrome);
    for (const [z, a, b] of [
      [-axle, 0.75, 2.85],
      [axle, 0.2, 2.9],
    ]) {
      const guard = Array.from({ length: 15 }, (_, i) => {
        const t = a + ((b - a) * i) / 14,
          q = r + 0.05;
        return [-1, -0.8, 0, 0.8, 1].map(
          (u) =>
            new T.Vector3(
              u * 0.12,
              hub +
                Math.sin(t) * (q - (Math.abs(u) === 1 ? 0.07 : 0.012 * u * u)),
              z - Math.cos(t) * (q - (Math.abs(u) === 1 ? 0.07 : 0)),
            ),
        );
      });
      skin.skin(guard, paint);
    }
    matt.skin(
      pod([
        [0.02, 0.84, 0.04, 0.09],
        [0.22, 0.81, 0.06, 0.17],
        [0.4, 0.86, 0.075, 0.18],
        [0.52, 0.93, 0.05, 0.15],
      ]),
      leather,
    );
    matt.skin(
      pod([
        [0.5, 0.9, 0.04, 0.12],
        [0.68, 0.89, 0.045, 0.13],
        [0.86, 0.87, 0.02, 0.1],
      ]),
      leather,
    );
    both((s) => {
      matt.add(new RoundedBoxGeometry(0.13, 0.25, 0.4, 3, 0.05), leather, [
        0.23 * s,
        0.63,
        0.66,
      ]);
      fine.box(0.3 * s, 0.63, 0.6, 0.006, 0.2, 0.03, chrome);
      fine.rod([0.16 * s, 0.5, -0.14], [0.2 * s, 0.3, 0.02], 0.028, chrome, 10);
      fine.rod([0.2 * s, 0.3, 0.02], [0.22 * s, 0.31, 1.0], 0.036, chrome, 12);
      // High, swept handlebars.
      fine.rod([0.05 * s, 1.03, -0.45], [0.22 * s, 1.2, -0.42], 0.013, chrome);
      fine.rod([0.22 * s, 1.2, -0.42], [0.42 * s, 1.17, -0.24], 0.013, chrome);
      matt.rod([0.34 * s, 1.18, -0.31], [0.43 * s, 1.168, -0.23], 0.019, dark);
    });
    fine.add(new T.SphereGeometry(0.115, 16, 12), chrome, [0, 0.95, -0.6]);
    lamps.add(
      new T.CircleGeometry(0.1, 20),
      white,
      [0, 0.95, -0.715],
      [Math.PI, 0, 0],
    );
    fine.add(new T.TorusGeometry(0.1, 0.014, 8, 22), chrome, [0, 0.95, -0.708]);
    // Low windscreen.
    glass.skin(
      Array.from({ length: 7 }, (_, i) =>
        Array.from({ length: 7 }, (_, j) => {
          const u = j / 3 - 1,
            v = i / 6;
          return new T.Vector3(
            u * 0.23 * (1 - 0.3 * v * v),
            1.05 + v * 0.36 * (1 - 0.18 * u * u),
            -0.6 + v * 0.14 + 0.1 * u * u,
          );
        }),
      ),
      0xbfd6e2,
    );
    lamps.box(0, 0.74, 1.13, 0.13, 0.08, 0.03, 0xff3122);
    stops.box(0, 0.74, 1.15, 0.14, 0.09, 0.02, 0xff6a52);
  } else {
    // Sharp nose, side fairings with vents, a humped tank and a high tail.
    skin.skin(
      pod(
        [
          [-0.86, 0.86, 0.02, 0.03],
          [-0.74, 0.91, 0.1, 0.14],
          [-0.56, 0.95, 0.15, 0.19],
          [-0.36, 0.97, 0.11, 0.17],
        ],
        20,
      ),
      paint,
    );
    skin.skin(
      pod([
        [-0.4, 0.93, 0.08, 0.1],
        [-0.22, 0.96, 0.14, 0.165],
        [0.0, 0.92, 0.13, 0.15],
        [0.16, 0.85, 0.05, 0.07],
      ]),
      paint,
    );
    matt.skin(
      pod([
        [0.08, 0.84, 0.04, 0.08],
        [0.28, 0.84, 0.05, 0.14],
        [0.44, 0.88, 0.045, 0.13],
        [0.52, 0.92, 0.02, 0.09],
      ]),
      leather,
    );
    skin.skin(
      pod([
        [0.4, 0.89, 0.05, 0.12],
        [0.62, 0.98, 0.06, 0.11],
        [0.82, 1.03, 0.04, 0.07],
        [0.96, 1.05, 0.015, 0.035],
      ]),
      paint,
    );
    both((s) => {
      const plate = (points: [number, number, number][][], color: number) =>
        skin.skin(
          points.map((row) =>
            row.map(([x, y, z]) => new T.Vector3(x * s, y, z)),
          ),
          color,
        );
      // Outer fairing, wide at the front and tucked in at the back.
      plate(
        [
          [
            [0.17, 0.98, -0.56],
            [0.23, 0.78, -0.5],
            [0.24, 0.56, -0.36],
            [0.17, 0.36, -0.22],
          ],
          [
            [0.19, 0.98, -0.4],
            [0.25, 0.76, -0.32],
            [0.25, 0.52, -0.18],
            [0.17, 0.31, -0.02],
          ],
          [
            [0.17, 0.92, -0.24],
            [0.235, 0.72, -0.12],
            [0.235, 0.49, 0.04],
            [0.16, 0.3, 0.2],
          ],
          [
            [0.14, 0.86, -0.12],
            [0.2, 0.66, 0.04],
            [0.2, 0.47, 0.2],
            [0.14, 0.32, 0.36],
          ],
        ],
        paint,
      );
      for (let i = 0; i < 3; i++)
        matt.box(
          0.253 * s,
          0.72 - i * 0.075,
          -0.27 + i * 0.05,
          0.012,
          0.03,
          0.17,
          dark,
          0.45,
        );
      // Twin lamps like narrowed eyes.
      lamps.add(
        new T.SphereGeometry(1, 12, 8),
        white,
        [0.066 * s, 0.9, -0.785],
        [-0.5, s * -0.5, s * 0.35],
        [0.05, 0.017, 0.03],
      );
      fine.rod([0.09 * s, 0.99, -0.42], [0.3 * s, 0.98, -0.34], 0.016, dark);
      matt.rod(
        [0.22 * s, 0.985, -0.37],
        [0.33 * s, 0.977, -0.32],
        0.021,
        0x0f1113,
      );
      fine.rod([0.15 * s, 1.02, -0.6], [0.27 * s, 1.13, -0.56], 0.008, dark, 6);
      skin.add(new RoundedBoxGeometry(0.13, 0.07, 0.05, 2, 0.02), dark, [
        0.3 * s,
        1.14,
        -0.56,
      ]);
      fine.box(0.3 * s, 1.14, -0.532, 0.11, 0.055, 0.004, 0x9fb6c4);
    });
    // Front mudguard.
    skin.skin(
      Array.from({ length: 11 }, (_, i) => {
        const t = 0.7 + (i / 10) * 1.7,
          q = r + 0.035;
        return [-1, -0.7, 0, 0.7, 1].map(
          (u) =>
            new T.Vector3(
              u * 0.095,
              hub + Math.sin(t) * (q - (Math.abs(u) === 1 ? 0.06 : 0)),
              -axle - Math.cos(t) * (q - (Math.abs(u) === 1 ? 0.06 : 0)),
            ),
        );
      }),
      paint,
    );
    glass.skin(
      Array.from({ length: 7 }, (_, i) =>
        Array.from({ length: 7 }, (_, j) => {
          const u = j / 3 - 1,
            v = i / 6;
          return new T.Vector3(
            u * 0.16 * (1 - 0.35 * v),
            1.0 + 0.2 * v + 0.05 * (1 - u * u) * (1 - v),
            -0.7 + 0.28 * v + 0.12 * u * u,
          );
        }),
      ),
      0x23303a,
    );
    fine.rod([0.17, 0.42, 0.28], [0.24, 0.66, 0.86], 0.058, 0x5e666c, 14);
    fine.rod([0.24, 0.655, 0.85], [0.243, 0.67, 0.885], 0.045, 0x111315, 12);
    lamps.box(0, 1.03, 0.94, 0.12, 0.025, 0.03, 0xff3122);
    stops.box(0, 1.03, 0.96, 0.13, 0.035, 0.02, 0xff6a52);
    matt.box(0, 0.86, 0.92, 0.16, 0.1, 0.012, 0xe8ecea, 0.35);
  }
  [-1, 1].forEach((side, i) => {
    const spots: Point[] = cruiser
      ? [
          [0.2, 0.86, -0.56],
          [0.15, 0.74, 1.1],
        ]
      : [
          [0.2, 0.84, -0.6],
          [0.14, 0.9, 0.86],
        ];
    for (const [x, y, z] of spots) {
      matt.rod([side * (x - 0.1), y, z], [side * x, y, z], 0.01, dark, 6);
      const at: Point = [side * (x + 0.02), y, z];
      fine.add(
        new T.SphereGeometry(1, 10, 8),
        0xc9771a,
        at,
        [0, 0, 0],
        [0.04, 0.026, 0.03],
      );
      turns[i].add(
        new T.SphereGeometry(1, 10, 8),
        0xffb01f,
        at,
        [0, 0, 0],
        [0.045, 0.031, 0.035],
      );
    }
  });
  const body = new T.Group(),
    cabin = new T.Group();
  const hull = skin.finish(enamel());
  hull.castShadow = true;
  const frame = matt.finish(satin());
  frame.castShadow = true;
  const screen = glass.finish(pane());
  screen.renderOrder = 1;
  cabin.add(fine.finish(satin()));
  const stop = stops.finish(glow());
  stop.visible = false;
  const indicators = turns.map((m) => m.finish(glow()));
  for (const m of indicators) m.visible = false;
  body.add(
    hull,
    frame,
    screen,
    cabin,
    lamps.finish(glow()),
    stop,
    ...indicators,
  );
  return {
    body,
    cabin,
    beacons: [] as T.Mesh[],
    stop,
    indicators,
    panes: screen,
    rider: rider(cruiser) as T.Group | undefined,
  };
}

// A rider in leathers. Sits upright on the cruiser and crouches otherwise.
export function rider(cruiser: boolean) {
  const m = mesher(),
    root = new T.Group(),
    suit = cruiser ? 0x2b2622 : 0x20303f,
    legs = cruiser ? 0x35455c : 0x1c2833;
  root.name = "rider";
  const limb = (a: Point, b: Point, r: number, color: number) => {
    m.rod(a, b, r, color, 10);
    m.add(new T.SphereGeometry(r * 1.03, 10, 8), color, a);
    m.add(new T.SphereGeometry(r * 1.03, 10, 8), color, b);
  };
  const hip: Point = [0, 0.98, cruiser ? 0.28 : 0.32],
    neck: Point = cruiser ? [0, 1.52, 0.16] : [0, 1.42, -0.1],
    grip: Point = cruiser ? [0.39, 1.19, -0.26] : [0.28, 1.0, -0.34],
    foot: Point = cruiser ? [0.24, 0.4, -0.32] : [0.21, 0.43, 0.3],
    knee: Point = cruiser ? [0.26, 0.86, -0.18] : [0.23, 0.82, -0.12];
  m.add(
    new T.SphereGeometry(1, 12, 10),
    legs,
    hip,
    [0, 0, 0],
    [0.19, 0.13, 0.16],
  );
  const rings: [number, number, number][] = [
    [0, 0.17, 0.11],
    [0.35, 0.165, 0.115],
    [0.75, 0.21, 0.13],
    [1, 0.12, 0.09],
  ];
  const back = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12,
      w = flow(
        rings.map(([a, b]) => [a, b]),
        t,
      ),
      d = flow(
        rings.map(([a, , c]) => [a, c]),
        t,
      );
    return Array.from({ length: 13 }, (_, j) => {
      const a = (j / 12) * Math.PI * 2;
      return new T.Vector3(
        Math.sin(a) * w,
        hip[1] +
          (neck[1] - hip[1]) * t +
          (cruiser ? 0 : 0.05 * Math.sin(t * Math.PI)),
        hip[2] + (neck[2] - hip[2]) * t + Math.cos(a) * d,
      );
    });
  });
  m.skin(back, suit);
  for (const s of [-1, 1]) {
    const at = ([x, y, z]: Point): Point => [x * s, y, z];
    const shoulder: Point = [0.19 * s, neck[1] - 0.07, neck[2] + 0.02],
      elbow: Point = [
        0.33 * s,
        (neck[1] + grip[1]) / 2 - 0.09,
        (neck[2] + grip[2]) / 2 + 0.06,
      ];
    limb(shoulder, elbow, 0.062, suit);
    limb(elbow, at(grip), 0.05, suit);
    m.add(new T.SphereGeometry(0.055, 10, 8), dark, at(grip));
    limb([0.1 * s, hip[1] - 0.02, hip[2] - 0.02], at(knee), 0.09, legs);
    limb(at(knee), at(foot), 0.065, legs);
    m.add(new RoundedBoxGeometry(0.1, 0.1, 0.27, 2, 0.04), dark, [
      foot[0] * s,
      foot[1] - 0.02,
      foot[2] - 0.06,
    ]);
  }
  const y = neck[1] + 0.17,
    z = neck[2] - (cruiser ? 0 : 0.08);
  m.rod(neck, [0, y, z], 0.06, suit, 8);
  m.add(
    new T.SphereGeometry(1, 18, 14),
    cruiser ? 0x1d2023 : 0xeef1f2,
    [0, y, z],
    [0, 0, 0],
    [0.142, 0.155, 0.168],
  );
  m.add(
    new T.SphereGeometry(1, 16, 5, Math.PI * 1.5 - 1.15, 2.3, 1.12, 0.62),
    0x121c26,
    [0, y, z],
    [0, 0, 0],
    [0.146, 0.159, 0.173],
  );
  const mesh = m.finish(satin());
  mesh.castShadow = true;
  root.add(mesh);
  root.visible = false;
  return root;
}
