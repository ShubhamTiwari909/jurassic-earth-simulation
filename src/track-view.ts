// The gates, ramps, strips and barrels of a track that a player built.
import * as T from "three";
import { shell } from "./army";
import { mesher } from "./bodywork";
import { picture } from "./hood-view";
import { ramp as wedge } from "./street-view";
import {
  angle,
  most,
  ramp,
  reach,
  strip,
  type Piece,
  type Road,
} from "./track";

function arch() {
  const g = new T.Group(),
    m = mesher(),
    w = reach + 0.3;
  for (const s of [-1, 1]) {
    m.box(s * w, 2.4, 0, 0.3, 4.8, 0.3, 0x2b3136);
    m.box(s * w, 0.2, 0, 1.1, 0.4, 1.1, 0x474f55);
    // Foam round the foot of each post.
    for (let i = 0; i < 4; i++)
      m.add(
        new T.CylinderGeometry(0.34, 0.34, 0.27, 16),
        i % 2 ? 0xf2f2ec : 0xd8402e,
        [s * w, 0.54 + i * 0.28, 0],
      );
  }
  m.box(0, 4.75, 0, w * 2 + 0.3, 0.22, 0.3, 0x2b3136);
  shell(g, m);
  return g;
}
const banner = (text: string, back: string) =>
  picture(1024, 96, (c, w, h) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff";
    c.font = "800 66px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (text) c.fillText(text, w / 2, h / 2 + 4);
    else
      for (let x = 70; x < w; x += 128) {
        // Arrow heads upwards, for straight on.
        c.beginPath();
        c.moveTo(x - 34, h - 22);
        c.lineTo(x, 18);
        c.lineTo(x + 34, h - 22);
        c.lineTo(x, h - 42);
        c.fill();
      }
  });
export function trackView(scene: T.Scene) {
  const root = new T.Group();
  root.visible = false;
  scene.add(root);
  const cloth = new T.PlaneGeometry(reach * 2, 1.1).translate(0, 4.05, 0),
    looks = (
      [
        ["", "#4d5860"],
        ["", "#1f9d55"],
        ["", "#2273c9"],
        ["START", "#c62f22"],
        ["FINISH", "#1f9d55"],
      ] as const
    ).map(
      ([text, back]) =>
        new T.MeshBasicMaterial({
          map: banner(text, back),
          side: T.DoubleSide,
          toneMapped: false,
        }),
    );
  const paint = new T.MeshBasicMaterial({
      transparent: true,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -7,
      polygonOffsetUnits: -7,
      map: picture(256, 448, (c, w, h) => {
        c.fillStyle = "#0b3b52d0";
        c.fillRect(0, 0, w, h);
        c.strokeStyle = "#5fe3ff";
        c.lineWidth = 10;
        c.strokeRect(5, 5, w - 10, h - 10);
        c.lineWidth = 30;
        for (let y = 60; y < h; y += 128) {
          c.beginPath();
          c.moveTo(50, y + 62);
          c.lineTo(w / 2, y);
          c.lineTo(w - 50, y + 62);
          c.stroke();
        }
      }),
    }),
    flat = new T.PlaneGeometry(strip.wide, strip.long)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.035, 0),
    // Where the next piece will stand.
    hint = new T.Mesh(
      new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2).translate(0, 0.05, 0),
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        map: picture(256, 256, (c, w, h) => {
          c.strokeStyle = "#ffd45e";
          c.fillStyle = "#ffd45e";
          c.lineWidth = 12;
          c.beginPath();
          c.arc(w / 2, h / 2, 110, 0, Math.PI * 2);
          c.stroke();
          c.beginPath();
          c.moveTo(w / 2, 50);
          c.lineTo(w / 2 + 56, 180);
          c.lineTo(w / 2, 150);
          c.lineTo(w / 2 - 56, 180);
          c.fill();
        }),
      }),
    );
  hint.visible = false;
  scene.add(hint);
  const first = arch(),
    slope = wedge(ramp.long, ramp.wide, ramp.high);
  const keg = new T.Group(),
    m = mesher();
  m.add(new T.CylinderGeometry(0.36, 0.36, 1.02, 20), 0xd9552b, [0, 0, 0]);
  for (const y of [-0.5, -0.17, 0.17, 0.5])
    m.add(new T.CylinderGeometry(0.385, 0.385, 0.06, 20), 0xe8e4da, [0, y, 0]);
  m.add(new T.CylinderGeometry(0.33, 0.33, 0.02, 20), 0x5e2716, [0, 0.52, 0]);
  shell(keg, m);
  let model: T.Mesh | undefined;
  keg.traverse((o) => {
    if ((o as T.Mesh).isMesh) model ??= o as T.Mesh;
  });
  const kegs = new T.InstancedMesh(
    model!.geometry,
    model!.material,
    most[3] * 3,
  );
  kegs.castShadow = kegs.receiveShadow = true;
  kegs.frustumCulled = false;
  root.add(kegs);
  let shown: { q: Piece; o: T.Object3D; cloth?: T.Mesh }[] = [],
    from: Piece[] = [];
  const at = new T.Object3D();
  at.rotation.order = "YXZ";
  function build(list: Piece[]) {
    for (const { o } of shown) root.remove(o);
    from = list.slice();
    shown = list
      .filter((q) => q.k !== 3)
      .map((q) => {
        const o =
          q.k === 0
            ? first.clone()
            : q.k === 1
              ? slope.clone()
              : new T.Mesh(flat, paint);
        let sheet: T.Mesh | undefined;
        if (!q.k) o.add((sheet = new T.Mesh(cloth, looks[0])));
        o.position.set(q.x, 0, q.z);
        o.rotation.y = angle(q);
        root.add(o);
        return { q, o, cloth: sheet };
      });
  }
  return {
    update(road: Road, p: { x: number; z: number }) {
      const { plan } = road;
      root.visible = !!plan;
      hint.visible = !!plan && road.building;
      if (hint.visible) {
        const q = road.ahead();
        hint.position.set(q.x, 0, q.z);
        hint.rotation.y = angle(q);
      }
      if (!plan) return;
      if (
        plan.pieces.length !== from.length ||
        plan.pieces.some((q, i) => q !== from[i])
      )
        build(plan.pieces);
      const next = road.next(),
        after = road.next(1),
        gates = shown.filter((s) => s.cloth),
        last = plan.laps ? gates[0] : gates.at(-1);
      for (const s of shown) {
        s.o.visible = Math.hypot(s.q.x - p.x, s.q.z - p.z) < 260;
        if (!s.cloth) continue;
        s.cloth.material =
          looks[
            road.run
              ? s.q === next
                ? road.run.done + 1 === road.run.of
                  ? 4
                  : 1
                : s.q === after
                  ? 2
                  : 0
              : s === gates[0]
                ? 3
                : s === last
                  ? 4
                  : 0
          ];
      }
      kegs.count = road.barrels.length;
      road.barrels.forEach((b, i) => {
        // Lying down, it is lower than standing.
        at.position.set(
          b.x,
          b.y + 0.52 - 0.15 * Math.abs(Math.sin(b.tip)),
          b.z,
        );
        at.rotation.set(-b.tip, b.yaw, 0);
        at.updateMatrix();
        kegs.setMatrixAt(i, at.matrix);
      });
      kegs.instanceMatrix.needsUpdate = true;
    },
  };
}
