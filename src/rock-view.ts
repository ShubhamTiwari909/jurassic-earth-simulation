// Cormorant Rock drawn: bare stone, walls with wire, cells, a laundry, a yard,
// two search lights, the laundry van and a boat without a lamp.
import * as T from "three";
import { van as wagon } from "./army";
import { glow, mesher, satin } from "./bodywork";
import { picture, spray } from "./hood-view";
import { bed, sea } from "./hoods";
import type { Jail } from "./jail";
import {
  at,
  boulders,
  cells,
  coastOf,
  gateway,
  home,
  rock,
  spots,
  stones,
  towers,
  wall,
} from "./rock";

const { PI, sin, hypot } = Math;
function land() {
  const w = 270,
    d = 240,
    g = new T.PlaneGeometry(w, d, 90, 80).rotateX(-PI / 2),
    p = g.attributes.position,
    paint = new Float32Array(p.count * 3),
    c = new T.Color(),
    a = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + rock.x,
      z = p.getZ(i) + rock.z,
      s = coastOf(x, z),
      yard =
        Math.abs(x - rock.x) < wall.x + 1 && Math.abs(z - rock.z) < wall.z + 1,
      grain = 0.5 + 0.5 * sin(x * 0.9 + sin(z * 0.7) * 2) * sin(z * 0.8);
    p.setXYZ(i, x, bed(x, z) - (s > 0 ? 0 : 0.012), z);
    // Wet stone, grey stone, thin grass, and trodden earth in the yard.
    c.setHex(0x55534d).lerp(
      a.setHex(0x8d8a80),
      1 - T.MathUtils.smoothstep(s, 4, 16),
    );
    c.lerp(
      a.setHex(0x7b8257),
      (1 - T.MathUtils.smoothstep(s, -16, -6)) * grain * 0.8,
    );
    if (yard) c.setHex(0xa79b83);
    c.multiplyScalar(0.92 + 0.12 * grain);
    paint.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(paint, 3));
  const map = picture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#dededa";
      g.fillRect(0, 0, w, h);
      spray(g, 9000, ["#ffffff55", "#77777744", "#b9b6aa55", "#55534d33"], 3);
    },
    true,
  );
  map.repeat.set(w / 6, d / 6);
  g.computeVertexNormals();
  const m = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 1 }),
  );
  m.receiveShadow = true;
  return m;
}
export function rockView(scene: T.Scene, low: boolean) {
  const root = new T.Group();
  scene.add(root);
  root.add(land());
  const m = mesher(),
    light = mesher(),
    concrete = 0xb9b4a6,
    band = 0x7f8b86,
    steel = 0x4d575c;
  for (const q of stones) {
    const { x, z, w, d, h, look } = q,
      y = q.base ?? 0,
      along = w > d;
    if (look === "wall") {
      m.box(x, h / 2, z, w, h, d, concrete);
      m.box(x, 0.5, z, w + 0.06, 1, d + 0.06, band);
      m.box(x, h + 0.1, z, w + 0.2, 0.2, d + 0.3, 0x8f8b7e);
      // Rings of wire on top.
      const l = along ? w : d;
      if (!low)
        for (let u = 0.5; u < l; u += 0.95)
          m.add(
            new T.TorusGeometry(0.3, 0.018, 4, 12),
            0xb9c2c6,
            [along ? x - l / 2 + u : x, h + 0.48, along ? z : z - l / 2 + u],
            [0, along ? 0.9 : 0.6, 0],
          );
    } else if (look === "tower") {
      m.box(x, h / 2, z, w, h, d, concrete);
      for (const k of [3, 6]) m.box(x, k, z, w + 0.1, 0.35, d + 0.1, band);
    } else if (look === "cabin") {
      m.box(x, y + 0.5, z, w, 1, d, 0x8f8b7e);
      m.box(x, y + 1.55, z, w - 0.7, 1.1, d - 0.7, 0x16282f);
      m.box(x, y + 2.4, z, w + 0.7, 0.35, d + 0.7, 0x6a3b32);
    } else if (look === "roof") {
      m.box(x, y + h / 2, z, w, h, d, 0x8f8b7e);
      for (let u = -w / 2 + 3; u < w / 2; u += 5)
        light.box(x + u, y - 0.05, z, 1.4, 0.06, 0.24, 0xfff0cf);
    } else if (look === "inner" || look === "post")
      m.box(x, h / 2, z, w, h, d, look === "post" ? 0x8f8b7e : 0xcfcabb);
    else if (look === "bars") {
      for (let u = -w / 2; u <= w / 2; u += 0.2)
        m.rod([x + u, 0, z], [x + u, h, z], 0.022, steel);
      for (const k of [1.1, 2.3]) m.box(x, k, z, w, 0.07, 0.07, steel);
      // The door stands open, folded back against the bars.
      m.box(x + w / 2 + 0.05, 1.15, z + 0.55, 0.06, 2.3, 1.1, steel);
    } else if (look === "bunk") {
      m.box(x, 0.42, z, w, 0.08, d, steel);
      m.box(x, 0.55, z, w - 0.08, 0.2, d - 0.08, 0xd9d4c6);
      m.box(x, 0.62, z + 0.35, w - 0.06, 0.14, d * 0.6, 0x5f7480);
      m.box(x, 0.7, z - d / 2 + 0.3, w * 0.7, 0.14, 0.42, 0xf0ede2);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          m.box(
            x + a * (w / 2 - 0.05),
            0.25,
            z + b * (d / 2 - 0.05),
            0.06,
            0.5,
            0.06,
            steel,
          );
      // A basin beside the bed.
      m.box(x + 3, 0.8, z - 1.1, 0.5, 0.22, 0.4, 0xeceae2, 0.1);
    } else if (look === "washer") {
      m.box(x, h / 2, z, w, h, d, 0xe6e8e4, 0.08);
      m.add(
        new T.CylinderGeometry(0.42, 0.42, 0.05, 24),
        0x2a4a58,
        [x + w / 2 + 0.01, h * 0.48, z],
        [0, 0, PI / 2],
      );
    } else if (look === "house") {
      m.box(x, h / 2, z, w, h, d, 0xc4bfae);
      m.box(x, h + 0.15, z, w + 0.6, 0.3, d + 0.6, 0x6a3b32);
      m.box(x, 0.45, z, w + 0.05, 0.9, d + 0.05, band);
      const south = z - rock.z < 0 ? 1 : -1;
      for (let u = -w / 2 + 2; u < w / 2 - 1; u += 3)
        light.box(
          x + u,
          2,
          z + south * (d / 2 + 0.02),
          1.5,
          0.9,
          0.05,
          0xffe0a4,
        );
      m.box(x + 0.4, 1.05, z + south * (d / 2 + 0.03), 1, 2.1, 0.06, steel);
    } else if (look === "table") {
      m.box(x, h - 0.04, z, w, 0.08, d, 0x9a7a50);
      for (const s of [-1, 1]) {
        m.box(x + s * (w / 2 - 0.4), h / 2, z, 0.1, h, d * 0.8, steel);
        m.box(x, 0.45, z + s * 0.95, w, 0.07, 0.34, 0x9a7a50);
        for (const u of [-1, 1])
          m.box(
            x + u * (w / 2 - 0.4),
            0.22,
            z + s * 0.95,
            0.08,
            0.44,
            0.3,
            steel,
          );
      }
      for (let i = 0; i < 5; i++) {
        m.add(new T.CylinderGeometry(0.14, 0.1, 0.05, 16), 0xb7c0c2, [
          x - 2.3 + i * 1.15,
          h + 0.03,
          z + (i % 2 ? 0.2 : -0.2),
        ]);
        m.rod(
          [x - 2 + i * 1.15, h + 0.02, z],
          [x - 1.86 + i * 1.15, h + 0.02, z + 0.12],
          0.012,
          0xe8eeee,
        );
      }
    } else if (look === "stand") m.box(x, h - 0.05, z, w, 0.1, d, 0x9a7a50);
    else if (look === "hoop") {
      m.rod([x, 0, z], [x, 3.4, z], 0.08, steel);
      m.box(x - 0.5, 3.4, z + 0.5, 1.8, 1.1, 0.06, 0xf0ede2, 0.6);
      m.add(
        new T.TorusGeometry(0.24, 0.02, 6, 20),
        0xd8502e,
        [x - 0.75, 3.02, z + 0.85],
        [PI / 2, 0, 0],
      );
    } else if (look === "pier") {
      // Planks across, posts along both sides.
      const l = along ? w : d,
        half = (along ? d : w) / 2 - 0.2;
      for (let u = 0.4 - l / 2; u < l / 2; u += 0.8)
        m.box(
          along ? x + u : x,
          -0.06,
          along ? z : z + u,
          along ? 0.72 : w,
          0.12,
          along ? d : 0.72,
          0x756a58,
        );
      for (let u = -l / 2; u <= l / 2 + 0.1; u += l / 6)
        for (const s of [-half, half]) {
          const a = along ? x + u : x + s,
            b = along ? z + s : z + u;
          m.rod([a, -5, b], [a, 0.8, b], 0.15, 0x4f4639);
        }
    }
  }
  for (const b of boulders)
    m.add(
      new T.IcosahedronGeometry(b.size, 1),
      [0x77746b, 0x6a675f, 0x86837a][Math.floor(b.turn * 3) % 3],
      [b.x, bed(b.x, b.z) + b.size * 0.2, b.z],
      [b.turn, b.turn * 0.7, 0],
      [1.3, 0.8, 1],
    );
  // Frame of the gate, a pile of bags, the hole outside with its lid.
  const g = at(wall.x, gateway.z);
  for (const s of [-1, 1])
    m.box(g.x, 2.75, g.z + s * (gateway.w / 2 + 0.35), 1.3, 5.5, 0.7, 0x8f8b7e);
  m.box(g.x, 5.3, g.z, 1.3, 0.5, gateway.w + 1.4, 0x8f8b7e);
  for (const [x, z, s] of [
    [0, 0, 0.42],
    [0.8, 0.3, 0.36],
    [0.3, 0.9, 0.4],
    [0.4, 0.4, 0.34],
  ])
    m.add(
      new T.SphereGeometry(s, 16, 10),
      0xece8dc,
      [
        spots.bags.x - 1.4 + x,
        s * 0.8 + (z === 0.4 ? 0.5 : 0),
        spots.bags.z - 0.6 + z,
      ],
      [0, x, 0],
      [1, 0.85, 1],
    );
  m.add(new T.CylinderGeometry(0.7, 0.7, 0.06, 20), 0x26231f, [
    spots.hole.x,
    0.03,
    spots.hole.z,
  ]);
  // A white line for ball games.
  const yard = at(27, -14);
  for (const [x, z, w, d] of [
    [0, 6, 12, 0.12],
    [-6, 0, 0.12, 12],
    [6, 0, 0.12, 12],
  ])
    m.box(yard.x + x, 0.02, yard.z + z, w, 0.02, d, 0xe6e2d4);
  const body = m.finish(satin());
  body.castShadow = body.receiveShadow = true;
  const shine = glow();
  root.add(body, light.finish(shine));
  // The gate itself slides away.
  const leaf = mesher();
  for (let u = -gateway.w / 2; u <= gateway.w / 2; u += 0.28)
    leaf.rod([0, 0.1, u], [0, 4.1, u], 0.035, steel);
  for (const y of [0.3, 2.2, 4])
    leaf.box(0, y, 0, 0.12, 0.14, gateway.w, steel);
  const gate = leaf.finish(body.material as T.Material);
  gate.castShadow = true;
  gate.position.set(g.x, 0, g.z);
  root.add(gate);
  // The poster, and what is behind it.
  const poster = new T.Mesh(
    new T.PlaneGeometry(1.1, 1.5),
    new T.MeshStandardMaterial({
      roughness: 0.9,
      side: T.DoubleSide,
      map: picture(256, 350, (c, w, h) => {
        const sky = c.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, "#f2a35c");
        sky.addColorStop(0.55, "#e5594f");
        sky.addColorStop(0.56, "#1f6f8c");
        sky.addColorStop(1, "#154a63");
        c.fillStyle = sky;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ffe9a8";
        c.beginPath();
        c.arc(w / 2, h * 0.5, 44, PI, 0);
        c.fill();
        c.fillStyle = "#fff4dc";
        c.font = "800 34px Arial";
        c.textAlign = "center";
        c.fillText("PALMERA", w / 2, 54);
      }),
    }),
  );
  const nook = at(home + 0.9, -35.53);
  poster.position.set(nook.x, 1.35, nook.z);
  const hole = new T.Mesh(
    new T.CircleGeometry(0.52, 24),
    new T.MeshBasicMaterial({ color: 0x0c0a08 }),
  );
  hole.position.set(nook.x, 0.75, nook.z + 0.01);
  root.add(poster, hole);
  // Rope, van and boat.
  const rope = new T.Mesh(
    new T.CylinderGeometry(0.035, 0.035, 5.2, 8),
    new T.MeshStandardMaterial({ color: 0xc9a86a, roughness: 1 }),
  );
  rope.position.set(spots.rope.x - 0.62, 2.6, spots.rope.z);
  const lorry = wagon().root;
  lorry.traverse((o) => {
    const q = o as T.Mesh;
    if (q.isMesh) q.castShadow = !low;
  });
  lorry.rotation.order = "YXZ";
  const hull = mesher();
  hull.box(0, 0.25, 0, 1.7, 0.7, 5, 0x31566b, 0.25);
  hull.box(0, 0.62, 0, 1.4, 0.1, 4.4, 0x8a6a48);
  hull.box(0, 1.3, -0.9, 1.2, 1.3, 1.5, 0xe5e1d3, 0.1);
  hull.box(0, 1.5, -1.66, 1, 0.5, 0.05, 0x16282f);
  hull.rod([0, 0.6, 1.2], [0, 3.2, 1.2], 0.05, 0x8a6a48);
  const boat = hull.finish(body.material as T.Material);
  boat.position.set(spots.boat.x, sea, spots.boat.z);
  boat.rotation.y = -PI / 2;
  root.add(rope, lorry, boat);
  // Search lights: a pale cone and a bright round patch.
  const lamps = towers.map((q) => {
    const cone = new T.Mesh(
        new T.CylinderGeometry(0.35, 3.6, 1, 28, 1, true).translate(0, -0.5, 0),
        new T.MeshBasicMaterial({
          color: 0xfff1c8,
          transparent: true,
          opacity: 0.085,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
        }),
      ),
      patch = new T.Mesh(
        new T.CircleGeometry(3.6, 40).rotateX(-PI / 2),
        new T.MeshBasicMaterial({
          color: 0xfff1c8,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
          blending: T.AdditiveBlending,
          polygonOffset: true,
          polygonOffsetFactor: -6,
          polygonOffsetUnits: -6,
        }),
      );
    root.add(cone, patch);
    return { cone, patch, from: new T.Vector3(q.x, 11, q.z) };
  });
  const to = new T.Vector3(),
    down = new T.Vector3(0, -1, 0);
  let slid = 0,
    last = 0;
  return {
    update(
      jail: Jail,
      p: { x: number; z: number },
      t: number,
      dim: number,
      night: boolean,
    ) {
      const off = hypot(p.x - rock.x, p.z - rock.z);
      root.visible = off < (low ? 560 : 1000);
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      if (!root.visible) return;
      shine.color.setScalar(0.72 + 0.28 * dim + (scene.userData.glow ?? 0));
      const open = jail.on && jail.open();
      slid += ((open ? 1 : 0) - slid) * Math.min(1, dt * 3);
      gate.position.z = g.z + slid * (gateway.w - 0.3);
      poster.position.y = jail.dug > 0 ? 2.35 : 1.35;
      poster.rotation.z = jail.dug > 0 ? 0.12 : 0;
      hole.visible = jail.dug > 0;
      hole.scale.setScalar(0.35 + jail.dug * 0.22);
      const v = jail.on ? jail.van() : undefined;
      lorry.visible = !!v;
      if (v) {
        lorry.position.set(v.x, 0, v.z);
        lorry.rotation.y = PI / 2;
      }
      rope.visible = boat.visible = jail.on && night;
      boat.position.y = sea + 0.06 * sin(t * 1.1);
      boat.rotation.z = 0.05 * sin(t * 0.8);
      lamps.forEach(({ cone, patch, from }, i) => {
        cone.visible = patch.visible = jail.on && dim > 0.4;
        if (!cone.visible) return;
        const q = jail.beam(i);
        patch.position.set(q.x, 0.06, q.z);
        to.set(q.x, 0, q.z).sub(from);
        cone.position.copy(from);
        cone.scale.set(1, to.length(), 1);
        cone.quaternion.setFromUnitVectors(down, to.normalize());
      });
    },
    dispose() {
      root.traverse((q) => {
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
