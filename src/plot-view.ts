// The bank, the casino and the planning table drawn: walls with their rooms,
// doors that open during a heist, the drill and the bags.
import * as T from "three";
import { wire } from "./mains";
import { glow, mesher, satin } from "./bodywork";
import { picture, sheets, spray } from "./hood-view";
import { bank, doors, fits, plots, type Door, type Fit } from "./plots";

const { PI, sin, cos, min, max, hypot, abs } = Math;
const brass = 0xc9a04a,
  steel = 0x9aa3a8,
  wood = 0x6b4226,
  ink = 0x1c2024,
  leaf = 0x3f6f3a;
// Walls and floors keep some light of their own indoors.
export function lit(
  o: { map?: T.Texture; color?: number; roughness?: number },
  room: T.Vector4,
  power: { value: number },
  high: number,
) {
  const m = o.map
    ? new T.MeshStandardMaterial({
        map: o.map,
        vertexColors: true,
        roughness: o.roughness ?? 0.85,
      })
    : satin();
  m.onBeforeCompile = (s) => {
    s.uniforms.room = { value: room };
    s.uniforms.lamps = power;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvSpot=(modelMatrix*vec4(position,1.)).xyz;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vSpot;uniform vec4 room;uniform float lamps;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
if(vSpot.x>room.x&&vSpot.x<room.y&&vSpot.z>room.z&&vSpot.z<room.w&&vSpot.y<${high.toFixed(2)})totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.82)*lamps;`,
      );
  };
  m.customProgramCacheKey = () => "plot" + high + !!o.map;
  return m;
}
const stones = () =>
  picture(
    512,
    256,
    (g, w, h) => {
      g.fillStyle = "#e6e2d8";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < 4; y++)
        for (let x = -1; x < 4; x++) {
          const v = 220 + Math.random() * 30;
          g.fillStyle = `rgb(${v},${v},${v - 5})`;
          g.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60);
        }
      spray(g, 5000, ["#ffffff30", "#6b665a24", "#a59f9030"], 2);
    },
    true,
  );
export const cloth = () =>
  picture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#e2dcd8";
      g.fillRect(0, 0, w, h);
      // Tall stripes as on a wall of fabric.
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#cfc7c4" : "#f4efec";
        g.fillRect(i * 32, 0, 28, h);
      }
      spray(g, 2500, ["#ffffff20", "#00000014"], 2);
    },
    true,
  );
const marble = () =>
  picture(
    512,
    512,
    (g, w, h) => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          g.fillStyle = (i + j) % 2 ? "#ece6da" : "#7d8a86";
          g.fillRect(i * 128, j * 128, 127, 127);
        }
      g.lineWidth = 1.4;
      for (let i = 0; i < 46; i++) {
        g.strokeStyle = i % 3 ? "#ffffff40" : "#4a4f4c38";
        g.beginPath();
        let x = Math.random() * w,
          y = Math.random() * h;
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++)
          g.lineTo(
            (x += (Math.random() - 0.3) * 60),
            (y += (Math.random() - 0.5) * 60),
          );
        g.stroke();
      }
    },
    true,
  );
const carpet = () =>
  picture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#4b1430";
      g.fillRect(0, 0, w, h);
      // Comets with their tails, across a dark red field.
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 128 + (j % 2) * 64 + 32,
            y = j * 128 + 64;
          g.strokeStyle = "#9a6a34";
          g.lineWidth = 6;
          for (let k = 0; k < 3; k++) {
            g.globalAlpha = 0.8 - k * 0.22;
            g.beginPath();
            g.arc(x + 26, y + 6 + k * 9, 44, PI * 1.05, PI * 1.5);
            g.stroke();
          }
          g.globalAlpha = 1;
          g.fillStyle = "#c08d46";
          g.beginPath();
          g.arc(x - 16, y + 12, 11, 0, 7);
          g.fill();
          g.fillStyle = "#2b5d6b";
          g.beginPath();
          g.arc(x + 62, y + 44, 6, 0, 7);
          g.fill();
        }
      spray(g, 7000, ["#ffffff12", "#00000022"], 2);
    },
    true,
  );
export const tiles = () =>
  picture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#8b9296";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const v = 178 + Math.random() * 22;
          g.fillStyle = `rgb(${v},${v + 3},${v + 5})`;
          g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62);
        }
      spray(g, 2500, ["#ffffff22", "#3c444820"], 2);
    },
    true,
  );
export function sign(text: string, sub: string, tone: string, back: string) {
  const map = picture(1024, 256, (g, w, h) => {
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 118px Georgia, serif";
    g.fillStyle = tone;
    g.fillText(text, w / 2, h * 0.42, w * 0.92);
    g.font = "600 40px Arial";
    g.fillText(sub, w / 2, h * 0.8, w * 0.9);
  });
  return new T.MeshBasicMaterial({ map });
}
// A screen for a machine, four in one picture.
const reels = () =>
  picture(256, 256, (g) => {
    const marks = ["7", "★", "♣", "●", "♦"],
      tones = ["#ff5a4a", "#ffd34a", "#5ce08a", "#62b8ff", "#ff7ad0"];
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * 128,
        y = (i >> 1) * 128;
      g.fillStyle = ["#2b1147", "#0f2f4c", "#4a1022", "#0e3b2c"][i];
      g.fillRect(x, y, 128, 128);
      g.fillStyle = tones[i];
      g.fillRect(x + 6, y + 8, 116, 22);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = "#fbf7ec";
        g.fillRect(x + 9 + k * 38, y + 42, 34, 54);
        g.fillStyle = tones[(i + k * 2) % 5];
        g.font = "700 34px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(marks[(i * 2 + k) % 5], x + 26 + k * 38, y + 70);
      }
      g.fillStyle = "#ffe9a8";
      g.fillRect(x + 20, y + 106, 88, 8);
    }
  });

export function plotView(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const lamps = { value: 0.3 },
    shine = wire(glow(), "color"),
    screens = new T.MeshBasicMaterial({ map: reels() }),
    signs: T.MeshBasicMaterial[] = [];
  const groups = plots.slice(0, 2).map((q, i) => {
    const group = new T.Group(),
      room = new T.Vector4(
        q.x - q.w / 2,
        q.x + q.w / 2,
        q.z - q.d / 2,
        q.z + q.d / 2,
      ),
      high = q.h + 0.02,
      m = mesher(),
      light = mesher(),
      wall = sheets(),
      floor = sheets(),
      back = sheets(),
      face = sheets();
    group.name = q.name;
    root.add(group);
    const box = m.box;
    const lie = (
      list: ReturnType<typeof sheets>,
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      tile: number,
    ) =>
      list.flat(
        (x0 + x1) / 2,
        (z0 + z1) / 2,
        x1 - x0,
        z1 - z0,
        0.03,
        0xffffff,
        tile,
      );
    if (i === 0) {
      lie(floor, 28, 72, -150, -133, 6);
      lie(back, 28, 72, -167, -150, 3);
      // The steps to the door are flat, so that nobody stumbles.
      lie(back, 29, 71, -133, -128.6, 3);
    } else {
      lie(floor, -578, -522, 322, 350, 3.4);
      lie(back, -578, -522, 350, 374, 3);
      lie(back, -558, -542, 314, 322, 3);
    }
    const mine = fits.filter(
      (f) => abs(f.x - q.x) < 50 && abs(f.z - q.z) < 50 && f.look !== "plans",
    );
    for (const f of mine) shape(f);
    function shape(f: Fit) {
      const { x, z, w, d, h, look } = f,
        lo = f.base ?? 0,
        hi = lo + h,
        paint = f.paint ?? 0xffffff;
      if (/stone|plaster|wine|velvet/.test(look)) {
        wall.walls(f, lo, hi, paint, 4, 2, false);
        if (lo) box(x, lo + 0.01, z, w, 0.03, d, paint);
        // Skirting and a frame around every doorway.
        if (!lo)
          box(x, 0.12, z, w + 0.06, 0.24, d + 0.06, i ? 0x2a1620 : 0x8d8371);
        else {
          const wide = w > d;
          box(x, lo + 0.08, z, w + 0.1, 0.16, d + 0.16, brass);
          for (const s of [-1, 1])
            box(
              wide ? x + s * (w / 2 + 0.04) : x,
              lo / 2,
              wide ? z : z + s * (d / 2 + 0.04),
              wide ? 0.14 : w + 0.16,
              lo,
              wide ? d + 0.16 : 0.14,
              brass,
            );
        }
      } else if (look === "lid") {
        box(x, lo + h / 2, z, w, h, d, paint);
        box(x, hi + 0.02, z, w - 1.2, 0.1, d - 1.2, 0x55524c);
      } else if (look === "column") {
        m.add(new T.CylinderGeometry(0.44, 0.52, h - 1, 20), 0xe5dcc8, [
          x,
          h / 2,
          z,
        ]);
        box(x, 0.25, z, 1.2, 0.5, 1.2, 0xcfc4ac);
        box(x, h - 0.25, z, 1.25, 0.5, 1.25, 0xcfc4ac);
      } else if (look === "counter") {
        box(x, 0.55, z, w, 1.1, d * 0.8, wood);
        box(x, 1.12, z, w + 0.2, 0.08, d + 0.15, 0x2f3a38);
        for (let u = -w / 2 + 1; u < w / 2; u += 2) {
          box(x + u, 0.55, z + d * 0.42, 1.6, 0.7, 0.05, 0x7d5230);
          box(x + u - 1, 1.75, z, 0.06, 1.2, 0.06, brass);
        }
        box(x, 2.35, z, w, 0.07, 0.07, brass);
        for (let u = -12; u <= 12; u += 6) {
          light.box(x + u, 2.05, z - 0.1, 0.3, 0.16, 0.3, 0xffe2a0);
          m.rod([x + u, 1.15, z - 0.1], [x + u, 2, z - 0.1], 0.03, brass);
        }
      } else if (look === "bench") {
        box(x, 0.42, z, w, 0.16, d, 0x7a2f35);
        for (const s of [-1, 1])
          box(x + s * 1.6, 0.18, z, 0.12, 0.36, d, brass);
      } else if (look === "plant") {
        m.add(new T.CylinderGeometry(0.4, 0.3, 0.7, 14), 0xb9a184, [
          x,
          0.35,
          z,
        ]);
        for (let k = 0; k < 9; k++)
          m.add(
            new T.ConeGeometry(0.13, 1.5, 5),
            k % 2 ? leaf : 0x55874a,
            [x + 0.28 * cos(k * 0.7), 1.3, z + 0.28 * sin(k * 0.7)],
            [0.4 * sin(k * 0.7), 0, -0.4 * cos(k * 0.7)],
          );
      } else if (look === "stand") {
        box(x, 0.5, z, 1.4, 1, 1.4, wood);
        box(x, 1.04, z, 1.6, 0.08, 1.6, 0x2f3a38);
        light.box(x, 1.12, z, 0.5, 0.03, 0.36, 0xfff4d6);
      } else if (look === "desk") {
        box(x, 0.74, z, w, 0.07, d, wood);
        for (const s of [-1, 1])
          box(x + s * (w / 2 - 0.25), 0.36, z, 0.42, 0.72, d * 0.85, 0x4d3524);
        box(x, 0.83, z, 0.3, 0.12, 0.2, ink);
        box(x, 1.08, z, 0.72, 0.42, 0.05, ink);
        light.box(x, 1.08, z + 0.03, 0.66, 0.36, 0.01, 0x7fc4e8);
        box(x + 0.75, 0.82, z + 0.1, 0.4, 0.08, 0.3, 0xf1ead8);
        m.add(new T.CylinderGeometry(0.26, 0.26, 0.09, 14), ink, [
          x,
          0.5,
          z + 1,
        ]);
        box(x, 0.86, z + 1.22, 0.46, 0.6, 0.08, ink);
        m.rod([x, 0, z + 1], [x, 0.5, z + 1], 0.04, steel);
      } else if (look === "cabinet") {
        box(x, h / 2, z, w, h, d, 0x6f7b80);
        for (let k = 0; k < 4; k++)
          for (let y = 0; y < 4; y++) {
            const v = z - d / 2 + 0.5 + k;
            box(
              x + w / 2 + 0.01,
              0.28 + y * 0.48,
              v,
              0.02,
              0.42,
              0.9,
              0x829096,
            );
            box(x + w / 2 + 0.04, 0.34 + y * 0.48, v, 0.03, 0.04, 0.26, brass);
          }
        // The alarm box hangs above.
        box(x - 0.1, 2.5, z - 1, 0.3, 0.6, 0.5, 0xb5332b);
        light.box(x + 0.07, 2.62, z - 1, 0.03, 0.08, 0.08, 0xff4a30);
      } else if (look === "shelf") {
        for (let y = 0; y < 5; y++)
          box(x, 0.06 + y * 0.55, z, w, 0.05, d, 0x5d666a);
        for (const s of [-1, 1])
          for (const e of [-1, 1])
            box(
              x + (e * w) / 2,
              h / 2,
              z + s * (d / 2 - 0.03),
              0.06,
              h,
              0.06,
              ink,
            );
        // Boxes of files, no two rows alike.
        for (let y = 0; y < 4; y++)
          for (let k = 0; k < d / 0.62 - 1; k++)
            if ((k * 7 + y * 3) % 11)
              box(
                x,
                0.29 + y * 0.55,
                z - d / 2 + 0.45 + k * 0.62,
                w - 0.12,
                0.36 + 0.06 * ((k + y) % 3),
                0.54,
                [0xb09468, 0x8f7a5a, 0x6c7f86, 0x7a4a4a][(k * 5 + y) % 4],
              );
      } else if (look === "boxes") {
        box(x, h / 2, z, w, h, d, 0x59646a);
        const wide = w > d,
          long = max(w, d),
          s = wide ? 1 : -1;
        for (let u = 0; u < long / 0.62 - 0.6; u++)
          for (let y = 0; y < 7; y++) {
            const t = -long / 2 + 0.34 + u * 0.62;
            box(
              wide ? x + t : x + s * (w / 2 + 0.01),
              0.24 + y * 0.355,
              wide ? z + d / 2 + 0.01 : z + t,
              wide ? 0.56 : 0.02,
              0.3,
              wide ? 0.02 : 0.56,
              (u * 3 + y) % 5 ? 0xa9b2b6 : 0x929ca1,
            );
            box(
              wide ? x + t + 0.17 : x + s * (w / 2 + 0.03),
              0.24 + y * 0.355,
              wide ? z + d / 2 + 0.03 : z + t + 0.17,
              0.05,
              0.05,
              0.05,
              brass,
            );
          }
      } else if (look === "gold") {
        box(x, 0.3, z, w, 0.12, d, steel);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            box(x + a * 0.6, 0.14, z + b * 0.4, 0.08, 0.28, 0.08, steel);
        for (let y = 0; y < 3; y++)
          for (let k = 0; k < 5 - y; k++)
            for (const s of [-1, 1])
              box(
                x + (k - (4 - y) / 2) * 0.26,
                0.42 + y * 0.115,
                z + s * 0.24,
                0.22,
                0.1,
                0.42,
                0xe3b23c,
              );
      } else if (look === "canopy") {
        box(x, lo + h / 2, z, w, h, d, 0x7b2239);
        for (let u = -w / 2 + 0.4; u < w / 2; u += 0.8) {
          light.box(
            x + u,
            lo - 0.03,
            z - d / 2 + 0.3,
            0.16,
            0.1,
            0.16,
            0xffe6a6,
          );
          light.box(
            x + u,
            lo + h / 2,
            z - d / 2 - 0.03,
            0.2,
            0.2,
            0.06,
            0xffd87a,
          );
        }
        light.box(x, lo - 0.02, z, w * 0.6, 0.04, 1.4, 0xfff0cf);
      } else if (look === "pole")
        m.add(new T.CylinderGeometry(0.17, 0.2, h, 14), brass, [x, h / 2, z]);
      else if (look === "slot") {
        const t = f.turn ?? 0,
          s = -sin(t);
        box(x, 0.45, z, 0.8, 0.9, 0.78, 0x26202c);
        box(x - s * 0.1, 1.35, z, 0.55, 0.95, 0.78, 0x3a2f45);
        box(x + s * 0.28, 0.92, z, 0.36, 0.08, 0.74, brass, 0, -s * 0.16);
        // The picture on the front, one of four.
        const k = abs(Math.round(x * 2 + z)) % 4,
          u = (k % 2) / 2,
          v = 1 - (k >> 1) / 2 - 0.5,
          fx = x + s * 0.182;
        face.quad(
          [
            [fx, 1.02, z + s * 0.35],
            [fx, 1.02, z - s * 0.35],
            [fx, 1.72, z - s * 0.35],
            [fx, 1.72, z + s * 0.35],
          ],
          [s, 0, 0],
          [
            [u, v],
            [u + 0.5, v],
            [u + 0.5, v + 0.5],
            [u, v + 0.5],
          ],
          0xffffff,
        );
        light.box(
          x - s * 0.1,
          1.86,
          z,
          0.5,
          0.08,
          0.7,
          [0xff6a4a, 0x5ce0d0, 0xffd34a, 0xd97aff][k],
        );
      } else if (look === "wheel") {
        box(x, 0.8, z, w, 0.14, d, wood);
        box(x, 0.88, z, w - 0.3, 0.03, d - 0.3, 0x1d6b45);
        for (const s of [-1, 1])
          box(x, 0.38, z + s * 1.2, 1, 0.76, 0.5, 0x3d2516);
        m.add(new T.CylinderGeometry(0.78, 0.7, 0.16, 28), wood, [
          x,
          0.97,
          z - 1.2,
        ]);
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * PI * 2;
          box(
            x + 0.55 * cos(a),
            1.06,
            z - 1.2 + 0.55 * sin(a),
            0.2,
            0.02,
            0.14,
            k ? (k % 2 ? 0xb3202c : 0x15151a) : 0x1f8a4c,
            0,
            0,
            -a,
          );
        }
        m.add(new T.ConeGeometry(0.16, 0.3, 14), brass, [x, 1.16, z - 1.2]);
        for (let k = 0; k < 6; k++)
          for (let j = 0; j < 3; j++)
            box(
              x - 0.5 + j * 0.5,
              0.9,
              z - 0.1 + k * 0.32,
              0.44,
              0.01,
              0.27,
              (k + j) % 2 ? 0xa31e2a : 0x17171c,
            );
        chips(x + 0.95, z + 0.4);
      } else if (look === "cards") {
        box(x, 0.8, z, w, 0.14, d, wood);
        box(x, 0.88, z, w - 0.28, 0.03, d - 0.28, 0x1f5f7a);
        box(x, 0.38, z, w * 0.5, 0.76, d * 0.4, 0x3d2516);
        for (let k = 0; k < 5; k++) {
          box(x - 1.2 + k * 0.6, 0.905, z + 0.4, 0.18, 0.01, 0.26, 0xfaf6ea);
          m.add(new T.CylinderGeometry(0.22, 0.22, 0.08, 12), 0x7a2f35, [
            x - 1.4 + k * 0.7,
            0.62,
            z + 1.5,
          ]);
          m.rod(
            [x - 1.4 + k * 0.7, 0, z + 1.5],
            [x - 1.4 + k * 0.7, 0.6, z + 1.5],
            0.035,
            brass,
          );
        }
        chips(x, z - 0.5);
      } else if (look === "bar") {
        box(x, 0.55, z, w, 1.1, d, 0x4b2a1a);
        box(x - 0.1, 1.15, z, w + 0.4, 0.1, d + 0.2, 0x241a1c);
        light.box(x - w / 2 - 0.02, 0.2, z, 0.03, 0.06, d, 0xff7a5a);
        for (let k = 0; k < 6; k++) {
          const v = z - 3.7 + k * 1.5;
          m.add(new T.CylinderGeometry(0.2, 0.2, 0.09, 12), 0x7a2f35, [
            x - 1.3,
            0.78,
            v,
          ]);
          m.rod([x - 1.3, 0, v], [x - 1.3, 0.75, v], 0.035, brass);
        }
      } else if (look === "bottles") {
        box(x + 0.2, h / 2, z, 0.2, h, d, 0x2a1a16);
        for (let y = 0; y < 3; y++) {
          box(x, 0.9 + y * 0.6, z, 0.5, 0.05, d, wood);
          light.box(x + 0.08, 0.95 + y * 0.6, z, 0.03, 0.03, d - 0.4, 0xffc27a);
          for (let k = 0; k < 20; k++) {
            const v = z - d / 2 + 0.4 + k * 0.43,
              tone = [0x2f7a4a, 0xb5732a, 0x7a2030, 0xd9d4c4, 0x2f5d8a][
                (k * 7 + y) % 5
              ];
            m.add(new T.CylinderGeometry(0.055, 0.06, 0.26, 8), tone, [
              x - 0.08,
              1.06 + y * 0.6,
              v,
            ]);
            m.add(new T.CylinderGeometry(0.02, 0.03, 0.12, 6), tone, [
              x - 0.08,
              1.25 + y * 0.6,
              v,
            ]);
          }
        }
      } else if (look === "safe") {
        box(x, h / 2, z, w, h, d, 0x4c565c);
        for (const s of [-1, 1]) {
          box(x + s * 0.74, 1, z - d / 2 - 0.02, 1.35, 1.8, 0.05, 0x77848a);
          m.add(
            new T.CylinderGeometry(0.17, 0.17, 0.07, 18),
            steel,
            [x + s * 0.74, 1.15, z - d / 2 - 0.08],
            [PI / 2, 0, 0],
          );
          box(x + s * 0.74, 0.8, z - d / 2 - 0.08, 0.34, 0.05, 0.06, brass);
        }
      } else if (look === "count table") {
        box(x, 0.86, z, w, 0.08, d, 0xb9c1c4);
        for (const s of [-1, 1])
          box(x + s * 1.8, 0.42, z, 0.08, 0.84, d - 0.2, steel);
        for (let k = 0; k < 9; k++)
          for (let j = 0; j < 2; j++)
            box(
              x - 1.6 + k * 0.4,
              0.95 + 0.03 * ((k * 3 + j) % 3),
              z - 0.32 + j * 0.62,
              0.3,
              0.1 + 0.06 * ((k * 3 + j) % 3),
              0.17,
              (k + j) % 4 ? 0x6f9a63 : 0x87ad78,
            );
        box(x + 1.5, 1.05, z, 0.36, 0.3, 0.4, ink);
        light.box(x + 1.5, 1.14, z + 0.21, 0.24, 0.08, 0.01, 0x8dffa0);
      }
    }
    function chips(x: number, z: number) {
      for (let k = 0; k < 6; k++)
        m.add(
          new T.CylinderGeometry(0.05, 0.05, 0.05 + 0.03 * (k % 3), 10),
          [0xc23a3a, 0x2f63b0, 0xe8e2d2, 0x23262b][k % 4],
          [x + 0.12 * (k % 3), 0.93 + 0.015 * (k % 3), z + 0.13 * (k >> 1)],
        );
    }
    // Lights under the ceiling, and what only one of the two has.
    const row = (x: number, z: number, w = 2.6, d = 0.5, tone = 0xfff1d2) => {
      light.box(x, q.h - 0.12, z, w, 0.08, d, tone);
      box(x, q.h - 0.05, z, w + 0.2, 0.1, d + 0.2, 0xa9a49a);
    };
    if (i === 0) {
      for (const x of [34, 42, 50, 58, 66])
        for (const z of [-137, -145]) row(x, z);
      for (const x of [34, 42, 54, 60, 66]) row(x, -158, 2.6, 0.5, 0xeaf4ff);
      // A clock over the counter and a carpet from the door.
      m.add(
        new T.CylinderGeometry(1, 1, 0.12, 36),
        0xf4efe0,
        [50, 6, -149.68],
        [PI / 2, 0, 0],
      );
      box(50, 6.3, -149.58, 0.07, 0.65, 0.03, ink);
      box(50.24, 6, -149.58, 0.5, 0.07, 0.03, ink);
      box(50, 0.045, -138.5, 3.2, 0.03, 11, 0x7a2430);
      for (const s of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const v = -142.8 + k * 1.7;
          m.rod([50 + s * 2.2, 0, v], [50 + s * 2.2, 1, v], 0.04, brass);
          if (k)
            m.rod(
              [50 + s * 2.2, 0.92, v - 1.7],
              [50 + s * 2.2, 0.92, v],
              0.03,
              0x8a2434,
            );
        }
      // Open glass doors on both sides of the way in.
      for (const s of [-1, 1]) {
        box(50 + s * 2.45, 1.9, -131.6, 0.08, 3.8, 0.12, brass);
        box(50 + s * 2.45, 1.9, -130.5, 0.08, 3.8, 0.12, brass);
        box(50 + s * 2.45, 0.1, -131, 0.08, 0.2, 1.1, brass);
        box(50 + s * 2.45, 3.75, -131, 0.08, 0.16, 1.1, brass);
      }
      // Tall windows, painted on the front.
      for (const x of [31.5, 38.5, 43.5, 56.5, 61.5, 68.5]) {
        box(x, 3.6, -132.68, 2.5, 4.4, 0.06, 0x8d8371);
        box(x, 3.6, -132.64, 2.2, 4.1, 0.06, 0x2c4450);
        box(x, 3.6, -132.6, 0.08, 4.1, 0.06, brass);
        for (const y of [2.6, 4.4]) box(x, y, -132.6, 2.2, 0.08, 0.06, brass);
        box(x, 3.6, -133.32, 2.2, 4.1, 0.06, 0x9fb9c0);
      }
    } else {
      for (const x of [-571, -563, -535])
        for (const z of [326, 334, 342]) row(x, z, 1.4, 1.4, 0xffd9a0);
      for (const x of [-572, -564, -548, -540, -528])
        for (const z of [356, 368]) row(x, z, 2.6, 0.5, 0xeaf4ff);
      // The chandelier behind the door: a comet of glass.
      for (let k = 0; k < 5; k++) {
        const r = 2.2 - k * 0.42,
          y = 5.6 - k * 0.36;
        m.add(
          new T.TorusGeometry(r, 0.05, 6, 32),
          brass,
          [-550, y, 332],
          [PI / 2, 0, 0],
        );
        for (let j = 0; j < 18 - k * 3; j++) {
          const a = (j / (18 - k * 3)) * PI * 2;
          light.box(
            -550 + r * cos(a),
            y - 0.16,
            332 + r * sin(a),
            0.09,
            0.24,
            0.09,
            j % 3 ? 0xfff0c8 : 0xffd27a,
          );
        }
      }
      m.rod([-550, 5.6, 332], [-550, 6.4, 332], 0.05, brass);
      // Neon lines around the house, and a comet above the door.
      const v = 321.62;
      for (const [y, tone] of [
        [5.7, 0xff5a86],
        [6.05, 0xffc84a],
      ] as const) {
        light.box(-550, y, v, 56, 0.09, 0.08, tone);
        light.box(-578.32, y, 348, 0.08, 0.09, 52, tone);
        light.box(-521.68, y, 348, 0.08, 0.09, 52, tone);
      }
      for (let k = 0; k < 26; k++) {
        const a = k / 26;
        light.box(
          -543 + k * 0.62,
          11 + sin(a * 2.4) * 2.2,
          322,
          0.5,
          0.9 * (1 - a) + 0.1,
          0.16,
          k % 2 ? 0xffc84a : 0xff8a4a,
          0,
          0.35,
        );
      }
      light.add(new T.SphereGeometry(1.1, 18, 12), 0xfff0b8, [-544, 11, 322]);
      for (const x of [-555, -545])
        m.rod([x, 6, 322.4], [x, x > -550 ? 11 : 12.4, 322.4], 0.09, ink);
      // Gilded pillars along the walls and a rail under the ceiling.
      const pillar = (x: number, z: number, w: number, d: number) => {
        box(x, 3.2, z, w, 6.4, d, 0x74283f);
        box(x, 0.5, z, w + 0.08, 0.12, d + 0.08, brass);
        box(x, 5.5, z, w + 0.1, 0.2, d + 0.1, brass);
      };
      for (let k = 0; k < 8; k++) {
        const x = -576 + k * 7.45;
        if (x < -555 || x > -545) pillar(x, 322.5, 0.7, 0.5);
        if (x < -532 || x > -525) pillar(x, 349.6, 0.7, 0.4);
      }
      for (const x of [-577.5, -522.5])
        for (const z of [328, 336, 344]) pillar(x, z, 0.5, 0.7);
      for (const z of [322.4, 349.68])
        box(-550, 6.1, z, 55.6, 0.16, 0.2, brass);
      // Curtains beside the door, and pictures on the red wall.
      for (const s of [-1, 1])
        for (let k = 0; k < 4; k++)
          m.add(new T.CylinderGeometry(0.13, 0.17, 3.9, 8), 0x8f1f34, [
            -550 + s * (3.7 + k * 0.24),
            1.95,
            322.5,
          ]);
      for (const x of [-572, -563, -545, -537]) {
        box(x, 3.4, 349.7, 3, 2, 0.06, brass);
        box(
          x,
          3.4,
          349.66,
          2.7,
          1.7,
          0.06,
          [0x24505e, 0x6b2f58, 0x8a5a24, 0x2f5d43][abs(Math.round(x)) % 4],
        );
        light.box(x, 3.5, 349.62, 0.9, 0.9, 0.03, 0xffd98a, 0, 0.78);
      }
    }
    const name = i
        ? sign("GOLDEN COMET", "CASINO · OPEN ALL NIGHT", "#ffd667", "#3a0f22")
        : sign("HARBOUR MUTUAL", "SAFE SINCE 1904", "#3b3324", "#d9cfbb"),
      board = new T.Mesh(
        new T.PlaneGeometry(i ? 15 : 17, i ? 3.4 : 1.9).rotateY(PI),
        name,
      );
    if (i) {
      board.position.set(-550, 8.6, 321.75);
      box(-550, 8.6, 322.1, 15.6, 4, 0.5, 0x2a0c1a);
    } else {
      board.rotation.y = PI;
      board.position.set(50, 9.7, -128.6);
      box(50, 9.7, -129, 19, 2.6, 0.7, 0xd0c5ae);
    }
    signs.push(wire(name, "color"));
    group.add(board);
    const wrap = (map: T.Texture, roughness: number) =>
      lit({ map, roughness }, room, lamps, high);
    for (const [part, make] of [
      [wall, () => wrap(i ? cloth() : stones(), 0.9)],
      [floor, () => wrap(i ? carpet() : marble(), i ? 0.98 : 0.35)],
      [back, () => wrap(tiles(), 0.6)],
      [face, () => screens],
    ] as const)
      if (part.size) group.add(part.finish(make()));
    const solid = m.finish(lit({}, room, lamps, high)),
      lights = light.finish(shine);
    solid.castShadow = solid.receiveShadow = true;
    group.add(solid, lights);
    return group;
  });

  // --- doors ---
  const metal = satin(),
    turning = (
      name: Door,
      build: (m: ReturnType<typeof mesher>) => void,
      hinge: [number, number],
      wide: number,
    ) => {
      const m = mesher(),
        pivot = new T.Group();
      build(m);
      const mesh = m.finish(metal);
      mesh.castShadow = mesh.receiveShadow = true;
      pivot.add(mesh);
      pivot.position.set(hinge[0], 0, hinge[1]);
      root.add(pivot);
      return { name, pivot, wide, open: 0 };
    };
  const plain = (
    m: ReturnType<typeof mesher>,
    along: "x" | "z",
    l: number,
    tone: number,
  ) => {
    const wide = along === "x";
    m.box(
      wide ? l / 2 : 0,
      1.6,
      wide ? 0 : l / 2,
      wide ? l : 0.16,
      3.2,
      wide ? 0.16 : l,
      tone,
    );
    m.box(
      wide ? l - 0.3 : 0,
      1.5,
      wide ? 0 : l - 0.3,
      wide ? 0.12 : 0.34,
      0.3,
      wide ? 0.34 : 0.12,
      brass,
    );
  };
  const leaves = [
    turning(
      "vault",
      (m) => {
        m.box(0, 1.6, 1.5, 0.5, 3.2, 3, 0x6d777c);
        m.add(
          new T.CylinderGeometry(1.36, 1.36, 0.3, 40),
          steel,
          [-0.28, 1.6, 1.5],
          [0, 0, PI / 2],
        );
        m.add(
          new T.TorusGeometry(0.52, 0.055, 8, 28),
          brass,
          [-0.56, 1.6, 1.5],
          [0, PI / 2, 0],
        );
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * PI * 2;
          m.rod(
            [-0.56, 1.6, 1.5],
            [-0.56, 1.6 + 0.52 * sin(a), 1.5 + 0.52 * cos(a)],
            0.035,
            brass,
          );
        }
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * PI * 2;
          m.add(
            new T.CylinderGeometry(0.08, 0.08, 0.12, 10),
            0x4f585d,
            [-0.46, 1.6 + 1.1 * sin(a), 1.5 + 1.1 * cos(a)],
            [0, 0, PI / 2],
          );
        }
      },
      [48, -160],
      -1.75,
    ),
    turning("staff", (m) => plain(m, "x", 2.4, 0x4a3a52), [-530, 350], -1.6),
    turning("count", (m) => plain(m, "z", 3, 0x59646a), [-556, 360], 1.6),
  ];

  // --- the drill, five bags and the table with the plans ---
  const rig = new T.Group(),
    m = mesher(),
    bit = mesher();
  m.box(0, 0.75, 0, 0.9, 0.5, 0.5, 0xd9a21e);
  m.box(-0.25, 1.05, 0, 0.3, 0.14, 0.34, ink);
  for (const s of [-1, 1]) {
    m.rod([0.2, 0.7, 0], [0.45, 0, s * 0.5], 0.04, ink);
    m.rod([-0.3, 0.7, 0], [-0.6, 0, s * 0.45], 0.04, ink);
  }
  bit.add(
    new T.CylinderGeometry(0.03, 0.1, 0.9, 8),
    steel,
    [0, 0, 0],
    [0, 0, -PI / 2],
  );
  for (let k = 0; k < 8; k++)
    bit.box(-0.3 + k * 0.09, 0, 0, 0.03, 0.17 - k * 0.012, 0.05, ink, k * 0.8);
  const spindle = bit.finish(metal);
  spindle.position.set(0.85, 0.75, 0);
  rig.add(m.finish(metal), spindle);
  rig.position.set(bank.drill.x + 0.25, 0.65, bank.drill.z);
  rig.traverse((q) => (q.castShadow = true));
  rig.visible = false;
  root.add(rig);
  const sack = mesher();
  sack.add(
    new T.CapsuleGeometry(0.2, 0.42, 5, 14),
    0x2f3b34,
    [0, 0.2, 0],
    [0, 0, PI / 2],
  );
  sack.add(new T.TorusGeometry(0.17, 0.02, 6, 16, PI), 0x14191a, [0, 0.36, 0]);
  for (const s of [-1, 1])
    sack.add(
      new T.TorusGeometry(0.2, 0.018, 6, 18),
      0x14191a,
      [s * 0.15, 0.2, 0],
      [0, PI / 2, 0],
    );
  for (let k = 0; k < 4; k++)
    sack.box(
      -0.15 + k * 0.1,
      0.4,
      0,
      0.15,
      0.06,
      0.1,
      k % 2 ? 0x7fae70 : 0xe3b23c,
      0.3 * k,
    );
  const one = sack.finish(metal),
    bags = Array.from({ length: 5 }, () => {
      const b = new T.Mesh(one.geometry, metal);
      b.castShadow = true;
      b.visible = false;
      b.scale.setScalar(1.35);
      root.add(b);
      return b;
    });
  const desk = mesher(),
    paper = picture(512, 256, (g, w, h) => {
      g.fillStyle = "#1f4f86";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#cfe4ff50";
      for (let i = 0; i < 32; i++) {
        g.strokeRect(i * 16, 0, 0.5, h);
        g.strokeRect(0, i * 16, w, 0.5);
      }
      g.strokeStyle = "#eaf3ff";
      g.lineWidth = 4;
      g.strokeRect(50, 40, 300, 176);
      g.strokeRect(50, 128, 300, 1);
      g.strokeRect(200, 128, 1, 88);
      g.setLineDash([10, 8]);
      g.strokeStyle = "#ffcf5a";
      g.beginPath();
      g.moveTo(90, 250);
      g.lineTo(90, 170);
      g.lineTo(240, 170);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = "#ff6a5a";
      g.beginPath();
      g.arc(250, 170, 9, 0, 7);
      g.fill();
      g.fillStyle = "#eaf3ff";
      g.font = "26px Arial";
      g.fillText("IN", 104, 236);
      g.fillText("5 bags", 380, 90);
      g.fillText("no coins!", 380, 126);
    }),
    plans = fits.find((f) => f.look === "plans")!;
  desk.box(0, 0.8, 0, plans.w, 0.07, plans.d, wood);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      desk.box(a * 0.98, 0.39, b * 0.44, 0.08, 0.78, 0.08, ink);
  desk.rod([0.95, 0.83, 0.35], [0.95, 1.5, 0.3], 0.025, ink);
  desk.rod([0.95, 1.5, 0.3], [0.6, 1.62, 0.05], 0.025, ink);
  desk.add(
    new T.CylinderGeometry(0.05, 0.15, 0.16, 14),
    0x2f6b4a,
    [0.56, 1.58, 0.03],
  );
  desk.add(
    new T.CylinderGeometry(0.05, 0.045, 0.12, 12),
    0xf1ead8,
    [-0.92, 0.9, -0.3],
  );
  desk.box(-0.85, 0.86, 0.3, 0.26, 0.05, 0.36, 0x8a2f35);
  const corner = new T.Group(),
    top = desk.finish(metal),
    sheet = new T.Mesh(
      new T.PlaneGeometry(1.5, 0.78).rotateX(-PI / 2).rotateY(PI),
      new T.MeshStandardMaterial({ map: paper, roughness: 0.9 }),
    );
  sheet.position.y = 0.845;
  top.castShadow = true;
  corner.add(top, sheet);
  corner.position.set(plans.x, 0, plans.z);
  root.add(corner);

  return {
    update(
      p: { x: number; z: number },
      t: number,
      dt: number,
      dim: number,
      opened: Set<Door>,
      // Whether the drill turns, and where the bags still lie.
      drilling: boolean,
      left: { x: number; z: number }[],
    ) {
      groups.forEach((g, i) => {
        const q = plots[i];
        g.visible = hypot(q.x - p.x, q.z - p.z) < 420;
      });
      lamps.value = 0.3 + 0.24 * dim;
      const bloom = scene.userData.glow ?? 0;
      shine.color.setScalar(0.8 + 0.2 * dim + bloom * 0.7);
      screens.color.setScalar(
        0.85 + 0.12 * sin(t * 7) * sin(t * 2.3) + bloom * 0.5,
      );
      signs[0].color.setScalar(0.62 + 0.2 * dim);
      signs[1].color.setScalar(0.95 + bloom * 0.6);
      for (const d of leaves) {
        const near = hypot(doors[d.name].x - p.x, doors[d.name].z - p.z) < 130;
        d.pivot.visible = near;
        d.open += ((opened.has(d.name) ? 1 : 0) - d.open) * min(1, dt * 2.2);
        d.pivot.rotation.y = d.wide * d.open;
      }
      rig.visible = drilling;
      if (drilling) {
        spindle.rotation.x = t * 40;
        rig.position.y = -0.02 + 0.008 * sin(t * 90);
      }
      bags.forEach((b, i) => {
        const q = left[i];
        b.visible = !!q;
        if (q) {
          b.position.set(q.x, 0.03, q.z);
          b.rotation.y = i * 1.3;
        }
      });
      corner.visible = hypot(plans.x - p.x, plans.z - p.z) < 160;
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
      root.removeFromParent();
    },
  };
}
