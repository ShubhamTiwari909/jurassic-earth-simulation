import * as T from "three";
// Cross sections of a muscle or bone along local Z, in metres.
// Each station specifies depth, center height, width radius and height radius.
type Ring = [number, number, number, number];
export function sculpt(parent: T.Group, tint: number, sections: Ring[]) {
  const path = new T.CatmullRomCurve3(
    sections.map(([z, y, w]) => new T.Vector3(z, y, w)),
    false,
    "catmullrom",
    0.45,
  );
  const depth = new T.CatmullRomCurve3(
    sections.map(([z, y, , h]) => new T.Vector3(z, y, h)),
    false,
    "catmullrom",
    0.45,
  );
  const n = 16,
    m = (sections.length - 1) * 3;
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  for (let i = 0; i <= m; i++) {
    const v = path.getPoint(i / m),
      h = depth.getPoint(i / m).z;
    for (let k = 0; k < n; k++) {
      const a = (k * 2 * Math.PI) / n;
      pos.push(Math.cos(a) * v.z, v.y + h * Math.sin(a), v.x);
      uv.push(k / n, i / m);
      if (i) {
        const b = i * n + k,
          c = i * n + ((k + 1) % n);
        index.push(b - n, c - n, b, b, c - n, c);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: tint }));
  parent.add(mesh);
  // The caller bakes this temporary part into the joint batch.
  return () => {
    g.dispose();
    mesh.material.dispose();
  };
}
export function stride() {
  let phase = 0,
    last: number | undefined,
    amount = 0;
  return (t: number, moving: boolean, hz: number, distance?: number) => {
    const dt = last === undefined ? 0 : Math.min(0.18, Math.max(0, t - last));
    last = t;
    amount += ((moving ? 1 : 0) - amount) * (1 - Math.exp(-dt * 14));
    phase +=
      distance === undefined
        ? dt * hz * amount
        : (Math.min(0.6, distance) * hz) / 6;
    return { phase, amount };
  };
}

// A thin, leaf-shaped stegosaur plate with a raised medial ridge.
export function dorsalPlate() {
  const g = new T.SphereGeometry(1, 12, 9),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      t = (y + 1) / 2;
    p.setXYZ(
      i,
      x * (0.44 + 0.75 * (1 - t) + 0.27 * Math.exp(-16 * z * z)),
      y,
      z * (1.14 - 0.61 * t) + 0.35 * t * t,
    );
  }
  g.computeVertexNormals();
  return g;
}
