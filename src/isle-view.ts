// Gull Island drawn: beach, grass, the runway with its lights, hangars, a
// tower and a lighthouse, and the rings of the races.
import * as T from "three";
import { glow, mesher, satin } from "./bodywork";
import { frond, palmStem } from "./botany";
import { bladeGeometry } from "./city";
import { picture, spray } from "./hood-view";
import { bed, sea } from "./hoods";
import { isle, palms, pieces, shoreOf, strip } from "./isle";

const { PI, sin, hypot, max } = Math;
// The ground of the island as a fine grid, painted by its distance to the sea.
function land() {
  const w = 420,
    d = 660,
    nx = 84,
    nz = 132,
    g = new T.PlaneGeometry(w, d, nx, nz).rotateX(-PI / 2),
    p = g.attributes.position,
    paint = new Float32Array(p.count * 3),
    c = new T.Color(),
    a = new T.Color(),
    // 0 on the side of `from`, 1 on the side of `to`, which lies further in.
    mix = (from: number, to: number, v: number) =>
      1 - T.MathUtils.smoothstep(v, to, from);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + isle.x,
      z = p.getZ(i) + isle.z,
      s = shoreOf(x, z),
      grain = 0.5 + 0.5 * sin(x * 1.7 + sin(z * 0.9) * 2) * sin(z * 1.3);
    p.setXYZ(i, x, bed(x, z) - (s > 0 ? 0 : 0.012), z);
    // Wet sand, dry sand, then grass.
    c.setHex(0xb39b6d).lerp(a.setHex(0xead9ae), mix(20, 10, s));
    c.lerp(a.setHex(grain > 0.5 ? 0x7da150 : 0x6c9245), mix(-6, -15, s));
    c.multiplyScalar(0.94 + 0.1 * grain);
    paint.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(paint, 3));
  const map = picture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#e4e4e0";
      g.fillRect(0, 0, w, h);
      spray(g, 9000, ["#ffffff55", "#8f938a44", "#c9cfb655", "#6b705f2e"], 3);
    },
    true,
  );
  map.repeat.set(w / 7, d / 7);
  g.computeVertexNormals();
  const m = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 1 }),
  );
  m.receiveShadow = true;
  return m;
}
// A tuft of tall grass, lit from above like the ground it stands on.
export function grass() {
  const tuft = new T.BufferGeometry(),
    points: number[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.1 + (i % 3) * 0.13,
      x = r * Math.cos(a),
      z = r * sin(a),
      h = 0.34 + (i % 4) * 0.13;
    points.push(x - 0.05 * sin(a), 0, z + 0.05 * Math.cos(a));
    points.push(x + 0.05 * sin(a), 0, z - 0.05 * Math.cos(a));
    points.push(x * 2.1, h, z * 2.1);
    // The same blade from behind, lit from above as well.
    points.push(...points.slice(-6, -3), ...points.slice(-9, -6));
    points.push(...points.slice(-9, -6));
  }
  tuft.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  tuft.setAttribute(
    "normal",
    new T.Float32BufferAttribute(
      points.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  return tuft;
}
export function isleView(scene: T.Scene, low: boolean) {
  const root = new T.Group();
  scene.add(root);
  root.add(land());
  const m = mesher(),
    light = mesher(),
    tar = 0x3a3f42,
    white = 0xe8ebe6,
    flat = (
      x: number,
      z: number,
      w: number,
      d: number,
      y: number,
      color: number,
      to = m,
      turn = 0,
    ) =>
      to.add(
        new T.PlaneGeometry(w, d).rotateX(-PI / 2),
        color,
        [x, y, z],
        [0, turn, 0],
      );
  // Runway, apron and a sandy path to the jetty.
  const north = strip.z - strip.d / 2,
    south = strip.z + strip.d / 2;
  flat(strip.x, strip.z, strip.w, strip.d, 0.03, tar);
  flat(-1423, -110, 40, 190, 0.028, 0x50575a);
  flat(-1330, -118, 124, 4, 0.024, 0xd9c79a);
  flat(-1284, -52, 3, 60, 0.024, 0xd9c79a);
  for (let z = north + 34; z < south - 30; z += 16)
    flat(strip.x, z, 0.6, 8, 0.045, white);
  for (const s of [-1, 1]) {
    flat(strip.x + s * 9.3, strip.z, 0.3, strip.d - 6, 0.045, white);
    for (let i = 0; i < 4; i++)
      for (const [z, k] of [
        [north + 10, 1],
        [south - 10, 1],
      ])
        flat(strip.x + s * (1.7 + i * 2.1), z * k, 1.1, 12, 0.045, white);
    for (let z = north; z <= south; z += 22) {
      m.box(strip.x + s * 10.6, 0.1, z, 0.16, 0.2, 0.16, 0x30363a);
      light.add(new T.SphereGeometry(0.13, 8, 6), 0xffe2a0, [
        strip.x + s * 10.6,
        0.27,
        z,
      ]);
    }
    for (let i = 0; i < 4; i++)
      light.add(new T.SphereGeometry(0.15, 8, 6), 0x6dff8f, [
        strip.x + s * (1.5 + i * 2.4),
        0.16,
        south + 2,
      ]);
  }
  // Yellow lines lead from the hangars to the runway.
  for (const z of [-175, -140, -112]) flat(-1423, z, 38, 0.24, 0.046, 0xe0b322);
  for (const q of pieces) {
    const { x, z, w, d, h, look } = q,
      y = q.base ?? 0,
      paint = q.paint ?? 0xffffff;
    if (look === "side" || look === "back") {
      m.box(x, h / 2, z, w, h, d, paint);
      const along = w > d,
        n = Math.floor((along ? w : d) / 2.2);
      for (let i = 0; i <= n; i++)
        m.box(
          along ? x - w / 2 + (i * w) / n : x,
          h / 2,
          along ? z : z - d / 2 + (i * d) / n,
          along ? 0.12 : w + 0.12,
          h,
          along ? d + 0.12 : 0.12,
          0x6e777b,
        );
    } else if (look === "roof") {
      // A flat arch.
      m.add(
        new T.CylinderGeometry(d / 2, d / 2, w, 28, 1, false, PI / 2, PI),
        0x8d979b,
        [x, y - 0.02, z],
        [0, 0, PI / 2],
        [0.24, 1, 1],
      );
      m.box(x - w / 2 - 0.1, y + 0.05, z, 0.3, 0.9, d, 0x596266);
      for (const s of [-0.3, 0.3])
        light.box(x, y - 0.15, z + s * d, w * 0.5, 0.06, 0.2, 0xfff3d2);
      const mark = q.z < -160 ? "01" : "02";
      m.box(x - w / 2 - 0.3, y + 1.9, z, 0.12, 1.5, 4.4, 0x24424f);
      [...mark].forEach((k, i) =>
        digit(k, x - w / 2 - 0.38, y + 1.9, z - 0.8 + i * 1.6),
      );
    } else if (look === "tower") {
      m.box(x, h / 2, z, w, h, d, 0xeeece4);
      for (let i = 1; i < 4; i++)
        m.box(x, i * 3.3, z, w + 0.06, 0.5, d + 0.06, 0xc8452f);
      m.box(x - w / 2 - 0.02, 1.1, z, 0.08, 2.2, 1.1, 0x39464d);
    } else if (look === "cabin") {
      m.box(x, y + 0.35, z, w, 0.7, d, 0xd7d6cd);
      m.add(
        new T.CylinderGeometry(w * 0.66, w * 0.56, 1.9, 8),
        0x173540,
        [x, y + 1.65, z],
        [0, PI / 8, 0],
      );
      m.box(x, y + 2.85, z, w + 0.8, 0.5, d + 0.8, 0xeeece4);
      m.rod([x, y + 3, z], [x, y + 7, z], 0.06, 0x8d979b);
      light.add(new T.SphereGeometry(0.2, 10, 8), 0xff4a3a, [x, y + 7.1, z]);
    } else if (look === "shed" || look === "hut") {
      m.box(x, h / 2, z, w, h, d, paint);
      const e = d / 2 + 0.5;
      for (const s of [-1, 1])
        m.box(
          x,
          h + 0.55,
          z + (s * e) / 2,
          w + 0.8,
          0.14,
          e * 1.12,
          0x74523a,
          s * 0.42,
        );
      m.box(x, h + 0.36, z, w - 0.1, 0.9, d * 0.42, paint);
      if (look === "hut") {
        m.box(x + w / 2 + 0.02, 1.1, z, 0.06, 2.2, 1.1, 0xf4efe2);
        for (const k of [-2.2, 2.2])
          light.box(x + w / 2 + 0.03, 1.6, z + k, 0.06, 0.9, 1.1, 0xffdf9e);
      } else {
        m.box(x, 1.2, z + d / 2 + 0.02, 1.3, 2.4, 0.06, 0x39464d);
        for (const k of [-4, 4])
          light.box(x + k, 1.8, z + d / 2 + 0.03, 1.8, 0.9, 0.06, 0xffdf9e);
      }
    } else if (look === "fuel") {
      m.rod([x - w / 2, 1.8, z], [x + w / 2, 1.8, z], 1.25, 0xe5e7e3, 20);
      for (const s of [-2.4, 2.4]) m.box(x + s, 0.5, z, 0.4, 1, 2.2, 0x59646a);
      m.box(x, 1.8, z + 1.27, 3, 0.4, 0.04, 0xc8452f);
    } else if (look === "light") {
      for (let i = 0; i < 6; i++)
        m.add(
          new T.CylinderGeometry(
            2.5 - (i + 1) * 0.15,
            2.5 - i * 0.15,
            h / 6,
            20,
          ),
          i % 2 ? 0xc8452f : 0xf1efe7,
          [x, (i + 0.5) * (h / 6), z],
        );
      m.add(new T.CylinderGeometry(2.4, 2.4, 0.3, 20), 0x39464d, [x, h, z]);
      light.add(new T.CylinderGeometry(1, 1, 1.7, 14), 0xfff0c0, [x, h + 1, z]);
      m.add(new T.ConeGeometry(1.7, 1.4, 16), 0xc8452f, [x, h + 2.6, z]);
    } else if (look === "jetty") {
      for (let i = 0; i < w / 0.8; i++)
        m.box(
          x - w / 2 + 0.4 + i * 0.8,
          -0.06,
          z,
          0.72,
          0.12,
          d,
          i % 3 ? 0x8a6a48 : 0x7b5d3f,
        );
      for (let i = 0; i <= 8; i++)
        for (const s of [-1, 1])
          m.rod(
            [x - w / 2 + (i * w) / 8, -4, z + s * (d / 2 - 0.2)],
            [x - w / 2 + (i * w) / 8, i % 2 ? 0 : 0.9, z + s * (d / 2 - 0.2)],
            0.15,
            0x5f4730,
          );
    } else if (look === "crate") {
      m.box(x, h / 2, z, w, h, d, 0xa8824f);
      for (const s of [-1, 1])
        m.box(x + s * 0.55, h / 2, z, 0.14, h + 0.04, d + 0.05, 0x8a6638);
    }
  }
  // Two painted numbers, as in an old scoreboard.
  function digit(k: string, x: number, y: number, z: number) {
    const on = { "0": "abcdef", "1": "bc", "2": "abged" }[k] ?? "";
    for (const [n, dy, dz, tall] of [
      ["a", 0.5, 0, 0],
      ["b", 0.25, 0.3, 1],
      ["c", -0.25, 0.3, 1],
      ["d", -0.5, 0, 0],
      ["e", -0.25, -0.3, 1],
      ["f", 0.25, -0.3, 1],
      ["g", 0, 0, 0],
    ] as const)
      if (on.includes(n))
        m.box(
          x,
          y + dy,
          z + dz,
          0.05,
          tall ? 0.5 : 0.12,
          tall ? 0.12 : 0.6,
          0xf4f1e6,
        );
  }
  const body = m.finish(satin());
  body.castShadow = body.receiveShadow = true;
  const shine = glow(),
    lamps = light.finish(shine);
  root.add(body, lamps);
  // A wind sock beside the runway.
  const sock = new T.Mesh(
    new T.CylinderGeometry(0.42, 0.2, 2.6, 12, 4, true)
      .rotateZ(PI / 2)
      .translate(-1.4, 0, 0),
    new T.MeshStandardMaterial({ color: 0xff8a3a, side: T.DoubleSide }),
  );
  sock.position.set(-1434, 5.6, -80);
  root.add(sock);
  const pole = mesher();
  pole.rod([-1434, 0, -80], [-1434, 5.8, -80], 0.06, white);
  root.add(pole.finish(body.material as T.Material));
  // Palms.
  const leaf = frond(),
    [stem, bark] = palmStem(),
    blade = bladeGeometry(true),
    o = new T.Object3D(),
    n = 19,
    stems = new T.InstancedMesh(stem, bark, palms.length),
    leaves = new T.InstancedMesh(blade, leaf, palms.length * n),
    tint = new T.Color();
  palms.forEach((q, k) => {
    const h = 6.4 + ((k * 7) % 5) * 0.55;
    o.position.set(q.x, h / 2, q.z);
    o.rotation.set(0, k * 1.3, 0);
    o.scale.set(h * 0.052, h, h * 0.052);
    o.updateMatrix();
    stems.setMatrixAt(k, o.matrix);
    stems.setColorAt(k, tint.set(0x987352));
    for (let j = 0; j < n; j++) {
      const l = h * (0.38 + ((j * 7) % 10) * 0.03);
      o.position.set(q.x, h, q.z);
      o.rotation.set(0, j * 2.4 + k, ((j * 3) % 11) * 0.11 - 0.72, "YXZ");
      o.scale.set(l, l, l * 0.18);
      o.updateMatrix();
      leaves.setMatrixAt(k * n + j, o.matrix);
      leaves.setColorAt(
        k * n + j,
        tint.set([0x5e993c, 0x276545, 0x90bc46, 0x3c8040][j % 4]),
      );
    }
  });
  stems.castShadow = leaves.castShadow = !low;
  root.add(stems, leaves);
  // Tufts of taller grass, away from everything built.
  const count = low ? 260 : 1100,
    tufts = new T.InstancedMesh(
      grass(),
      new T.MeshStandardMaterial({ roughness: 1 }),
      count,
    );
  for (let i = 0, k = 0; i < count && k < 9000; k++) {
    const x = isle.x + (((k * 0.754877) % 1) - 0.5) * isle.w,
      z = isle.z + (((k * 0.56984) % 1) - 0.5) * isle.d;
    if (
      shoreOf(x, z) > -9 ||
      (x > strip.x - 14 && x < -1400 && z > -350 && z < 110) ||
      pieces.some(
        (q) =>
          Math.abs(q.x - x) < q.w / 2 + 2 && Math.abs(q.z - z) < q.d / 2 + 2,
      )
    )
      continue;
    o.position.set(x, -0.02, z);
    o.rotation.set(0, k, 0);
    o.scale.setScalar(0.8 + (k % 7) * 0.13);
    o.updateMatrix();
    tufts.setMatrixAt(i, o.matrix);
    tufts.setColorAt(i++, tint.set([0x7f9c4a, 0x93a955, 0x688a3f][k % 3]));
  }
  tufts.receiveShadow = true;
  root.add(tufts);
  // The turning light of the lighthouse.
  const beam = new T.Mesh(
    new T.ConeGeometry(9, 130, 20, 1, true)
      .rotateX(-PI / 2)
      .translate(0, 0, 65),
    new T.MeshBasicMaterial({
      color: 0xfff0c0,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  );
  beam.position.set(-1392, 20, -352);
  root.add(beam);

  // Two rings of a race at most: the next one bright, the one after it pale.
  const hoops = [0, 1].map((i) => {
    const h = new T.Mesh(
      new T.TorusGeometry(1, 0.045, 10, 56),
      new T.MeshBasicMaterial({
        color: i ? 0x6fd6ff : 0xffc93a,
        transparent: true,
        opacity: i ? 0.4 : 0.95,
        toneMapped: false,
      }),
    );
    h.visible = false;
    scene.add(h);
    return h;
  });
  return {
    root,
    update(
      p: { x: number; y: number; z: number },
      t: number,
      dim: number,
      rings: { x: number; y: number; z: number; r: number }[],
    ) {
      const off = hypot(p.x - isle.x, p.z - isle.z);
      root.visible = off < (low ? 700 : 1300);
      shine.color.setScalar(0.72 + 0.28 * dim + (scene.userData.glow ?? 0));
      beam.visible = dim > 0.25;
      beam.rotation.y = t * 0.5;
      sock.rotation.set(
        0,
        0.5 + 0.3 * sin(t * 0.7),
        0.12 * sin(t * 2.3) + 0.14,
      );
      hoops.forEach((h, i) => {
        const q = rings[i];
        h.visible = !!q && hypot(q.x - p.x, q.z - p.z) < 900;
        if (!h.visible) return;
        h.position.set(q.x, max(q.y, sea), q.z);
        h.scale.setScalar(q.r * (i ? 1 : 1 + 0.03 * sin(t * 5)));
        // It faces whoever comes, or the ring after it.
        const to = i || !rings[1] ? p : rings[1];
        h.rotation.y = Math.atan2(to.x - q.x, to.z - q.z);
      });
    },
    dispose() {
      for (const r of [root, ...hoops])
        r.traverse((q) => {
          if (!(q instanceof T.Mesh)) return;
          q.geometry.dispose();
          for (const k of [q.material].flat()) {
            k.map?.dispose();
            k.dispose();
          }
        });
    },
  };
}
