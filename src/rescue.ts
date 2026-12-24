// The ambulance and the fire engine. Both point north and stand on y = 0.
import * as T from "three";
import { patch, shell, type Machine } from "./army";
import { mesher } from "./bodywork";
import type { Livery } from "./calls";

const { PI } = Math;
const pane = 0x0c1418,
  chrome = 0xaeb6ba,
  tyre = 0x141615;
export function rescue(kind: Livery): Machine {
  const root = new T.Group(),
    body = new T.Group(),
    top = new T.Group(),
    m = mesher(),
    fire = kind === "fire",
    half = fire ? 2.95 : 2.6;
  root.add(patch(2.8, half * 2 + 0.6), body);
  body.add(top);
  const coat = fire ? 0xb3170f : 0xf3f5f4,
    band = fire ? 0xf4f1e6 : 0xd3281d,
    roof = fire ? 2.35 : 2.5;
  // Frame, cab with a sloped screen, and the box behind it.
  m.box(0, 0.62, 0, 1.96, 0.24, half * 2 - 0.2, 0x202528);
  m.box(0, 1.16, -half + 0.82, 2.04, 0.92, 1.5, coat);
  m.box(0, 1.84, -half + 1.12, 1.98, 0.72, 1.16, coat);
  m.box(0, 1.86, -half + 0.5, 1.8, 0.6, 0.08, pane, -0.3);
  m.box(0, 2.24, -half + 1.1, 1.9, 0.12, 1.16, coat);
  m.box(0, (roof + 0.72) / 2, 0.86, 2.1, roof - 0.72, half * 2 - 1.86, coat);
  m.box(0, roof + 0.03, 0.86, 1.98, 0.06, half * 2 - 2, fire ? 0x8b8f90 : coat);
  // Bumper, grille and lamps.
  m.box(0, 0.62, -half - 0.02, 2.06, 0.3, 0.2, chrome);
  m.box(0, 1.02, -half + 0.05, 1.2, 0.34, 0.06, 0x252b2e);
  for (let i = 0; i < 4; i++)
    m.box(0, 0.9 + i * 0.08, -half + 0.01, 1.1, 0.025, 0.05, chrome);
  for (const s of [-1, 1]) {
    m.box(s * 0.8, 1.02, -half + 0.03, 0.34, 0.24, 0.08, 0xfff7dc);
    m.box(s * 1.03, 1.84, -half + 1.14, 0.03, 0.5, 0.8, pane);
    m.box(s * 1.16, 1.74, -half + 0.62, 0.2, 0.34, 0.08, 0x202528);
    m.box(s * 1.03, 1.2, -half + 1.1, 0.03, 0.05, 0.9, chrome);
    // The coloured band runs along the whole side.
    m.box(s * 1.055, fire ? 1.02 : 1.34, 0.3, 0.02, 0.22, half * 2 - 0.5, band);
    m.box(s * 0.86, 0.98, half + 0.03, 0.2, 0.34, 0.04, 0xa3170f);
  }
  if (fire) {
    // Shutters over the pumps, hose reels and a ladder on the roof.
    for (const s of [-1, 1]) {
      for (const z of [-0.25, 0.95, 2.1]) {
        m.box(s * 1.06, 1.7, z, 0.03, 0.96, 1.0, 0xb8bdbf);
        for (let i = 0; i < 6; i++)
          m.box(s * 1.075, 1.32 + i * 0.155, z, 0.02, 0.02, 0.98, 0x7c8386);
      }
      m.box(s * 0.36, roof + 0.36, 0.7, 0.07, 0.12, 4.3, chrome);
    }
    for (let i = 0; i < 11; i++)
      m.box(0, roof + 0.36, -1.3 + i * 0.4, 0.72, 0.05, 0.05, chrome);
    // The water gun behind the cab.
    m.add(new T.CylinderGeometry(0.16, 0.2, 0.4, 14), 0x3a4145, [
      0,
      roof + 0.22,
      0.2,
    ]);
    m.add(
      new T.CylinderGeometry(0.06, 0.09, 1.1, 12),
      0xd8b53a,
      [0, roof + 0.52, -0.3],
      [PI / 2 - 0.12, 0, 0],
    );
    m.box(0, 1.5, half + 0.02, 1.5, 1.2, 0.04, 0xb8bdbf);
  } else {
    // Star of life in blue, windows at the back.
    for (const s of [-1, 1]) {
      for (const a of [0, PI / 3, -PI / 3])
        m.add(
          new T.BoxGeometry(0.02, 0.56, 0.15),
          0x1f5fbf,
          [s * 1.065, 1.95, 1.0],
          [a, 0, 0],
        );
      m.box(s * 1.055, 1.98, -0.1, 0.02, 0.42, 0.7, pane);
      m.box(s * 0.5, 1.95, half + 0.02, 0.72, 0.5, 0.03, pane);
    }
    m.box(0, 1.34, half + 0.02, 2.0, 0.22, 0.03, band);
    m.box(0, 1.6, half + 0.03, 0.03, 1.5, 0.03, 0x9aa3a6);
  }
  shell(body, m);
  // Two pairs of lights that take turns.
  for (const [i, color] of (fire
    ? [0xff3324, 0xff3324]
    : [0x2f62ff, 0xff3324]
  ).entries()) {
    const lamp = new T.Mesh(
      new T.BoxGeometry(0.62, 0.17, 0.28),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
    );
    lamp.position.set(i ? 0.5 : -0.5, 2.39, -half + 1.1);
    top.add(lamp);
  }
  const wheels: T.Object3D[] = [];
  for (const z of [-half + 1.05, half - 1.15])
    for (const s of [-1, 1]) {
      const w = mesher();
      for (const [r, wide, color] of [
        [0.47, 0.3, tyre],
        [0.25, 0.32, fire ? 0xc9ced0 : 0x8f979b],
        [0.08, 0.35, 0x33393c],
      ])
        w.add(
          new T.CylinderGeometry(r, r, wide, 22),
          color,
          [0, 0, 0],
          [0, 0, PI / 2],
        );
      const g = new T.Group();
      shell(g, w);
      g.position.set(s * 0.92, 0.47, z);
      root.add(g);
      wheels.push(g);
    }
  return { root, body, top, wheels };
}
