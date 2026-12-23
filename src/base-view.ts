// Buildings and grounds of the military base in Crosstown Heat.
import * as T from "three";
import { glow, mesher, satin } from "./bodywork";
import {
  barrier,
  base,
  fence,
  gap,
  gate,
  hangars,
  helipad,
  props,
} from "./crosstown";
import type { Lamp } from "./night";
import { parts } from "./parts";
import { roadSurface } from "./surfaces";

const { PI } = Math;
// Masts light the yard at night.
const masts: [number, number][] = [
  [430, 326],
  [470, 326],
  [362, 398],
  [420, 420],
  [480, 420],
  [330, 470],
  [370, 532],
  [450, 532],
  [520, 478],
  [556, 508],
  [560, 340],
  [505, 344],
];
export const lamps: Lamp[] = masts.map(([x, z]) => ({ x, y: 8.4, z }));

function canvas(
  w: number,
  h: number,
  paint: (g: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d")!);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function sign(
  text: string[],
  back: string,
  front: string,
  w: number,
  h: number,
) {
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: canvas(512, Math.round((512 * h) / w), (g) => {
        const tall = g.canvas.height;
        g.fillStyle = back;
        g.fillRect(0, 0, 512, tall);
        g.strokeStyle = front;
        g.lineWidth = 8;
        g.strokeRect(10, 10, 492, tall - 20);
        g.fillStyle = front;
        g.textAlign = "center";
        g.textBaseline = "middle";
        const size = Math.min(76, (tall - 50) / text.length);
        text.forEach((t, i) => {
          g.font = `700 ${size * (i ? 0.62 : 1)}px Arial`;
          g.fillText(t, 256, tall / 2 + (i - (text.length - 1) / 2) * size);
        });
      }),
      color: 0xd8d8d8,
    }),
  );
}
export function baseView(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const wide = base.x1 - base.x0,
    cx = (base.x0 + base.x1) / 2,
    cz = (base.z0 + base.z1) / 2;
  // Concrete slabs with worn joints and stains.
  const slab = canvas(512, 512, (g) => {
    g.fillStyle = "#8d8f88";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const v = 120 + Math.random() * 50;
      g.fillStyle = `rgba(${v},${v},${v - 6},.16)`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
    for (let i = 0; i < 9; i++) {
      const x = Math.random() * 512,
        y = Math.random() * 512,
        r = 14 + Math.random() * 40,
        s = g.createRadialGradient(x, y, 1, x, y, r);
      s.addColorStop(0, "#4a4b4726");
      s.addColorStop(1, "#4a4b4700");
      g.fillStyle = s;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.strokeStyle = "#5f615c";
    g.lineWidth = 3;
    for (const n of [1, 255]) {
      g.strokeRect(n, -9, 256, 600);
      g.strokeRect(-9, n, 600, 256);
    }
  });
  slab.wrapS = slab.wrapT = T.RepeatWrapping;
  slab.repeat.set((wide - 16) / 12, (wide - 16) / 12);
  const floor = new T.Mesh(
    new T.PlaneGeometry(wide - 16, wide - 16).rotateX(-PI / 2),
    new T.MeshStandardMaterial({ map: slab, roughness: 0.92 }),
  );
  floor.position.set(cx, 0.018, cz);
  floor.receiveShadow = true;
  root.add(floor);
  // The two roads that the missing city blocks would have carried.
  const road = roadSurface(),
    strips = new T.InstancedMesh(new T.BoxGeometry(), road.material, 2),
    o = new T.Object3D();
  [
    [base.x0, cz, 15, wide],
    [cx, base.z0, wide, 15],
  ].forEach(([x, z, w, d], i) => {
    o.position.set(x, 0.0135 + i * 0.002, z);
    o.scale.set(w, 0.012, d);
    o.updateMatrix();
    strips.setMatrixAt(i, o.matrix);
    strips.setColorAt(i, new T.Color(0x505b62));
  });
  strips.frustumCulled = false;
  strips.receiveShadow = true;
  root.add(strips);
  const paint = parts(root),
    line = (x: number, z: number, w: number, d: number, c: number, y = 0.03) =>
      paint.box(x, y, z, w, 0.012, d, c);
  for (let i = 0; i < 38; i++) {
    const at = base.x0 + 8 + i * 8;
    if (Math.abs((at % 100) - 50) > 41) continue;
    line(base.x0, at, 0.14, 3.5, 0xf5c86f);
    line(at, base.z0, 3.5, 0.14, 0xf5c86f);
  }
  // Lanes inside, a runway and the helicopter pad.
  line(gate.x, 368, 9, 124, 0x3f4446, 0.024);
  line(450, 484, 240, 8, 0x3f4446, 0.0235);
  line(450, 560, 262, 30, 0x34393b, 0.025);
  for (let i = 0; i < 15; i++) line(338 + i * 16, 560, 8, 0.6, 0xe9ece4);
  for (const s of [-1, 1]) {
    line(450, 560 + s * 13.6, 258, 0.4, 0xe9ece4);
    for (let i = 0; i < 6; i++) {
      line(326, 560 + s * (1.6 + i * 2), 9, 1, 0xe9ece4);
      line(574, 560 + s * (1.6 + i * 2), 9, 1, 0xe9ece4);
    }
    line(gate.x + s * 4.3, 368, 0.16, 120, 0xd9b23a);
  }
  line(helipad.x - 2, helipad.z, 0.9, 7, 0xf2f2ea, 0.05);
  line(helipad.x + 2, helipad.z, 0.9, 7, 0xf2f2ea, 0.05);
  line(helipad.x, helipad.z, 4, 0.9, 0xf2f2ea, 0.05);
  paint.finish().receiveShadow = true;
  const pad = new T.Mesh(
    new T.CircleGeometry(helipad.r, 48).rotateX(-PI / 2),
    new T.MeshStandardMaterial({ color: 0x3c4244, roughness: 0.9 }),
  );
  pad.position.set(helipad.x, 0.034, helipad.z);
  pad.receiveShadow = true;
  const ring = new T.Mesh(
    new T.RingGeometry(helipad.r - 1.2, helipad.r - 0.6, 48).rotateX(-PI / 2),
    new T.MeshStandardMaterial({ color: 0xf0c437 }),
  );
  ring.position.set(helipad.x, 0.045, helipad.z);
  root.add(pad, ring);

  // Buildings share one mesh, lit windows another.
  const m = mesher(),
    light = mesher(),
    wall = 0xa39c80,
    trim = 0x5c5c48,
    dark = 0x2a2e2b,
    warm = 0xffdf9e,
    steel = 0x7f8783;
  for (const b of props) {
    const { x, z, w, d, h, look } = b,
      low = b.base ?? 0;
    if (look === "fence") continue;
    if (look === "barrack") {
      m.box(x, 0.2, z, w + 0.5, 0.4, d + 0.5, trim);
      m.box(x, 2.1, z, w, 4.2, d, wall);
      // A pitched roof of two leaning sheets.
      for (const s of [-1, 1])
        m.box(
          x,
          4.75,
          z + s * d * 0.255,
          w + 1,
          0.16,
          d * 0.56,
          0x5a6a58,
          s * 0.21,
        );
      for (const s of [-1, 1]) {
        for (let i = -3; i <= 3; i++) {
          if (!i) continue;
          m.box(
            x + i * 4.6,
            2.3,
            z + s * (d / 2 + 0.03),
            1.9,
            1.35,
            0.08,
            dark,
          );
          light.box(
            x + i * 4.6,
            2.3,
            z + s * (d / 2 + 0.075),
            1.7,
            1.15,
            0.02,
            (i + z) % 3 ? 0x38444a : warm,
          );
        }
        m.box(x, 1.3, z + s * (d / 2 + 0.05), 1.5, 2.5, 0.1, 0x3f4f3c);
        m.box(x, 2.8, z + s * (d / 2 + 0.6), 2.2, 0.1, 1.3, trim);
      }
    } else if (look === "command" && h > 15) {
      m.box(x, 15.3, z, w, 5, d, 0x8b8a78);
      light.box(x, 15.9, z, w + 0.1, 1.5, d + 0.1, 0x9fd6e8);
      m.box(x, 18, z, w + 1, 0.4, d + 1, trim);
      m.rod([x - 5, 18, z], [x - 5, 26, z], 0.09, steel);
      m.rod([x + 5, 18, z - 2], [x + 5, 23, z - 2], 0.07, steel);
      light.box(x - 5, 26, z, 0.3, 0.3, 0.3, 0xff3b2f);
    } else if (look === "command") {
      m.box(x, h / 2, z, w, h, d, wall);
      m.box(x, h + 0.2, z, w + 0.6, 0.5, d + 0.6, trim);
      for (let f = 0; f < 3; f++)
        for (const s of [-1, 1]) {
          for (let i = -7; i <= 7; i++) {
            if (!f && s > 0 && Math.abs(i) < 2) continue;
            const lit = (i * 7 + f * 5 + s * 3) % 4 === 0;
            m.box(
              x + i * 2.4,
              2.4 + f * 4,
              z + s * (d / 2 + 0.03),
              1.7,
              1.9,
              0.08,
              dark,
            );
            light.box(
              x + i * 2.4,
              2.4 + f * 4,
              z + s * (d / 2 + 0.08),
              1.5,
              1.7,
              0.02,
              lit ? warm : 0x3c5058,
            );
          }
        }
      m.box(x, 1.7, z + d / 2 + 0.06, 5, 3.4, 0.1, dark);
      m.box(x, 3.7, z + d / 2 + 1.5, 7, 0.24, 3.2, trim);
      for (const s of [-1, 1])
        m.rod(
          [x + s * 3.2, 0, z + d / 2 + 2.9],
          [x + s * 3.2, 3.6, z + d / 2 + 2.9],
          0.12,
          steel,
        );
    } else if (look === "armoury") {
      m.box(x, h / 2, z, w, h, d, 0x6f7565);
      m.box(x, h + 0.15, z, w + 0.5, 0.4, d + 0.5, trim);
      for (let i = -5; i <= 5; i++)
        m.box(x + i * 2.2, h / 2, z + d / 2 + 0.06, 0.28, h, 0.16, 0x5b6153);
      m.box(x, 1.6, z + d / 2 + 0.16, 3.6, 3.2, 0.1, 0x2f3a30);
      for (let i = 0; i < 5; i++)
        m.box(x, 0.4 + i * 0.6, z + d / 2 + 0.22, 3.5, 0.06, 0.04, steel);
      light.box(x, 3.6, z + d / 2 + 0.3, 1.5, 0.16, 0.16, 0xffe7b8);
    } else if (look === "hangar") {
      m.box(x, h / 2, z, w, h, d, 0x77806c);
    } else if (look === "roof") {
      // A shallow barrel vault over the walls.
      const n = 11,
        rib = (i: number) => {
          const a = (i / n) * PI;
          return [-Math.cos(a) * (w / 2 + 0.3), Math.sin(a) * 3.2];
        };
      for (let i = 0; i < n; i++) {
        const [ax, ay] = rib(i),
          [bx, by] = rib(i + 1);
        m.box(
          x + (ax + bx) / 2,
          low + (ay + by) / 2,
          z,
          Math.hypot(bx - ax, by - ay) + 0.12,
          0.22,
          d,
          i % 2 ? 0x66705d : 0x6e7864,
          0,
          Math.atan2(by - ay, bx - ax),
        );
      }
      m.box(x, low - 0.2, z + d / 2 - 0.4, w, 0.9, 0.6, trim);
      for (let i = -2; i <= 2; i++)
        light.box(x + i * 6.4, low - 0.9, z, 2.6, 0.08, 0.4, 0xfff0cc);
    } else if (look === "fuel") {
      m.add(new T.CylinderGeometry(w / 2, w / 2, h, 32), 0xc9cabd, [
        x,
        h / 2,
        z,
      ]);
      m.add(new T.CylinderGeometry(0.4, w / 2, 0.9, 32), 0xb5b7aa, [
        x,
        h + 0.45,
        z,
      ]);
      m.add(
        new T.CylinderGeometry(w / 2 + 0.03, w / 2 + 0.03, 0.7, 32, 1, true),
        0xb3392a,
        [x, h * 0.7, z],
      );
      for (let i = 0; i < 12; i++)
        m.box(x - w / 2 - 0.12, 0.6 + i * 0.6, z, 0.06, 0.05, 0.6, steel);
    } else if (look === "tower") {
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          m.rod(
            [x + s * 1.6, 0, z + t * 1.6],
            [x + s * 1.2, 7, z + t * 1.2],
            0.12,
            dark,
          );
      for (let i = 0; i < 3; i++)
        for (const s of [-1, 1]) {
          m.rod(
            [x - 1.5, i * 2.3, z + s * 1.5],
            [x + 1.5, i * 2.3 + 2.3, z + s * 1.5],
            0.06,
            steel,
          );
          m.rod(
            [x + s * 1.5, i * 2.3, z + 1.5],
            [x + s * 1.5, i * 2.3 + 2.3, z - 1.5],
            0.06,
            steel,
          );
        }
      m.box(x, 7.1, z, 3.8, 0.24, 3.8, trim);
      for (const s of [-1, 1]) {
        m.box(x + s * 1.8, 7.8, z, 0.12, 1.2, 3.7, 0x6d745f);
        m.box(x, 7.8, z + s * 1.8, 3.7, 1.2, 0.12, 0x6d745f);
        for (const t of [-1, 1])
          m.rod(
            [x + s * 1.7, 8.3, z + t * 1.7],
            [x + s * 1.7, 9.7, z + t * 1.7],
            0.07,
            dark,
          );
      }
      m.box(x, 9.8, z, 4.4, 0.2, 4.4, 0x4c5a49);
      light.box(x, 9.55, z, 0.7, 0.2, 0.7, 0xfff2cf);
    } else if (look === "power") {
      m.box(x, 1, z, w, 2, d, 0x6f8a86);
      m.box(x, 2.05, z, w + 0.2, 0.12, d + 0.2, dark);
      m.box(x, 1.05, z + d / 2 + 0.03, w - 0.3, 1.6, 0.05, 0x5b726e);
      m.box(x - 0.3, 1.35, z + d / 2 + 0.07, 0.4, 0.36, 0.03, 0xf0c437);
      light.box(x + 0.5, 1.6, z + d / 2 + 0.07, 0.12, 0.12, 0.04, 0x54ff8a);
      m.rod([x, 2, z], [x, 4.6, z], 0.06, steel);
    } else if (look === "booth") {
      m.box(x, 0.6, z, w, 1.2, d, 0xb9b293);
      m.box(x, 1.75, z, w - 0.1, 1.1, d - 0.1, 0x24343a);
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          m.box(
            x + s * (w / 2 - 0.08),
            1.7,
            z + t * (d / 2 - 0.08),
            0.16,
            1.2,
            0.16,
            0xb9b293,
          );
      m.box(x, 2.45, z, w + 0.9, 0.2, d + 0.9, trim);
      light.box(x, 2.3, z, 1.2, 0.08, 1.2, 0xfff0cc);
    } else if (look === "barrier") {
      const turn = d > w,
        n = Math.max(w, d);
      m.box(x, 0.2, z, turn ? 0.75 : n, 0.4, turn ? n : 0.75, 0xa7a89f);
      m.box(x, 0.66, z, turn ? 0.36 : n, 0.8, turn ? n : 0.36, 0xb4b5ab);
      for (let i = 0; i < 4; i++) {
        const at = (i - 1.5) * (n / 4);
        m.box(
          x + (turn ? 0 : at),
          0.84,
          z + (turn ? at : 0),
          turn ? 0.38 : n / 8,
          0.3,
          turn ? n / 8 : 0.38,
          0xc9a227,
        );
      }
    } else {
      // Containers in three colours.
      const c = [0x4a5b3d, 0x6b4a34, 0x3d5058][Number(look.at(-1)) || 0],
        turn = d > w,
        n = Math.max(w, d);
      m.box(x, h / 2, z, w - 0.1, h - 0.1, d - 0.1, c);
      for (let i = 0; i < 12; i++) {
        const at = (i - 5.5) * (n / 12.4);
        for (const s of [-1, 1])
          m.box(
            x + (turn ? s * (w / 2 - 0.03) : at),
            h / 2,
            z + (turn ? at : s * (d / 2 - 0.03)),
            turn ? 0.07 : 0.17,
            h - 0.36,
            turn ? 0.17 : 0.07,
            c,
          );
      }
      for (const y of [0.06, h - 0.06]) m.box(x, y, z, w, 0.12, d, dark);
    }
  }
  for (const [x, z] of masts) {
    m.rod([x, 0, z], [x, 8.6, z], 0.09, dark);
    m.box(x, 8.6, z, 1.5, 0.2, 0.36, dark);
    light.box(x, 8.47, z, 1.3, 0.06, 0.28, 0xfff1cc);
  }
  // Fence posts, a rail and wire on top.
  const wire = props.filter((b) => b.look === "fence");
  for (const b of wire) {
    const along = b.w > b.d,
      n = along ? b.w : b.d,
      count = Math.max(1, Math.round(n / 4.2));
    for (let i = 0; i <= count; i++) {
      const at = (i / count - 0.5) * n,
        x = b.x + (along ? at : 0),
        z = b.z + (along ? 0 : at);
      m.rod([x, 0, z], [x, 3.7, z], 0.055, steel, 6);
      m.rod(
        [x, 3.7, z],
        [
          x + (along ? 0 : Math.sign(b.x - cx) * 0.45),
          4.2,
          z + (along ? Math.sign(b.z - cz) * 0.45 : 0),
        ],
        0.04,
        steel,
        5,
      );
    }
    for (const y of [0.12, 3.66])
      m.rod(
        [b.x - (along ? n / 2 : 0), y, b.z - (along ? 0 : n / 2)],
        [b.x + (along ? n / 2 : 0), y, b.z + (along ? 0 : n / 2)],
        0.03,
        steel,
        5,
      );
  }
  const solid = m.finish(satin());
  solid.castShadow = solid.receiveShadow = true;
  const shine = glow();
  root.add(solid, light.finish(shine));
  const mesh = canvas(64, 64, (g) => {
    g.strokeStyle = "#a8b0ab";
    g.lineWidth = 4.4;
    g.beginPath();
    for (const [a, b, c, d] of [
      [-4, 28, 36, 68],
      [28, -4, 68, 36],
      [-4, 36, 36, -4],
      [28, 68, 68, 28],
    ]) {
      g.moveTo(a, b);
      g.lineTo(c, d);
    }
    g.stroke();
  });
  mesh.wrapS = mesh.wrapT = T.RepeatWrapping;
  const links = new T.MeshStandardMaterial({
    map: mesh,
    transparent: true,
    side: T.DoubleSide,
    roughness: 0.6,
    metalness: 0.4,
    depthWrite: false,
  });
  for (const b of wire) {
    const along = b.w > b.d,
      n = along ? b.w : b.d,
      g = new T.PlaneGeometry(n, 3.55),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * n) / 0.34, (uv.getY(i) * 3.55) / 0.34);
    const sheet = new T.Mesh(g, links);
    sheet.position.set(b.x, 1.88, b.z);
    if (!along) sheet.rotation.y = PI / 2;
    root.add(sheet);
  }
  // Torn mesh at the gap shows the way in.
  for (const s of [-1, 1]) {
    const g = new T.PlaneGeometry(1.1, 3.4),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * 3.2, uv.getY(i) * 10);
    const flap = new T.Mesh(g, links);
    flap.position.set(gap.x + 0.4, 1.8, gap.z + s * (gap.wide / 2 + 0.15));
    flap.rotation.y = s * 0.45;
    root.add(flap);
  }
  // The barrier arm turns on its post.
  const arm = new T.Group(),
    bar = parts(arm);
  for (let i = 0; i < 10; i++)
    bar.box(
      0.55 + i * 1.08,
      0,
      0,
      1.08,
      0.13,
      0.1,
      i % 2 ? 0xf3f1ea : 0xc0281e,
    );
  bar.box(-0.4, 0, 0, 0.7, 0.4, 0.3, dark);
  bar.finish().castShadow = true;
  arm.position.set(barrier.x - barrier.w / 2, 1.05, barrier.z);
  root.add(arm);
  const words: [T.Mesh, number, number, number, number][] = [
    [
      sign(
        ["RESTRICTED", "ARMY VEHICLES ONLY"],
        "#7c1c16",
        "#ffffff",
        4.4,
        1.7,
      ),
      gate.x + 9,
      2.2,
      fence.z0 - 0.35,
      PI,
    ],
    [sign(["ARMOURY"], "#2b332a", "#f0d58a", 4.6, 0.8), 450, 5, 437.75, 0],
    [
      sign(["FORT HALLOW", "COMMAND"], "#2b332a", "#e8ead8", 7, 1.7),
      540,
      5.2,
      360.25,
      0,
    ],
    ...hangars.map((h, i): [T.Mesh, number, number, number, number] => [
      sign(["HANGAR " + (i + 1)], "#2b332a", "#e8ead8", 5, 0.75),
      h.x,
      h.h - 0.15,
      h.z + h.d / 2 - 0.05,
      0,
    ]),
  ];
  for (const [s, x, y, z, turn] of words) {
    s.position.set(x, y, z);
    s.rotation.y = turn;
    root.add(s);
  }
  let lift = 0;
  return {
    root,
    // `open` runs from 0 to 1. A broken arm lies on the ground.
    update(
      x: number,
      z: number,
      open: number,
      broken: boolean,
      dt: number,
      bloom: number,
    ) {
      root.visible = Math.hypot(x - cx, z - cz) < 520;
      if (!root.visible) return;
      road.damp.value = scene.userData.wet ?? 0;
      lift += ((open > 0 ? 1.35 : 0) - lift) * Math.min(1, dt * 4);
      arm.rotation.set(0, broken ? -0.7 : 0, broken ? 0 : lift);
      arm.position.y = broken ? 0.12 : 1.05;
      shine.color.setScalar(1 + bloom);
    },
    dispose() {
      root.traverse((q) => {
        if (!(q instanceof T.Mesh)) return;
        q.geometry.dispose();
        const list = Array.isArray(q.material) ? q.material : [q.material];
        for (const k of list) {
          k.map?.dispose();
          k.dispose();
        }
      });
    },
  };
}
