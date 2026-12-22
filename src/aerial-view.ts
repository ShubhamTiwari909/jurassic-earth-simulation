import * as T from "three";
import type { Glide, Line } from "./aerial";

// Fabric wing, control bar and grapple line. One small draw call each.
export function aerialView() {
  const wing = new T.Group(),
    geo = new T.BufferGeometry(),
    points: number[] = [],
    colors: number[] = [],
    ink = new T.Color();
  const tri = (v: number[][], color: number) => {
    for (const p of v) points.push(...p);
    ink.set(color);
    for (let i = 0; i < 3; i++) colors.push(ink.r, ink.g, ink.b);
  };
  const nose = [0, 0.18, -1.7],
    keel = [0, 0.1, 1.25];
  for (const s of [-1, 1]) {
    const lead = [s * 2.4, 0.32, -0.35],
      tip = [s * 4.4, 0.02, 1.2],
      rib = [s * 1.9, 0.02, 1.02];
    tri([nose, lead, rib], 0xf0a33a);
    tri([nose, rib, keel], 0xfff0cf);
    tri([lead, tip, rib], 0xd9502f);
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.74,
  });
  const frame = new T.MeshStandardMaterial({ color: 0x25343c });
  const rod = new T.BoxGeometry();
  const sail = new T.Mesh(geo, cloth);
  sail.castShadow = true;
  wing.add(sail);
  const strut = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
  ) => {
    const m = new T.Mesh(rod, frame);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.z = roll;
    wing.add(m);
  };
  strut(0, 0.08, -0.25, 0.05, 0.05, 2.95);
  strut(0, -0.62, -0.42, 1.15, 0.045, 0.045);
  for (const s of [-1, 1])
    strut(s * 0.3, -0.27, -0.42, 0.04, 0.95, 0.04, s * 0.68);
  const cord = new T.Mesh(
    new T.CylinderGeometry(0.035, 0.035, 1, 5),
    new T.MeshBasicMaterial({ color: 0xffd98a }),
  );
  cord.frustumCulled = false;
  const from = new T.Vector3(),
    to = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  return {
    update(
      scene: T.Scene,
      p: { x: number; z: number; yaw: number },
      y: number,
      g?: Glide,
      line?: Line,
    ) {
      if (wing.parent !== scene) scene.add(wing, cord);
      wing.visible = !!g;
      if (g) {
        wing.position.set(p.x, g.y + 2.32, p.z);
        wing.rotation.set(
          Math.atan2(g.rise, Math.max(8, g.speed)) * 0.55,
          g.heading,
          g.bank,
          "YXZ",
        );
      }
      cord.visible = !!line;
      if (line) {
        from.set(p.x, y + 1.35, p.z);
        to.set(line.edge.x, line.edge.y - 0.6, line.edge.z);
        cord.position.lerpVectors(from, to, 0.5);
        cord.scale.y = Math.max(0.01, from.distanceTo(to));
        cord.quaternion.setFromUnitVectors(up, to.sub(from).normalize());
      }
    },
    dispose() {
      wing.removeFromParent();
      cord.removeFromParent();
      geo.dispose();
      cloth.dispose();
      frame.dispose();
      rod.dispose();
      cord.geometry.dispose();
      cord.material.dispose();
    },
  };
}
