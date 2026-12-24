// Vehicles of the base: tank, jeep and helicopter. All point north and stand
// on y = 0. Moving parts are separate groups.
import * as T from "three";
import { mesher, satin } from "./bodywork";

const { PI } = Math;
const olive = 0x4d5638,
  deep = 0x343b27,
  dark = 0x1b1e1c,
  steel = 0x7d837c,
  sand = 0x6b6a4a;
export type Machine = {
  root: T.Group;
  body: T.Group;
  // The part that aims, or the main rotor.
  top: T.Group;
  // Whoever steers an open boat.
  rider?: T.Object3D;
  tail?: T.Group;
  wheels: T.Object3D[];
  muzzle?: T.Object3D;
};
export function shell(parent: T.Object3D, m: ReturnType<typeof mesher>) {
  const mesh = m.finish(satin());
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
// A soft dark patch under a vehicle.
export function patch(w: number, d: number) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      color: 0x0a1210,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
  mesh.position.y = 0.045;
  return mesh;
}
export function tank(): Machine {
  const root = new T.Group(),
    body = new T.Group(),
    top = new T.Group();
  root.add(patch(3.7, 6.7), body);
  const hull = mesher();
  // The hull with a sloped front.
  hull.box(0, 0.98, 0.35, 2.1, 0.66, 5.1, olive);
  hull.box(0, 1.28, -2.35, 2.1, 0.06, 1.35, olive, -0.42);
  hull.box(0, 0.86, -2.62, 2.1, 0.7, 0.9, deep, 0.5);
  hull.box(0, 1.38, 0.8, 3.2, 0.16, 4.3, olive);
  for (const s of [-1, 1]) {
    const x = s * 1.36;
    // Side skirts, tracks and road wheels.
    hull.box(s * 1.67, 1.03, 0.1, 0.05, 0.62, 5.2, deep);
    for (let i = 0; i < 4; i++)
      hull.box(s * 1.7, 1.03, -1.9 + i * 1.33, 0.03, 0.54, 1.22, olive);
    hull.box(x, 0.09, 0, 0.56, 0.14, 4.3, dark);
    hull.box(x, 1.16, 0, 0.56, 0.12, 5.2, dark);
    hull.box(x, 0.42, -2.55, 0.56, 0.14, 1.12, dark, 0.86);
    hull.box(x, 0.42, 2.55, 0.56, 0.14, 1.12, dark, -0.86);
    for (let i = 0; i < 6; i++)
      hull.add(
        new T.CylinderGeometry(0.34, 0.34, 0.42, 18),
        i % 2 ? sand : deep,
        [x, 0.44, -1.9 + i * 0.76],
        [0, 0, PI / 2],
      );
    for (const z of [-2.62, 2.62])
      hull.add(
        new T.CylinderGeometry(0.3, 0.3, 0.44, 14),
        steel,
        [x, 0.8, z],
        [0, 0, PI / 2],
      );
    hull.box(s * 1.05, 1.42, -2.35, 0.34, 0.18, 0.16, dark);
    hull.rod([s * 1.3, 1.62, 2.4], [s * 1.3, 1.62, 3.05], 0.13, dark);
    // Stowage boxes.
    hull.box(s * 1.33, 1.58, 1.5, 0.5, 0.26, 1.5, deep);
  }
  hull.box(0, 1.5, 2.3, 1.7, 0.12, 1.2, dark);
  for (let i = 0; i < 7; i++)
    hull.box(0, 1.57, 1.82 + i * 0.16, 1.6, 0.03, 0.06, steel);
  shell(body, hull);
  body.add(top);
  top.position.set(0, 1.48, -0.2);
  const turret = mesher();
  turret.add(new T.CylinderGeometry(1.02, 1.12, 0.16, 26), dark, [0, 0.04, 0]);
  // Angled plates give the turret its wedge.
  turret.add(
    new T.CylinderGeometry(1, 1.28, 0.6, 6, 1),
    olive,
    [0, 0.4, 0.15],
    [0, PI / 6, 0],
    [1.02, 1, 1.35],
  );
  turret.box(0, 0.42, 1.75, 1.7, 0.5, 0.8, deep);
  turret.box(0, 0.4, -1.3, 0.7, 0.44, 0.6, olive);
  turret.rod([0, 0.42, -1.5], [0, 0.42, -4.3], 0.095, olive);
  turret.rod([0, 0.42, -2.7], [0, 0.42, -3.3], 0.15, deep);
  turret.rod([0, 0.42, -4.3], [0, 0.42, -4.55], 0.13, dark);
  turret.add(
    new T.CylinderGeometry(0.3, 0.32, 0.12, 18),
    deep,
    [0.42, 0.76, 0.2],
  );
  turret.add(
    new T.CylinderGeometry(0.26, 0.28, 0.1, 18),
    deep,
    [-0.45, 0.75, 0.3],
  );
  turret.box(-0.5, 0.86, -0.35, 0.24, 0.26, 0.24, dark);
  turret.rod([0.42, 0.98, 0.2], [0.42, 1.02, -0.85], 0.025, dark);
  turret.box(0.42, 0.96, 0.05, 0.1, 0.14, 0.36, dark);
  turret.rod([-0.7, 0.6, 1.9], [-0.75, 2.5, 2.05], 0.012, dark);
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      turret.rod(
        [s * (1.02 + i * 0.02), 0.5, -0.5 + i * 0.2],
        [s * (1.24 + i * 0.02), 0.6, -0.68 + i * 0.2],
        0.05,
        dark,
      );
  shell(top, turret);
  const muzzle = new T.Object3D();
  muzzle.position.set(0, 0.42, -4.7);
  top.add(muzzle);
  return { root, body, top, wheels: [], muzzle };
}
export function jeep(): Machine {
  const root = new T.Group(),
    body = new T.Group(),
    top = new T.Group();
  root.add(patch(2.6, 5.2), body);
  body.add(top);
  const m = mesher();
  m.box(0, 0.78, 0.1, 1.86, 0.44, 4.3, olive);
  m.box(0, 1.08, -1.42, 1.66, 0.26, 1.35, olive);
  m.box(0, 1.23, -1.4, 1.2, 0.05, 1.1, deep);
  // Upright windscreen, square cabin and canvas back.
  m.box(0, 1.5, -0.62, 1.7, 0.56, 0.06, 0x16211f, -0.16);
  m.box(0, 1.84, 0.7, 1.78, 0.08, 2.75, deep);
  m.box(0, 1.42, 1.4, 1.76, 0.8, 1.4, sand);
  for (const s of [-1, 1]) {
    m.box(s * 0.87, 1.5, -0.64, 0.07, 0.72, 0.08, olive, -0.16);
    m.box(s * 0.88, 1.5, 0.68, 0.06, 0.7, 0.08, olive);
    m.box(s * 0.88, 1.12, 0.05, 0.05, 0.26, 1.25, olive);
    m.box(s * 0.87, 1.5, 0.02, 0.02, 0.5, 1.2, 0x16211f);
    for (const z of [-1.46, 1.46])
      m.box(s * 0.95, 1.06, z, 0.3, 0.06, 1.08, deep);
    m.add(
      new T.CylinderGeometry(0.13, 0.13, 0.06, 16),
      0xe9ecdf,
      [s * 0.62, 0.98, -2.11],
      [PI / 2, 0, 0],
    );
    m.box(s * 1.08, 1.38, -0.55, 0.16, 0.2, 0.05, dark);
    m.box(s * 0.8, 0.86, 2.27, 0.14, 0.12, 0.03, 0xa32118);
  }
  for (let i = -3; i <= 3; i++)
    m.box(i * 0.11, 0.98, -2.1, 0.05, 0.3, 0.04, dark);
  m.box(0, 0.6, -2.24, 1.9, 0.18, 0.16, dark);
  m.box(0, 0.6, 2.28, 1.9, 0.18, 0.14, dark);
  m.add(
    new T.CylinderGeometry(0.37, 0.37, 0.24, 18),
    dark,
    [0.3, 1.28, 2.26],
    [PI / 2, 0, 0],
  );
  m.box(-0.62, 1.24, 2.2, 0.34, 0.46, 0.18, deep);
  m.rod([-0.86, 1.3, -1], [-0.9, 2.7, -0.9], 0.01, dark);
  shell(body, m);
  const wheels: T.Object3D[] = [];
  for (const z of [-1.46, 1.46])
    for (const s of [-1, 1]) {
      const w = mesher();
      w.add(
        new T.CylinderGeometry(0.42, 0.42, 0.27, 20),
        0x141615,
        [0, 0, 0],
        [0, 0, PI / 2],
      );
      w.add(
        new T.CylinderGeometry(0.2, 0.2, 0.29, 12),
        sand,
        [0, 0, 0],
        [0, 0, PI / 2],
      );
      const g = new T.Group();
      shell(g, w);
      g.position.set(s * 0.88, 0.42, z);
      root.add(g);
      wheels.push(g);
    }
  return { root, body, top, wheels };
}
// The heavy van of a special unit: a square armoured box on four wheels.
export function van(): Machine {
  const root = new T.Group(),
    body = new T.Group(),
    top = new T.Group();
  root.add(patch(2.7, 5.5), body);
  body.add(top);
  const m = mesher(),
    coat = 0x18243c,
    trim = 0x0f1724,
    pane = 0x0c1418;
  m.box(0, 0.86, 0, 2.02, 0.5, 4.86, coat);
  // Box at the back, sloped cab in front.
  m.box(0, 1.72, 0.72, 2.02, 1.3, 3.38, coat);
  m.box(0, 1.62, -1.32, 1.94, 1.06, 0.9, coat, -0.2);
  m.box(0, 1.24, -1.98, 1.94, 0.3, 0.96, coat, 0.12);
  m.box(0, 1.84, -1.64, 1.66, 0.52, 0.05, pane, -0.42);
  m.box(0, 2.4, 0.72, 1.9, 0.06, 3.2, trim);
  m.box(0, 2.45, 1.5, 0.9, 0.08, 0.9, trim);
  for (const s of [-1, 1]) {
    m.box(s * 1.0, 1.84, -1.12, 0.05, 0.46, 0.62, pane);
    // Slits for the people inside, rails and a white band.
    for (const z of [0, 0.86, 1.72])
      m.box(s * 1.02, 1.96, z, 0.02, 0.16, 0.46, pane);
    m.box(s * 1.02, 1.3, 0.72, 0.02, 0.18, 3.36, 0xe9edf0);
    m.box(s * 1.08, 0.58, 0.2, 0.16, 0.06, 2.3, trim);
    m.box(s * 1.12, 1.7, -1.62, 0.16, 0.26, 0.06, trim);
    m.add(
      new T.CylinderGeometry(0.12, 0.12, 0.06, 16),
      0xf4f2df,
      [s * 0.72, 1.02, -2.45],
      [PI / 2, 0, 0],
    );
    m.box(s * 0.84, 1.02, 2.44, 0.16, 0.18, 0.03, 0xa32118);
    m.box(s * 0.5, 1.7, 2.43, 0.92, 1.14, 0.03, trim);
  }
  // Bull bar.
  for (const y of [0.62, 0.9, 1.14]) m.box(0, y, -2.62, 1.7, 0.07, 0.07, steel);
  for (const s of [-0.7, 0.7]) m.box(s, 0.88, -2.6, 0.08, 0.7, 0.08, steel);
  shell(body, m);
  for (const [i, color] of [0x2f62ff, 0xff3324].entries()) {
    const lamp = new T.Mesh(
      new T.BoxGeometry(0.5, 0.13, 0.24),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
    );
    lamp.position.set(i ? 0.42 : -0.42, 2.48, -0.7);
    top.add(lamp);
  }
  const wheels: T.Object3D[] = [];
  for (const z of [-1.5, 1.5])
    for (const s of [-1, 1]) {
      const w = mesher();
      for (const [r, wide, color] of [
        [0.44, 0.28, 0x141615],
        [0.22, 0.3, 0x2c333c],
      ])
        w.add(
          new T.CylinderGeometry(r, r, wide, 20),
          color,
          [0, 0, 0],
          [0, 0, PI / 2],
        );
      const g = new T.Group();
      shell(g, w);
      g.position.set(s * 0.92, 0.44, z);
      root.add(g);
      wheels.push(g);
    }
  return { root, body, top, wheels };
}
export function helicopter(police = false): Machine {
  const root = new T.Group(),
    body = new T.Group(),
    top = new T.Group(),
    tail = new T.Group();
  root.add(patch(3, 6), body);
  const coat = police ? 0x1c3f7a : olive,
    trim = police ? 0xf2f4f5 : deep,
    pane = 0x10202a,
    m = mesher();
  // An egg of glass in front, a box behind and a thin tail.
  m.add(
    new T.SphereGeometry(1, 26, 18),
    pane,
    [0, 1.42, -1.25],
    [0.12, 0, 0],
    [0.98, 0.95, 1.5],
  );
  m.add(
    new T.SphereGeometry(1, 26, 18),
    coat,
    [0, 1.22, -0.9],
    [0, 0, 0],
    [1.03, 0.78, 1.72],
  );
  m.add(
    new T.SphereGeometry(1, 26, 18),
    coat,
    [0, 1.6, 0.55],
    [0, 0, 0],
    [1.02, 1.02, 1.85],
  );
  m.add(
    new T.CylinderGeometry(0.2, 0.52, 4.4, 18),
    coat,
    [0, 1.92, 4.1],
    [PI / 2 - 0.05, 0, 0],
  );
  m.add(new T.CylinderGeometry(0.34, 0.42, 0.62, 16), trim, [0, 2.63, 0.25]);
  m.box(0, 2.45, 0.7, 0.86, 0.42, 1.7, trim);
  m.box(0, 2.62, 6.15, 0.09, 1.5, 0.7, coat, -0.5);
  m.box(0, 2.05, 5.6, 1.9, 0.06, 0.42, trim);
  for (const s of [-1, 1]) {
    // Doors, skids and lights.
    m.box(s * 0.97, 1.55, 0.25, 0.06, 0.98, 1.05, trim);
    m.box(s * 1, 1.78, 0.22, 0.03, 0.44, 0.8, pane);
    m.rod([s * 1.12, 0.08, -2], [s * 1.12, 0.08, 1.9], 0.055, dark);
    m.rod([s * 1.12, 0.08, -2], [s * 1.1, 0.26, -2.35], 0.05, dark);
    for (const z of [-1, 0.95])
      m.rod([s * 0.62, 0.75, z], [s * 1.12, 0.1, z], 0.045, dark);
    m.box(s * 0.35, 2.5, 1.62, 0.2, 0.2, 0.3, dark);
    if (!police) {
      m.rod([s * 0.9, 1.02, -0.2], [s * 1.5, 1.02, -0.2], 0.06, dark);
      m.rod([s * 1.45, 0.96, -1.2], [s * 1.45, 0.96, 0.5], 0.19, deep);
      m.rod([s * 1.45, 0.96, -1.65], [s * 1.45, 0.96, -1.2], 0.05, dark);
    }
  }
  shell(body, m);
  const lamp = new T.Mesh(
    new T.SphereGeometry(0.11, 10, 8),
    new T.MeshBasicMaterial({ color: police ? 0xff3b2f : 0x7dff9a }),
  );
  lamp.position.set(0, 0.42, -0.6);
  body.add(lamp);
  const r = mesher();
  r.add(new T.CylinderGeometry(0.1, 0.1, 0.5, 10), dark, [0, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    r.add(
      new T.BoxGeometry(4.9, 0.035, 0.27).translate(2.5, 0.2, 0),
      0x24282a,
      [0, 0, 0],
      [0, a, 0],
    );
    r.add(
      new T.BoxGeometry(0.3, 0.04, 0.28).translate(4.75, 0.2, 0),
      0xd9b23a,
      [0, 0, 0],
      [0, a, 0],
    );
  }
  shell(top, r);
  top.position.set(0, 2.95, 0.25);
  // The turning blades blur into a disc.
  const blur = new T.Mesh(
    new T.CircleGeometry(4.95, 40).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      color: 0x20262a,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  blur.position.y = 0.22;
  blur.name = "blur";
  top.add(blur);
  body.add(top);
  const t = mesher();
  for (let i = 0; i < 2; i++)
    t.add(
      new T.BoxGeometry(0.03, 1.5, 0.13),
      dark,
      [0, 0, 0],
      [(i * PI) / 2, 0, 0],
    );
  shell(tail, t);
  tail.position.set(0.16, 2.62, 6.2);
  body.add(tail);
  return { root, body, top, tail, wheels: [] };
}
