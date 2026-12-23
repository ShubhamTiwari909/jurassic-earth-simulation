import * as T from "three";
import type { Rig } from "./avatar";
import { enamel, glow, mesher, satin } from "./bodywork";
import {
  bikePark,
  Bmx,
  hoops,
  Jetpack,
  ramps,
  skyClub,
  Skydive,
  target,
} from "./sports";

const { PI, sin, cos, min, max } = Math;
type P3 = [number, number, number];
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const about = new T.Quaternion().setFromAxisAngle(vec(0, 1, 0), PI);
const ease = (t: number) => {
  t = min(1, max(0, t));
  return t * t * (3 - 2 * t);
};
const radius = 0.255,
  wheelbase = 0.94;
// Places on the bike, which points north.
const bars: P3 = [0, 0.97, -0.3],
  hub: P3 = [0, 0.33, 0.06],
  crank = 0.165;

// A 20 inch freestyle bike.
export function bmx(paint: number) {
  const root = new T.Group(),
    frame = mesher(),
    dark = 0x1b1e21,
    steel = 0xaab2b8,
    r = 0.019;
  const seat: P3 = [0, 0.62, 0.24],
    neck: P3 = [0, 0.66, -0.29],
    rear: P3 = [0, radius, wheelbase / 2],
    front: P3 = [0, radius, -wheelbase / 2];
  frame.rod(seat, neck, r, paint);
  frame.rod(hub, neck, r * 1.25, paint);
  frame.rod(hub, seat, r, paint);
  for (const s of [-0.055, 0.055]) {
    frame.rod([s, hub[1], hub[2]], [s, rear[1], rear[2]], 0.011, paint);
    frame.rod([s, 0.6, 0.23], [s, rear[1], rear[2]], 0.01, paint);
    // Pegs on the back axle.
    frame.rod(
      [s * 1.2, rear[1], rear[2]],
      [s * 3, rear[1], rear[2]],
      0.019,
      steel,
    );
  }
  frame.box(0, 0.7, 0.25, 0.1, 0.045, 0.23, dark, 0.12);
  frame.rod(seat, [0, 0.69, 0.25], 0.013, steel);
  frame.add(
    new T.CylinderGeometry(0.075, 0.075, 0.008, 18),
    steel,
    [0.03, hub[1], hub[2]],
    [0, 0, PI / 2],
  );
  frame.rod(
    [0.03, hub[1] + 0.07, hub[2]],
    [0.03, rear[1] + 0.03, rear[2]],
    0.005,
    dark,
    4,
  );
  frame.rod(
    [0.03, hub[1] - 0.07, hub[2]],
    [0.03, rear[1] - 0.03, rear[2]],
    0.005,
    dark,
    4,
  );
  root.add(frame.finish(enamel()));
  // Fork and bars turn about the head tube.
  const steer = new T.Group(),
    f = mesher();
  steer.position.set(0, 0, -0.32);
  const at = (p: P3): P3 => [p[0], p[1], p[2] + 0.32];
  f.rod(at([0, 0.53, -0.33]), at([0, 0.74, -0.27]), 0.022, dark);
  for (const s of [-0.06, 0.06]) {
    f.rod(at([s, 0.55, -0.335]), at([s, front[1], front[2]]), 0.014, paint);
    f.rod(at([s * 0.7, 0.75, -0.29]), at([s * 3.4, 0.95, -0.3]), 0.011, steel);
    f.rod(
      at([s * 3.4, 0.95, -0.3]),
      at([s * 5.6, bars[1], -0.27]),
      0.011,
      steel,
    );
    f.rod(at([s * 4, 0.955, -0.29]), at([s * 5.9, 0.973, -0.265]), 0.018, dark);
  }
  f.rod(at([-0.17, 0.9, -0.3]), at([0.17, 0.9, -0.3]), 0.009, steel);
  f.box(0, 0.86, 0.01, 0.17, 0.1, 0.012, 0xf4f1e6);
  steer.add(f.finish(enamel()));
  root.add(steer);
  const wheel = () => {
    const w = mesher();
    w.add(
      new T.TorusGeometry(radius - 0.026, 0.027, 8, 26),
      dark,
      [0, 0, 0],
      [0, PI / 2, 0],
    );
    w.add(
      new T.TorusGeometry(radius - 0.056, 0.011, 6, 24),
      0xe9ecee,
      [0, 0, 0],
      [0, PI / 2, 0],
    );
    w.rod([-0.05, 0, 0], [0.05, 0, 0], 0.022, steel);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2,
        k = (i % 2 ? 1 : -1) * 0.028;
      w.rod([k, 0, 0], [0, sin(a) * 0.195, cos(a) * 0.195], 0.0022, steel, 3);
    }
    return w.finish(satin());
  };
  const back = wheel(),
    fore = wheel();
  back.position.set(...rear);
  fore.position.set(0, front[1], front[2] + 0.32);
  root.add(back);
  steer.add(fore);
  const cranks = new T.Group(),
    k = mesher(),
    pedals = [new T.Group(), new T.Group()];
  for (const [i, s] of [-1, 1].entries()) {
    k.rod([s * 0.06, 0, 0], [s * 0.075, 0, s * crank], 0.012, steel);
    const p = mesher();
    p.box(s * 0.05, 0, 0, 0.1, 0.02, 0.095, dark);
    pedals[i].position.set(s * 0.08, 0, s * crank);
    pedals[i].add(p.finish(satin()));
    cranks.add(pedals[i]);
  }
  k.rod([-0.07, 0, 0], [0.07, 0, 0], 0.02, steel);
  cranks.add(k.finish(satin()));
  cranks.position.set(...hub);
  root.add(cranks);
  root.traverse((o) => (o.castShadow = true));
  return {
    root,
    pedals,
    turn(roll: number, crank: number, angle: number) {
      back.rotation.x = fore.rotation.x = -roll;
      cranks.rotation.x = -crank;
      for (const p of pedals) p.rotation.x = crank;
      steer.rotation.y = angle;
    },
  };
}

export function pack() {
  const root = new T.Group(),
    m = mesher(),
    shell = 0xd9502e,
    dark = 0x23282d,
    metal = 0xb6bec4;
  for (const s of [-1, 1]) {
    const x = s * 0.155;
    m.add(new T.CylinderGeometry(0.098, 0.098, 0.46, 16), shell, [x, 0, 0]);
    m.add(new T.SphereGeometry(0.098, 16, 8, 0, PI * 2, 0, PI / 2), 0xf2efe6, [
      x,
      0.23,
      0,
    ]);
    m.add(new T.CylinderGeometry(0.1, 0.1, 0.05, 16), 0xf2efe6, [x, 0.06, 0]);
    m.add(new T.CylinderGeometry(0.04, 0.085, 0.15, 14, 1, true), metal, [
      x,
      -0.31,
      0,
    ]);
    // Arms with the controls.
    m.rod([s * 0.24, -0.08, 0.02], [s * 0.31, -0.1, 0.36], 0.014, metal);
    m.rod([s * 0.31, -0.13, 0.37], [s * 0.31, 0, 0.35], 0.018, dark);
    m.rod([s * 0.13, 0.2, 0.08], [s * 0.15, 0.27, 0.2], 0.018, dark);
  }
  m.box(0, 0, 0.05, 0.25, 0.42, 0.1, dark);
  m.box(0, 0.13, -0.03, 0.16, 0.12, 0.12, metal);
  m.box(0, -0.12, 0.17, 0.4, 0.05, 0.02, dark);
  const body = m.finish(enamel());
  body.castShadow = true;
  root.add(body);
  const cone = new T.ConeGeometry(0.075, 1, 12, 1, true);
  cone.translate(0, -0.5, 0);
  cone.rotateZ(PI);
  const flames = [0xffd27a, 0xff7a2a].map((color, i) => {
    const f = new T.InstancedMesh(
      cone,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: i ? 0.45 : 0.9,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      2,
    );
    f.frustumCulled = false;
    root.add(f);
    return f;
  });
  const o = new T.Object3D();
  return {
    root,
    burn(power: number, t: number) {
      flames.forEach((f, i) => {
        f.visible = power > 0;
        for (const j of [0, 1]) {
          const long =
            (i ? 0.75 : 0.42) * power * (1 + 0.16 * sin(t * 61 + j * 2 + i));
          o.position.set(j ? 0.155 : -0.155, -0.37, 0);
          o.scale.set(i ? 1.15 : 0.7, -long, i ? 1.15 : 0.7);
          o.updateMatrix();
          f.setMatrixAt(j, o.matrix);
        }
        f.instanceMatrix.needsUpdate = true;
      });
    },
  };
}

// A ram-air canopy of nine cells, its lines and the two brake handles.
export function parachute() {
  const root = new T.Group(),
    cells = 18,
    rows = 7,
    count = (cells + 1) * (rows + 1) * 2,
    spots = new Float32Array(count * 3),
    inks = new Float32Array(count * 3),
    faces: number[] = [],
    geo = new T.BufferGeometry(),
    ink = new T.Color(),
    paints = [0xe4572e, 0xf7b32b, 0xf4f1e8, 0x2f80c2, 0x243f73];
  const id = (i: number, j: number, k: number) =>
    k * (cells + 1) * (rows + 1) + i * (rows + 1) + j;
  for (let i = 0; i <= cells; i++)
    for (let j = 0; j <= rows; j++)
      for (const k of [0, 1]) {
        ink.setHex(
          paints[Math.abs(Math.floor((i - cells / 2) / 2 + 0.01)) % 5],
        );
        ink.toArray(inks, id(i, j, k) * 3);
        if (i < cells && j < rows) {
          const a = id(i, j, k),
            b = id(i + 1, j, k),
            c = id(i, j + 1, k),
            d = id(i + 1, j + 1, k);
          faces.push(...(k ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
        }
      }
  geo.setAttribute("position", new T.BufferAttribute(spots, 3));
  geo.setAttribute("color", new T.BufferAttribute(inks, 3));
  geo.setIndex(faces);
  const cloth = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.7,
      emissive: 0xffffff,
      emissiveIntensity: 0.05,
    }),
  );
  cloth.castShadow = true;
  cloth.frustumCulled = false;
  const wires = new T.BufferGeometry(),
    wire = new T.BufferAttribute(new Float32Array(20 * 6), 3);
  wires.setAttribute("position", wire);
  const lines = new T.LineSegments(
    wires,
    new T.LineBasicMaterial({ color: 0x39434a }),
  );
  lines.frustumCulled = false;
  root.add(cloth, lines);
  return {
    root,
    shape(open: number, brake: number, t: number) {
      const wide = 0.25 + 3.6 * open,
        deep = 0.4 + 2.1 * open,
        high = 1.5 + 4.6 * min(1, open * 1.4);
      for (let i = 0; i <= cells; i++) {
        const s = (i / cells) * 2 - 1,
          a = s * 0.92 * open,
          bulge = Math.abs(sin((s + 1) * cells * PI * 0.25)) * 0.07 * open;
        for (let j = 0; j <= rows; j++)
          for (const k of [0, 1]) {
            const c = j / rows,
              foil = k ? 0.34 * open * sin(PI * c ** 0.55) ** 0.8 : 0,
              flap = brake * max(0, c - 0.6) * 1.6,
              n = id(i, j, k) * 3,
              r = 1 + (foil + bulge * (k ? 1 : 0.3)) / 4,
              wave = (1 - open) * 0.25 * sin(t * 23 + i * 1.3 + j);
            spots[n] = (sin(a) * wide * r) / 0.86 + wave;
            spots[n + 1] = high - (1 - cos(a) * r) * wide - flap + wave;
            spots[n + 2] = (c - 0.38) * deep;
          }
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      let n = 0;
      for (let i = 0; i < 5; i++)
        for (const j of [0, 2, 4, rows]) {
          const m = id(Math.round((i / 4) * cells), j, 0) * 3;
          wire.setXYZ(
            n++,
            i < 2 ? -0.2 : i > 2 ? 0.2 : i % 2 ? 0.2 : -0.2,
            0,
            0,
          );
          wire.setXYZ(n++, spots[m], spots[m + 1], spots[m + 2]);
        }
      wire.needsUpdate = true;
    },
  };
}

function board(text: string, small: string, color: string, w: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 144;
  const g = c.getContext("2d")!;
  g.fillStyle = "#14232c";
  g.fillRect(0, 0, 512, 144);
  g.fillStyle = color;
  g.fillRect(0, 130, 512, 14);
  g.textAlign = "center";
  g.font = "bold 58px Arial";
  g.fillText(text, 256, 72, 480);
  g.fillStyle = "#e9f2f0";
  g.font = "27px Arial";
  g.fillText(small, 256, 112, 480);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(w, (w * 144) / 512),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
}
// Where the free bikes, the jetpack and the jump counter stand.
export const rack = { x: bikePark.x - 12, z: bikePark.z - 14.5 },
  stand = { x: skyClub.x + 21, z: skyClub.z - 9 },
  counter = { x: skyClub.x - 22, z: skyClub.z - 6 };
// Solid things on both squares, besides the ramps.
export const furniture = [
  { x: rack.x, z: rack.z - 0.9, w: 7, d: 0.5, h: 0.9 },
  { x: stand.x, z: stand.z - 1.5, w: 3.4, d: 0.5, h: 2.3 },
  { x: counter.x, z: counter.z - 1.6, w: 5, d: 1.2, h: 1.1 },
  { x: counter.x, z: counter.z - 3.6, w: 6, d: 0.3, h: 3.2 },
];
function scenery() {
  const root = new T.Group(),
    m = mesher(),
    shine = mesher(),
    ply = 0xc99a62,
    deck = 0x8d6237,
    side = 0x24424f,
    steel = 0xc3cbd0;
  const quad = (a: P3, b: P3, c: P3, d: P3, color: number) =>
    m.skin(
      [
        [vec(...a), vec(...b)],
        [vec(...d), vec(...c)],
      ],
      color,
    );
  for (const r of ramps) {
    const left = r.x - r.w / 2,
      right = r.x + r.w / 2,
      n = r.z - r.d / 2,
      s = r.z + r.d / 2,
      steps = r.curve ? 9 : 1;
    const h = (u: number) =>
      !r.dir ? r.h : r.h * (r.dir > 0 ? u : 1 - u) ** (r.curve ? 1.7 : 1);
    for (let i = 0; i < steps; i++) {
      const u = i / steps,
        v = (i + 1) / steps,
        a = left + r.w * u,
        b = left + r.w * v;
      quad(
        [a, h(u), n],
        [b, h(v), n],
        [b, h(v), s],
        [a, h(u), s],
        r.dir ? ply : deck,
      );
      for (const z of [n, s])
        quad([a, 0, z], [b, 0, z], [b, h(v), z], [a, h(u), z], side);
    }
    if (r.dir) {
      const lip = r.dir > 0 ? right : left;
      quad([lip, 0, n], [lip, 0, s], [lip, r.h, s], [lip, r.h, n], side);
      m.rod([lip, r.h, n], [lip, r.h, s], 0.035, steel);
      const foot = r.dir > 0 ? left : right;
      quad(
        [foot - 0.25 * r.dir, 0.012, n],
        [foot, 0.02, n],
        [foot, 0.02, s],
        [foot - 0.25 * r.dir, 0.012, s],
        steel,
      );
    }
    // Railings behind the starting decks.
    if (r.d > 20 && !r.dir) {
      const back = r.x > bikePark.x ? right : left;
      for (let z = n; z <= s; z += r.d / 8)
        m.rod([back, r.h, z], [back, r.h + 1, z], 0.03, 0xe0a52e);
      for (const y of [0.55, 1])
        m.rod([back, r.h + y, n], [back, r.h + y, s], 0.026, 0xe0a52e);
      quad([back, 0, n], [back, 0, s], [back, r.h, s], [back, r.h, n], side);
    }
  }
  const { x, z } = bikePark;
  for (const s of [-1, 1])
    shine.box(x, 0.016, z + s * 13, 50, 0.02, 0.12, 0x57f0d8);
  // Bike rack.
  m.rod(
    [rack.x - 3.4, 0.62, rack.z - 0.9],
    [rack.x + 3.4, 0.62, rack.z - 0.9],
    0.035,
    steel,
  );
  for (const u of [-3.4, 0, 3.4])
    m.rod(
      [rack.x + u, 0, rack.z - 0.9],
      [rack.x + u, 0.62, rack.z - 0.9],
      0.035,
      steel,
    );
  const sign = (b: T.Mesh, at: { x: number; z: number }, y: number) => {
    b.position.set(at.x, y, at.z);
    root.add(b);
  };
  sign(
    board("FREESTYLE PARK", "Free bikes · Ramps · Tricks", "#57f0d8", 5.6),
    { x: rack.x, z: rack.z - 1.2 },
    2.7,
  );
  for (const u of [-2.5, 2.5])
    m.rod(
      [rack.x + u, 0, rack.z - 1.25],
      [rack.x + u, 3.5, rack.z - 1.25],
      0.05,
      side,
    );
  // Jetpack stand.
  m.box(stand.x, 0.05, stand.z, 4.4, 0.1, 4.4, 0x3a444b);
  m.box(stand.x, 1.15, stand.z - 1.5, 3.4, 2.3, 0.3, side);
  for (const s of [-1, 1]) {
    shine.box(stand.x + s * 2.1, 0.11, stand.z, 0.08, 0.02, 4.3, 0xffb648);
    shine.box(stand.x, 0.11, stand.z + s * 2.1, 4.3, 0.02, 0.08, 0xffb648);
    m.box(stand.x + s * 0.85, 0.95, stand.z - 1.2, 0.5, 0.05, 0.35, steel);
  }
  sign(
    board("JETPACK", "Strap in and take off", "#ffb648", 3.4),
    { x: stand.x, z: stand.z - 1.5 },
    2.85,
  );
  // Jump counter with a painted back wall.
  m.box(counter.x, 0.55, counter.z - 1.6, 5, 1.1, 1.1, side);
  m.box(counter.x, 1.12, counter.z - 1.6, 5.2, 0.07, 1.3, deck);
  m.box(counter.x, 1.6, counter.z - 3.6, 6, 3.2, 0.3, 0xe8e2d2);
  m.box(counter.x, 3.3, counter.z - 2.4, 6.6, 0.14, 3.6, 0xe4572e);
  for (const s of [-1, 1])
    m.rod(
      [counter.x + s * 3, 0, counter.z - 0.8],
      [counter.x + s * 3, 3.25, counter.z - 0.8],
      0.05,
      steel,
    );
  const paint = [0xe4572e, 0xf7b32b, 0x2f80c2, 0x243f73];
  for (let i = -3; i <= 3; i++)
    m.box(
      counter.x + i * 0.72,
      1.75,
      counter.z - 3.38,
      0.42,
      0.72,
      0.24,
      paint[(i + 3) % 4],
    );
  sign(
    board("SKY CLUB", "Skydiving from 800 m", "#e4572e", 5),
    { x: counter.x, z: counter.z - 0.7 },
    3.95,
  );
  // Landing target.
  const ring = (r: number, y: number, color: number) =>
    m.add(new T.CylinderGeometry(r, r, 0.012, 56), color, [
      target.x,
      y,
      target.z,
    ]);
  ring(14, 0.012, 0x2f6fa8);
  ring(9, 0.02, 0xf3efe4);
  ring(5, 0.028, 0xe4572e);
  ring(2, 0.036, 0xf7c948);
  const solid = m.finish(satin());
  solid.castShadow = solid.receiveShadow = true;
  root.add(solid, shine.finish(glow()));
  // Bikes waiting in the rack and packs on their hooks.
  const fleet = new T.Group();
  root.add(fleet);
  [0xe4572e, 0x2f80c2, 0xf7b32b, 0x3f9a5c].forEach((c, i) => {
    const b = bmx(c);
    b.root.position.set(rack.x - 2.4 + i * 1.6, 0, rack.z);
    b.turn(0, 0.6 * i, 0.2);
    // Only the frame is large enough for a shadow that shows.
    b.root.traverse((o) => (o.castShadow = o.parent === b.root));
    fleet.add(b.root);
  });
  for (const s of [-1, 1]) {
    const p = pack();
    p.burn(0, 0);
    p.root.position.set(stand.x + s * 0.85, 1.42, stand.z - 1.2);
    root.add(p.root);
  }
  const mast = { x: target.x + 17, z: target.z + 12 };
  const sock = new T.Group(),
    k = mesher();
  k.rod([0, 0, 0], [0, 6, 0], 0.05, steel);
  for (let i = 0; i < 5; i++)
    k.add(
      new T.CylinderGeometry(
        0.34 - i * 0.045,
        0.3 - i * 0.045,
        0.5,
        14,
        1,
        true,
      ),
      i % 2 ? 0xf4f1e8 : 0xe4572e,
      [0.3 + i * 0.49, 5.8 - i * 0.09, 0],
      [0, 0, PI / 2 - 0.18],
    );
  sock.add(k.finish(satin()));
  sock.position.set(mast.x, 0, mast.z);
  root.add(sock);
  return { root, sock, fleet };
}

type Hands = [T.Vector3, T.Vector3];
export function sportsView() {
  const root = new T.Group(),
    grips: Hands = [vec(), vec()],
    elbow = vec(),
    spot = vec(),
    q = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, "YXZ"),
    held = vec(),
    m = new T.Matrix4();
  let fixed: ReturnType<typeof scenery> | undefined,
    bike: ReturnType<typeof bmx> | undefined,
    jet: ReturnType<typeof pack> | undefined,
    wing: ReturnType<typeof parachute> | undefined,
    rings: T.Mesh[] | undefined,
    steer = 0;
  // ---- Riding. Everything hangs on the frame of the bike.
  function place(b: Bmx, down?: boolean) {
    bike ??= bmx(0x7a3fb0);
    if (!bike.root.parent) root.add(bike.root);
    const yaw = b.heading + b.spin + b.twist,
      pitch = b.slope + b.flip;
    // Turn about a point near the pedals, not the ground.
    e.set(pitch, yaw, down ? 1.38 : -b.lean);
    q.setFromEuler(e);
    bike.root.quaternion.copy(q);
    const arm = b.flying ? 0.55 : 0;
    bike.root.position
      .set(b.x, b.y + arm + (down ? 0.09 : 0), b.z)
      .add(spot.set(0, -arm, 0).applyQuaternion(q));
    steer += (b.flying ? 0 : b.lean * -0.5 - steer) * 0.2;
    bike.turn(b.roll, b.crank, down ? 0.7 : steer);
    bike.root.updateMatrixWorld(true);
  }
  function ride(b: Bmx, a: Rig, body: T.Object3D, t: number) {
    place(b);
    const { root: frame, pedals } = bike!,
      tuck = b.flying ? ease(b.air / 0.25) : 0,
      push = b.effort,
      bob = push * sin(b.crank * 2) * 0.03;
    body.quaternion.copy(frame.quaternion).multiply(about);
    body.position
      .set(
        push * sin(b.crank) * 0.035,
        -0.08 - 0.16 * tuck + bob,
        0.2 + tuck * 0.06,
      )
      .applyMatrix4(frame.matrixWorld);
    a(0, 0, 0, false, t);
    a.set("Torso", 0.62 + 0.22 * tuck, 0, 0);
    a.set("Neck", -0.24, 0, 0);
    a.set("Head", -0.28 - 0.1 * tuck, 0, 0);
    body.updateMatrixWorld(true);
    // Somebody who looks north has the left hand in the west.
    for (const side of [0, 1] as const) {
      const s = side ? 1 : -1;
      grips[side]
        .set(s * 0.31, bars[1] + 0.045, -0.19)
        .applyMatrix4(frame.matrixWorld);
      a.hold(
        side,
        grips[side],
        elbow.set(s * 0.8, 0.1, 0.35).applyQuaternion(frame.quaternion),
      );
      held.set(s * 0.05, 0.1, 0.05).applyMatrix4(pedals[side].matrixWorld);
      a.stand(
        side,
        held,
        elbow.set(s * 0.25, 0.3, -1).applyQuaternion(frame.quaternion),
      );
      a.set("Foot" + (side ? "R" : "L"), -0.35 - 0.2 * tuck, 0, 0);
    }
  }
  // ---- The pack sits between the shoulder blades of whoever wears it.
  function wear(body: T.Object3D, power: number, t: number) {
    jet ??= pack();
    if (!jet.root.parent) root.add(jet.root);
    jet.root.visible = body.visible;
    if (!body.visible) return;
    body.updateMatrixWorld(true);
    // The body carries the scale of its scene, which is one.
    m.compose(spot.set(0, 1.18, -0.24), q.identity(), held.set(1, 1, 1));
    m.premultiply(body.matrixWorld);
    m.decompose(jet.root.position, jet.root.quaternion, jet.root.scale);
    jet.burn(power, t);
    jet.root.updateMatrixWorld(true);
  }
  function fly(j: Jetpack, a: Rig, body: T.Object3D, yaw: number, t: number) {
    const sway = sin(t * 2.3) * 0.03;
    body.rotation.set(j.lean, yaw + PI, j.side + sway * 0.4, "YXZ");
    body.position.y = j.y + sway;
    a(0, 0, 0, false, t);
    a.set("Torso", 0.04, 0, 0);
    a.set("Head", -0.3 * j.lean, 0, 0);
    for (const [s, k] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      const lag = sin(t * 2.7 + k) * 0.06;
      a.set("UpperLeg" + s, -0.16 + j.lean * 0.5 + lag - k * 0.08, 0, k * 0.05);
      a.set("LowerLeg" + s, 0.34 + 0.5 * max(0, j.lean) + lag, 0, 0);
      a.set("Foot" + s, 0.45, 0, 0);
    }
    body.updateMatrixWorld(true);
    wear(body, j.power, t);
    for (const side of [0, 1] as const) {
      // The pack looks the way the explorer looks, so its left is at +x.
      const s = side ? -1 : 1;
      grips[side]
        .set(s * 0.31, -0.05, 0.36)
        .applyMatrix4(jet!.root.matrixWorld);
      a.hold(
        side,
        grips[side],
        elbow.set(s * 0.9, -0.6, -0.5).applyQuaternion(body.quaternion),
      );
    }
  }
  function fall(d: Skydive, a: Rig, body: T.Object3D, t: number) {
    const open = d.canopy === undefined ? 0 : ease(d.canopy / 1.5),
      nose = max(0, d.dive),
      shake = sin(t * 19) * 0.012 * (1 - open),
      tilt = (1 - open) * (1.5 + 0.55 * nose) + open * 0.06,
      flare = d.canopy === undefined ? 0 : max(0, -d.dive);
    e.set(
      tilt + shake,
      d.heading + PI,
      d.bank * (1 - open * 0.3) + shake,
      "YXZ",
    );
    body.quaternion.setFromEuler(e);
    body.position.y = d.y + (1 - open) * 0.6;
    a(0, 0, 0, false, t);
    const arch = 1 - open;
    a.set("Torso", -0.2 * arch, 0, 0);
    a.set("Neck", -0.4 * arch, 0, 0);
    a.set("Head", -0.5 * arch, 0, 0);
    for (const [s, k] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      const wave = sin(t * 13 + k) * 0.04 * arch;
      a.set(
        "UpperArm" + s,
        -0.35 * arch + nose * 0.8,
        0,
        arch * k * (0.1 - 0.9 * nose) + wave,
      );
      a.set("LowerArm" + s, 0, -k * arch * (1.1 - 0.9 * nose), 0);
      a.set(
        "UpperLeg" + s,
        arch * (0.12 - 0.1 * nose) - open * (0.22 + 0.4 * flare),
        0,
        k * arch * (0.32 - 0.26 * nose),
      );
      a.set(
        "LowerLeg" + s,
        arch * (0.85 - 0.6 * nose) + open * 0.3 + wave,
        0,
        0,
      );
      a.set("Foot" + s, 0.5 * arch, 0, 0);
    }
    if (d.canopy === undefined) {
      if (wing) wing.root.visible = false;
      return;
    }
    wing ??= parachute();
    if (!wing.root.parent) root.add(wing.root);
    wing.root.visible = true;
    wing.root.position
      .set(0, 1.45, 0)
      .applyQuaternion(body.quaternion)
      .add(body.position);
    wing.root.rotation.set(
      -0.05 + d.dive * 0.12,
      d.heading,
      d.bank * 0.9,
      "YXZ",
    );
    wing.shape(
      ease(d.canopy / 1.3) * (1 + 0.06 * sin(min(PI, d.canopy * 2))),
      flare,
      t,
    );
    body.updateMatrixWorld(true);
    if (open > 0.6)
      for (const side of [0, 1] as const) {
        const s = side ? 1 : -1,
          pull = max(0, s * d.bank) * 0.6 + flare * 0.55;
        grips[side]
          .set(s * (0.25 + pull * 0.1), 0.62 - pull, -0.12)
          .applyQuaternion(wing.root.quaternion)
          .add(wing.root.position);
        a.hold(
          side,
          grips[side],
          elbow.set(s, -0.5, -0.2).applyQuaternion(wing.root.quaternion),
        );
      }
  }
  return {
    root,
    ride,
    place,
    wear,
    fly,
    fall,
    rest() {
      if (bike) bike.root.visible = false;
      if (jet) jet.root.visible = false;
      if (wing) wing.root.visible = false;
    },
    get bike() {
      return bike?.root;
    },
    // Scenery and rings. dive is the jump that is under way.
    update(
      scene: T.Scene | undefined,
      p: { x: number; z: number },
      t: number,
      dive?: Skydive,
    ) {
      root.visible = !!scene;
      if (!scene) return;
      if (root.parent !== scene) scene.add(root);
      const near = Math.hypot(p.x, p.z - 36) < 420;
      if (near && !fixed) root.add((fixed = scenery()).root);
      if (fixed) {
        fixed.root.visible = near;
        fixed.fleet.visible = Math.hypot(p.x - rack.x, p.z - rack.z) < 38;
        fixed.sock.rotation.y = 2.4 + 0.25 * sin(t * 0.7) + 0.08 * sin(t * 2.9);
      }
      if (dive && !rings) {
        const g = new T.TorusGeometry(1, 0.045, 10, 48);
        g.rotateX(PI / 2);
        rings = hoops.map((h) => {
          const r = new T.Mesh(
            g,
            new T.MeshBasicMaterial({ color: 0xffd45a, fog: false }),
          );
          r.position.set(h.x, h.y, h.z);
          r.scale.setScalar(h.r);
          root.add(r);
          return r;
        });
      }
      rings?.forEach((r, i) => {
        r.visible = !!dive && dive.canopy === undefined && i >= dive.next;
        const next = i === dive?.next;
        r.scale.setScalar(hoops[i].r * (next ? 1 + 0.03 * sin(t * 6) : 1));
        (r.material as T.MeshBasicMaterial).color.setHex(
          next ? 0xffd45a : 0x4fc3f7,
        );
      });
    },
    dispose() {
      root.removeFromParent();
      root.traverse((o) => {
        if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return;
        o.geometry.dispose();
        const mat = o.material as T.MeshBasicMaterial;
        if (mat.map instanceof T.CanvasTexture) mat.map.dispose();
        mat.dispose();
      });
    },
  };
}
