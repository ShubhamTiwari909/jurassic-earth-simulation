// What the living city adds to the picture: ramps, start lines of the races,
// burning crates, water from the hose and a speaker for street parties.
import * as T from "three";
import { shell } from "./army";
import { mesher } from "./bodywork";
import { sprints } from "./calls";
import type { Spot } from "./crosstown";
import { picture } from "./hood-view";
import * as big from "./ramps";
import { ramps } from "./ramps";

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export function ramp(long = big.long, wide = big.wide, high = big.high) {
  const g = new T.Group(),
    m = mesher(),
    side = new T.Shape([
      new T.Vector2(-long / 2, 0),
      new T.Vector2(long / 2, 0),
      new T.Vector2(long / 2, high - 0.09),
    ]),
    tilt = Math.atan2(high, long),
    deck = Math.hypot(high, long);
  // The lip points north.
  for (const s of [-1, 1])
    m.add(
      new T.ExtrudeGeometry(side, { depth: 0.1, bevelEnabled: false }),
      0x5b4630,
      [s * (wide / 2 - 0.08) + 0.05, 0, 0],
      [0, Math.PI / 2, 0],
    );
  const planks = 26;
  for (let i = 0; i < planks; i++) {
    const u = (i + 0.5) / planks,
      z = long / 2 - u * long;
    m.add(
      new T.BoxGeometry(wide, 0.09, deck / planks - 0.02),
      // Arrows of paint across the boards.
      [0x9a7448, 0x8c683f, 0xa57e52][(i * 7) % 3],
      [0, u * high - 0.045, z],
      [tilt, 0, 0],
    );
  }
  for (const [k, u] of [0.3, 0.55, 0.8].entries())
    for (const s of [-1, 1])
      m.add(
        new T.BoxGeometry(1.2, 0.02, 0.32),
        k === 2 ? 0xe8482f : 0xf4c430,
        [s * 0.52, u * high + 0.012, long / 2 - u * long],
        [tilt, s * 0.6, 0],
      );
  // Posts under the high end.
  for (const s of [-1, 0, 1])
    for (const u of [0.55, 0.96])
      m.box(
        s * (wide / 2 - 0.3),
        (u * high) / 2 - 0.05,
        long / 2 - u * long,
        0.16,
        u * high - 0.1,
        0.16,
        0x49382a,
      );
  m.box(0, high * 0.62, -long / 2 + 0.14, wide - 0.4, 0.2, 0.08, 0xf4c430);
  shell(g, m);
  return g;
}
function gantry() {
  const g = new T.Group(),
    m = mesher();
  for (const s of [-1, 1]) {
    m.box(s * 9.4, 2.9, 0, 0.26, 5.8, 0.26, 0x23292d);
    m.box(s * 9.4, 0.15, 0, 0.9, 0.3, 0.9, 0x3a4145);
  }
  m.box(0, 5.6, 0, 18.9, 0.16, 0.2, 0x23292d);
  shell(g, m);
  const cloth = new T.Mesh(
    new T.PlaneGeometry(8.6, 1.1),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      map: picture(1024, 128, (c, w, h) => {
        for (let x = 0; x < w; x += 32)
          for (let y = 0; y < h; y += 32) {
            c.fillStyle = (x + y) % 64 ? "#101417" : "#e9ebe6";
            c.fillRect(x, y, 32, 32);
          }
        c.fillStyle = "#c62f22";
        c.fillRect(250, 14, w - 500, h - 28);
        c.fillStyle = "#fff3d6";
        c.font = "800 74px Arial";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("STREET RACE", w / 2, h / 2 + 4, w - 540);
      }),
    }),
  );
  cloth.position.set(0, 4.95, 0);
  // Squares on the asphalt.
  const line = new T.Mesh(
    new T.PlaneGeometry(14.6, 1.8).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
      map: picture(1024, 128, (c, w, h) => {
        for (let x = 0; x < w; x += 64)
          for (let y = 0; y < h; y += 64) {
            c.fillStyle = (x + y) % 128 ? "#1a1d1f" : "#d9dbd6";
            c.fillRect(x, y, 64, 64);
          }
      }),
    }),
  );
  line.position.set(0, 0.03, -2.6);
  g.add(cloth, line);
  return g;
}
export function streetView(scene: T.Scene, low: boolean) {
  const place = (g: T.Object3D, x: number, z: number, yaw = 0) => {
    g.position.set(x, 0, z);
    // A copy of a turned object may hold its turn in the other two angles.
    g.rotation.set(0, yaw, 0);
    g.visible = false;
    scene.add(g);
    return g;
  };
  const first = ramp(),
    slopes = ramps.map((r, i) =>
      place(i ? first.clone() : first, r.x, r.z, r.yaw),
    ),
    arch = gantry(),
    lines = sprints.map((s, i) =>
      place(
        i ? arch.clone() : arch,
        s.at.x,
        s.at.z,
        Math.atan2(-(s.gates[0].x - s.at.x), -(s.gates[0].z - s.at.z)),
      ),
    );
  const crate = new T.Group(),
    m = mesher();
  m.box(0, 0.36, 0, 0.92, 0.72, 0.92, 0x2a211a);
  m.box(0.3, 0.9, 0.1, 0.6, 0.4, 0.6, 0x1b1613, 0.2);
  for (const y of [0.16, 0.54]) m.box(0, y, 0, 0.98, 0.1, 0.98, 0x120f0d);
  shell(crate, m);
  const crates = Array.from({ length: 6 }, (_, i) =>
    place(i ? crate.clone() : crate, 0, 0, i * 1.3),
  );
  const speaker = new T.Group(),
    b = mesher();
  for (const y of [0.42, 1.22]) {
    b.box(0, y, 0, 0.62, 0.78, 0.5, 0x17191c);
    for (const [r, h] of [
      [0.22, -0.1],
      [0.1, 0.24],
    ])
      b.add(
        new T.CylinderGeometry(r, r * 0.8, 0.04, 20),
        0x555c61,
        [0, y + h, -0.26],
        [Math.PI / 2, 0, 0],
      );
  }
  shell(speaker, b);
  place(speaker, 0, 0);
  // Drops that fly in an arc.
  const room = low ? 220 : 460,
    drops = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({
        color: 0xe4f6ff,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
      room,
    ),
    one = new T.Object3D(),
    list: number[][] = [];
  drops.frustumCulled = false;
  drops.count = 0;
  scene.add(drops);
  type Point = { x: number; y: number; z: number };
  return {
    // Water on its way from the engine to the ground.
    spray(from: Point, to: Point) {
      const l = Math.hypot(to.x - from.x, to.z - from.z),
        // A high arc shows well from behind the engine.
        t = 0.62 + l * 0.03;
      for (let i = 0; i < (low ? 7 : 14); i++) {
        const off = () => (Math.random() - 0.5) * (0.4 + l * 0.035),
          late = Math.random() * 0.05,
          vx = (to.x + off() - from.x) / t,
          vz = (to.z + off() - from.z) / t,
          vy = (to.y - from.y) / t + 4.9 * t;
        if (list.length >= room) list.shift();
        list.push([
          from.x + vx * late,
          from.y + vy * late,
          from.z + vz * late,
          vx,
          vy,
          vz,
          t + 0.06,
        ]);
      }
    },
    update(p: Spot, dt: number, fires: Spot[], party: Spot | undefined) {
      ramps.forEach((r, i) => (slopes[i].visible = far(r, p) < 190));
      sprints.forEach((s, i) => (lines[i].visible = far(s.at, p) < 190));
      crates.forEach((c, i) => {
        const q = fires[i];
        c.visible = !!q;
        if (q) c.position.set(q.x, 0, q.z);
      });
      speaker.visible = !!party;
      if (party) {
        speaker.position.set(party.x + 1.4, 0, party.z);
        speaker.rotation.y = Math.PI / 2;
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const q = list[i];
        q[4] -= 9.8 * dt;
        q[0] += q[3] * dt;
        q[1] += q[4] * dt;
        q[2] += q[5] * dt;
        if ((q[6] -= dt) <= 0) list.splice(i, 1);
      }
      // Streaks along their way, thicker towards the end.
      list.forEach((q, i) => {
        const wide = 0.06 + 0.12 * Math.max(0, 1 - q[6]);
        one.position.set(q[0], q[1], q[2]);
        one.lookAt(q[0] + q[3], q[1] + q[4], q[2] + q[5]);
        one.scale.set(wide, wide, 0.5);
        one.updateMatrix();
        drops.setMatrixAt(i, one.matrix);
      });
      drops.count = list.length;
      drops.instanceMatrix.needsUpdate = true;
      drops.visible = list.length > 0;
    },
  };
}
