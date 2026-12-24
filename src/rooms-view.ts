// The shops, the club, the works yard and the villa drawn, inside and out.
import * as T from "three";
import { glow, mesher, pane, satin } from "./bodywork";
import { holdings } from "./estate";
import { palms, picture, sheets, spray } from "./hood-view";
import { cloth, lit, sign, tiles } from "./plot-view";
import { club, fitted, sites } from "./rooms";
import type { Fit } from "./walls";

const { PI, sin, cos, min, max, hypot, abs, floor } = Math;
const brass = 0xc9a04a,
  steel = 0x9aa3a8,
  wood = 0x7a5233,
  dark = 0x1c2024,
  leaf = 0x4a7d43,
  cream = 0xf1ead8;
const planks = () =>
  picture(
    512,
    512,
    (g, w, h) => {
      for (let y = 0; y < 8; y++)
        for (let x = -1; x < 3; x++) {
          const v = Math.random() * 26;
          g.fillStyle = `rgb(${172 + v},${128 + v},${88 + v * 0.8})`;
          g.fillRect(x * 256 + (y % 2) * 128, y * 64, 254, 62);
        }
      g.strokeStyle = "#5b3a2030";
      for (let i = 0; i < 160; i++) {
        const x = Math.random() * w,
          y = Math.random() * h;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 40 + Math.random() * 90, y + Math.random() * 3);
        g.stroke();
      }
    },
    true,
  );
const plaster = () =>
  picture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#eeebe6";
      g.fillRect(0, 0, w, h);
      spray(g, 7000, ["#ffffff38", "#8a847a1c", "#c9c2b630"], 3);
    },
    true,
  );
const slabs = () =>
  picture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#77736c";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const v = 176 + Math.random() * 34;
          g.fillStyle = `rgb(${v},${v - 4},${v - 11})`;
          g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
        }
      spray(g, 9000, ["#ffffff22", "#4c463c22"], 2);
    },
    true,
  );
const labels: Record<string, [string, string, string, string]> = {
  "Longshot arms": ["LONGSHOT ARMS", "COURT BRANCH", "#ffb27d", "#2b211b"],
  "Second Skin": [
    "SECOND SKIN",
    "CLOTHES FOR EVERY ESCAPE",
    "#6e2850",
    "#f1dfea",
  ],
  "Slow Noodles": [
    "SLOW NOODLES",
    "OPEN UNTIL THE POT IS EMPTY",
    "#ffe3a1",
    "#6b1d18",
  ],
  "Blue Hour": [
    "BLUE HOUR",
    "DANCE · DRINKS · NO REGRETS",
    "#9fe0ff",
    "#0d1030",
  ],
  "Lantern Lock-up": [
    "LANTERN LOCK-UP",
    "FOUR PLACES · DAY AND NIGHT",
    "#ffe2b0",
    "#4a2f24",
  ],
  "Magpie Cabs": ["MAGPIE CABS", "WE KNOW A SHORTCUT", "#17191c", "#f0c23c"],
  "Second Spring": ["SECOND SPRING", "CARS WITH A PAST", "#17395c", "#eef1f3"],
};
const floors: Record<string, "planks" | "tiles" | "slabs"> = {
  "Slow Noodles": "tiles",
  "Blue Hour": "slabs",
  "Lantern Lock-up": "slabs",
  "Magpie Cabs": "tiles",
  "Second Spring": "tiles",
  "Villa garage": "slabs",
};
const goods = [
  0xd8574a, 0x3f7f9f, 0xe3b23c, 0x4f8a5b, 0x8a5aa8, 0xf0e6d2, 0x2f3b4a,
  0xd98a4a,
];

export function roomsView(scene: T.Scene) {
  const root = new T.Group(),
    shine = glow(),
    glass = pane(),
    metal = satin(),
    lamps = { value: 0.3 },
    dusk = { value: 0.2 },
    maps = {
      planks: planks(),
      tiles: tiles(),
      slabs: slabs(),
      wall: plaster(),
      cloth: cloth(),
    };
  scene.add(root);
  glass.opacity = 0.32;
  const signs: T.MeshBasicMaterial[] = [];
  // A thing of a shop, drawn around its solid block.
  function shape(
    f: Fit,
    m: ReturnType<typeof mesher>,
    light: ReturnType<typeof mesher>,
    clear: ReturnType<typeof mesher>,
    wall: ReturnType<typeof sheets>,
    top: ReturnType<typeof mesher>,
  ) {
    const { x, z, w, d, h, look } = f,
      lo = f.base ?? 0,
      hi = lo + h,
      paint = f.paint ?? 0xffffff,
      box = m.box,
      wide = w > d;
    if (look === "wall") {
      wall.walls(f, lo, hi, paint, 4, 4, false);
      if (lo) box(x, lo + 0.05, z, w + 0.04, 0.1, d + 0.08, dark);
      else box(x, 0.1, z, w + 0.05, 0.2, d + 0.05, dark);
      return;
    }
    if (look === "roof") {
      // The ceiling takes no shadows, or it would show stripes.
      top.box(x, lo + h / 2, z, w, h, d, 0x6d6a64);
      top.box(
        x,
        lo - 0.02,
        z,
        w - 0.5,
        0.04,
        d - 0.5,
        f.site === "Blue Hour" ? 0x1a1d38 : 0xd9d5cc,
      );
      box(x, hi + 0.04, z, w + 0.1, 0.1, d + 0.1, 0xd9d5cc);
      box(x + w * 0.22, hi + 0.6, z + d * 0.15, 2.2, 1.1, 1.6, 0x8c9296);
      // The lamps of the room hang below it.
      const n = max(2, floor(w / 5));
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1])
          if (f.site !== "Blue Hour")
            light.box(
              x + ((i + 0.5) / n - 0.5) * (w - 2),
              lo - 0.07,
              z + s * d * 0.22,
              1.6,
              0.05,
              0.3,
              0xfff1d2,
            );
      return;
    }
    if (look === "pane") {
      clear.box(x, h / 2, z, w, h, d * 0.4, 0xa9c8d2);
      const long = max(w, d),
        n = max(1, Math.round(long / 2.6));
      for (let i = 0; i <= n; i++) {
        const u = (i / n - 0.5) * long;
        box(wide ? x + u : x, h / 2, wide ? z : z + u, 0.09, h, 0.09, dark);
      }
      box(x, 0.12, z, wide ? w : 0.2, 0.24, wide ? 0.2 : d, dark);
      return;
    }
    if (look === "canopy") {
      box(x, lo + h / 2, z, w, h, d, 0x12142b);
      for (let i = 0; i < 24; i++)
        light.box(
          x - w / 2 + 0.4 + (i * (w - 0.8)) / 23,
          lo - 0.03,
          z - d / 2 + 0.2,
          0.18,
          0.06,
          0.18,
          0x9fe0ff,
        );
      light.box(x, lo + h / 2, z - d / 2 - 0.03, w, 0.08, 0.04, 0xff5fc0);
    } else if (look === "pillar") {
      box(x, h / 2, z, 0.6, h, 0.6, 0x1d2145);
      light.box(x, h / 2, z - 0.33, 0.1, h, 0.04, 0x58c8ff);
    } else if (look === "counter" || look === "till" || look === "bar") {
      const club = look === "bar";
      box(x, h / 2, z, w * 0.92, h, d * 0.92, club ? 0x20254f : wood);
      box(x, h - 0.02, z, w + 0.1, 0.08, d + 0.14, club ? 0x5a6ae0 : 0x2f3a38);
      if (club) {
        light.box(x - w / 2 - 0.02, 0.25, z, 0.05, 0.07, d, 0x58c8ff);
        for (let u = -d / 2 + 1; u < d / 2; u += 1.5) {
          m.rod([x - 1.3, 0, z + u], [x - 1.3, 0.72, z + u], 0.04, steel);
          m.add(new T.CylinderGeometry(0.2, 0.2, 0.09, 14), 0xb03a6a, [
            x - 1.3,
            0.76,
            z + u,
          ]);
          if (u % 3 < 1)
            m.add(new T.CylinderGeometry(0.05, 0.035, 0.16, 8), 0xe3b23c, [
              x - 0.2,
              h + 0.08,
              z + u + 0.4,
            ]);
        }
      } else {
        const long = max(w, d);
        for (let u = -long / 2 + 0.8; u < long / 2; u += 1.6)
          box(
            wide ? x + u : x,
            h * 0.5,
            wide ? z - d * 0.47 : z + u,
            wide ? 1.3 : w * 0.95,
            h * 0.62,
            wide ? 0.05 : 1.3,
            0x8d6340,
          );
        box(x + (wide ? long / 2 - 0.8 : 0), h + 0.16, z, 0.5, 0.3, 0.4, dark);
      }
    } else if (look === "guns") {
      box(x, h / 2, z, w, h, d * 0.5, 0x3a3029);
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 9; k++) {
          const u = x - w / 2 + 1.4 + k * 1.9,
            y = 1.15 + r * 0.66,
            v = z - d / 2 - 0.02,
            long = 0.75 + 0.25 * ((k + r) % 3);
          box(u, y, v, long, 0.07, 0.06, dark);
          box(
            u - long * 0.42,
            y - 0.06,
            v,
            0.3,
            0.13,
            0.05,
            (k + r) % 2 ? wood : 0x2b3034,
          );
          box(u - 0.05, y - 0.11, v, 0.07, 0.17, 0.05, 0x2b3034);
          box(u, y - 0.16, v + 0.03, 0.03, 0.05, 0.12, brass);
        }
      light.box(x, h - 0.12, z - d / 2 - 0.2, w - 1, 0.06, 0.1, 0xffe2b8);
    } else if (look === "case") {
      box(x, 0.38, z, w, 0.76, d, 0x3a3029);
      clear.box(x, 0.92, z, w, 0.3, d, 0xbfe0e8);
      for (let k = 0; k < 3; k++) {
        box(x, 0.8, z - d / 2 + 0.5 + k * 0.9, 0.42, 0.06, 0.14, dark, 0, 0.5);
        box(x + 0.1, 0.8, z - d / 2 + 0.62 + k * 0.9, 0.12, 0.05, 0.2, wood);
      }
    } else if (look === "rail") {
      for (const s of [-1, 1]) {
        m.rod([x + (s * w) / 2, 0, z], [x + (s * w) / 2, 1.5, z], 0.035, steel);
        box(x + (s * w) / 2, 0.03, z, 0.08, 0.06, d, steel);
      }
      m.rod([x - w / 2, 1.5, z], [x + w / 2, 1.5, z], 0.03, steel);
      for (let k = 0; k < 13; k++) {
        const u = x - w / 2 + 0.25 + k * 0.26,
          tone = goods[(k * 3 + floor(abs(x + z))) % goods.length],
          l = 0.72 + 0.14 * (k % 3);
        box(u, 1.42 - l / 2, z, 0.1, l, 0.5, tone, 0, 0.12 * ((k % 3) - 1));
      }
    } else if (look === "mirror") {
      box(x, h / 2, z, w, h, d * 0.6, brass);
      box(x, h / 2, z - 0.2, w - 0.24, h - 0.24, 0.04, 0xcfe2e8);
      light.box(x, h + 0.08, z - 0.2, w, 0.06, 0.08, 0xfff1d2);
    } else if (look === "shelves") {
      const long = max(w, d);
      for (let y = 0; y < 5; y++)
        box(x, 0.08 + y * ((h - 0.1) / 4), z, w, 0.05, d, wood);
      for (const s of [-1, 1])
        box(
          wide ? x + (s * w) / 2 : x,
          h / 2,
          wide ? z : z + (s * d) / 2,
          wide ? 0.06 : w,
          h,
          wide ? d : 0.06,
          wood,
        );
      for (let y = 0; y < 4; y++)
        for (let u = -long / 2 + 0.35; u < long / 2 - 0.2; u += 0.52) {
          const n = floor(abs(u * 7) + y * 3);
          if (n % 5 === 0) continue;
          const tall = 0.14 + 0.07 * (n % 4);
          box(
            wide ? x + u : x,
            0.12 + y * ((h - 0.1) / 4) + tall / 2,
            wide ? z : z + u,
            wide ? 0.36 : w * 0.7,
            tall,
            wide ? d * 0.7 : 0.36,
            goods[n % goods.length],
          );
        }
    } else if (look === "noodle bar") {
      box(x, h / 2, z, w, h, d * 0.7, 0x5d2a20);
      box(x, h, z, w + 0.2, 0.09, d + 0.1, 0xb98a55);
      for (let u = -w / 2 + 1; u < w / 2; u += 1.5) {
        m.rod([x + u, 0, z - 1.05], [x + u, 0.6, z - 1.05], 0.04, dark);
        m.add(new T.CylinderGeometry(0.21, 0.21, 0.09, 14), 0xd8a24a, [
          x + u,
          0.64,
          z - 1.05,
        ]);
        m.add(new T.CylinderGeometry(0.17, 0.1, 0.12, 14), cream, [
          x + u + 0.3,
          h + 0.1,
          z - 0.1,
        ]);
        m.add(new T.CylinderGeometry(0.14, 0.14, 0.02, 12), 0xd98a3a, [
          x + u + 0.3,
          h + 0.155,
          z - 0.1,
        ]);
        // Paper lanterns above the bar.
        light.add(
          new T.SphereGeometry(0.24, 12, 9),
          0xff8a4a,
          [x + u, 2.75, z - 0.3],
          [0, 0, 0],
          [1, 1.15, 1],
        );
        m.rod([x + u, 3, z - 0.3], [x + u, 4.6, z - 0.3], 0.012, dark);
      }
    } else if (look === "stoves") {
      box(x, h / 2, z, w, h, d, steel);
      for (let u = -w / 2 + 1.2; u < w / 2; u += 2.3) {
        m.add(new T.CylinderGeometry(0.36, 0.33, 0.42, 18), 0x6d777c, [
          x + u,
          h + 0.21,
          z,
        ]);
        light.add(
          new T.TorusGeometry(0.3, 0.025, 6, 18),
          0xff9a3c,
          [x + u, h + 0.03, z],
          [PI / 2, 0, 0],
        );
        box(x + u, 2.7, z + 0.1, 1.7, 0.5, 0.9, 0x7d878c);
      }
    } else if (look === "table") {
      box(x, h - 0.04, z, w, 0.07, d, f.site === "Blue Hour" ? dark : wood);
      m.rod([x, 0, z], [x, h - 0.05, z], 0.06, steel);
      m.add(new T.CylinderGeometry(0.3, 0.32, 0.04, 16), steel, [x, 0.02, z]);
      if (f.site === "Slow Noodles")
        for (const s of [-1, 1]) {
          box(x + s * 1.15, 0.45, z, 0.42, 0.06, 0.42, 0xd8a24a);
          box(x + s * 1.34, 0.75, z, 0.05, 0.55, 0.42, 0xd8a24a);
          for (const e of [-1, 1])
            box(x + s * 1.15, 0.22, z + e * 0.17, 0.36, 0.44, 0.04, dark);
          m.add(new T.CylinderGeometry(0.16, 0.09, 0.11, 12), cream, [
            x + s * 0.45,
            h + 0.05,
            z,
          ]);
        }
      else
        light.add(new T.CylinderGeometry(0.06, 0.05, 0.1, 10), 0xffb45a, [
          x,
          h + 0.05,
          z,
        ]);
    } else if (look === "sofa") {
      const tone =
        f.site === "Blue Hour"
          ? 0x7a2a66
          : f.site === "Villa Ondine"
            ? 0xd9c7a6
            : 0x35596b;
      box(x, 0.24, z, w, 0.36, d, tone);
      box(x, 0.46, z, w - 0.1, 0.14, d - 0.1, tone);
      // The back stands towards the nearest wall.
      const q = sites.find((q) => q.name === f.site)!;
      if (wide) {
        const s = z > q.z ? 1 : -1;
        box(x, 0.62, z + s * (d / 2 - 0.16), w, 0.72, 0.3, tone);
        for (const e of [-1, 1])
          box(x + e * (w / 2 - 0.13), 0.5, z, 0.26, 0.44, d, tone);
      } else {
        const s = x > q.x ? 1 : -1;
        box(x + s * (w / 2 - 0.16), 0.62, z, 0.3, 0.72, d, tone);
        for (const e of [-1, 1])
          box(x, 0.5, z + e * (d / 2 - 0.13), w, 0.44, 0.26, tone);
      }
    } else if (look === "booth") {
      box(x, h / 2, z, w, h, d * 0.8, 0x171a38);
      for (let k = 0; k < 11; k++)
        light.box(
          x - w / 2 + 0.4 + k * 0.52,
          0.55,
          z - d * 0.41,
          0.3,
          0.25 + 0.6 * abs(sin(k * 1.3)),
          0.04,
          k % 2 ? 0xff5fc0 : 0x58c8ff,
        );
      for (const s of [-1, 1]) {
        m.add(new T.CylinderGeometry(0.42, 0.42, 0.08, 24), dark, [
          x + s * 1.3,
          h + 0.05,
          z,
        ]);
        m.add(new T.CylinderGeometry(0.12, 0.12, 0.1, 14), 0xff5fc0, [
          x + s * 1.3,
          h + 0.06,
          z,
        ]);
      }
      box(x, h + 0.08, z, 0.9, 0.12, 0.7, 0x3a4050);
    } else if (look === "speaker") {
      box(x, h / 2, z, w, h, d, 0x14161c);
      for (let k = 0; k < 3; k++)
        m.add(
          new T.CylinderGeometry(0.62 - k * 0.12, 0.4, 0.16, 22),
          0x343a44,
          [x, 0.75 + k * 1.02, z - d / 2],
          [PI / 2, 0, 0],
        );
    } else if (look === "bottles") {
      box(x + 0.2, h / 2, z, 0.2, h, d, 0x171a38);
      for (let y = 0; y < 4; y++) {
        box(x, 0.9 + y * 0.52, z, w, 0.04, d, 0x4f5ac0);
        light.box(x + 0.08, 0.93 + y * 0.52, z, 0.03, 0.03, d, 0x58c8ff);
        for (let u = -d / 2 + 0.2; u < d / 2; u += 0.24) {
          const n = floor(abs(u * 11) + y * 5);
          m.add(
            new T.CylinderGeometry(0.03, 0.05, 0.28 + 0.06 * (n % 3), 7),
            goods[n % goods.length],
            [x - 0.1, 1.08 + y * 0.52, z + u],
          );
        }
      }
    } else if (look === "desk") {
      box(x, 0.74, z, w, 0.07, d, wood);
      for (const s of [-1, 1])
        box(x + s * (w / 2 - 0.25), 0.36, z, 0.42, 0.72, d * 0.85, 0x4d3524);
      box(x + 0.3, 1.08, z, 0.72, 0.42, 0.05, dark);
      light.box(x + 0.3, 1.08, z + 0.03, 0.66, 0.36, 0.01, 0x7fc4e8);
      box(x + 0.3, 0.83, z, 0.2, 0.12, 0.2, dark);
      box(x - 0.6, 0.82, z, 0.42, 0.08, 0.3, cream);
    } else if (look === "safe") {
      box(x, h / 2, z, w, h, d, 0x4b555b);
      m.add(
        new T.TorusGeometry(0.22, 0.03, 8, 20),
        brass,
        [x - w / 2 - 0.05, 0.95, z],
        [0, PI / 2, 0],
      );
    } else if (look === "map") {
      box(x, 1.7, z, 0.08, 2.2, d, 0xe9e2cf);
      for (let k = 0; k < 9; k++) {
        box(x - 0.05, 0.75 + k * 0.24, z, 0.01, 0.03, d - 0.4, 0x9aa7ae);
        box(
          x - 0.05,
          1.7,
          z - d / 2 + 0.5 + k * 0.72,
          0.01,
          1.9,
          0.03,
          0x9aa7ae,
        );
        light.box(
          x - 0.07,
          0.85 + ((k * 5) % 8) * 0.24,
          z - d / 2 + 0.6 + ((k * 7) % 9) * 0.68,
          0.02,
          0.09,
          0.09,
          k % 3 ? 0xffb52e : 0xff5a4a,
        );
      }
    } else if (look === "plant") {
      m.add(new T.CylinderGeometry(0.4, 0.3, 0.7, 14), 0xb9a184, [x, 0.35, z]);
      for (let k = 0; k < 9; k++)
        m.add(
          new T.ConeGeometry(0.13, 1.5, 5),
          k % 2 ? leaf : 0x5f9152,
          [x + 0.28 * cos(k * 0.7), 1.3, z + 0.28 * sin(k * 0.7)],
          [0.4 * sin(k * 0.7), 0, -0.4 * cos(k * 0.7)],
        );
    } else if (look === "bench") {
      box(x, h - 0.05, z, w, 0.1, d, wood);
      box(x, h / 2, z, w - 0.1, h - 0.1, d - 0.1, 0x9a2f2a);
      for (let k = 0; k < 3; k++)
        box(x, 0.25 + k * 0.25, z - d / 2 + 0.03, w - 0.3, 0.03, 0.05, steel);
    } else if (look === "tyres") {
      for (let k = 0; k < 4; k++)
        m.add(
          new T.TorusGeometry(0.34, 0.14, 8, 20),
          0x24272a,
          [x, 0.15 + k * 0.28, z],
          [PI / 2, 0, 0],
        );
    } else if (look === "screen") {
      box(x, 0.25, z, w, 0.5, d, wood);
      box(x, 1.35, z + 0.05, w * 0.86, 1.5, 0.08, dark);
      light.box(x, 1.35, z + 0.1, w * 0.82, 1.38, 0.02, 0x4f86b8);
    } else if (look === "kitchen") {
      box(x, h / 2, z, w, h - 0.08, d, 0x5f7f83);
      box(x, h, z, w + 0.06, 0.08, d + 0.06, cream);
      for (let k = 0; k < 4; k++)
        box(
          x + w / 2 + 0.02,
          0.8,
          z - d / 2 + 0.7 + k * 1.2,
          0.03,
          0.04,
          0.5,
          brass,
        );
      box(x - 0.15, 2, z, 0.6, 0.8, d, 0x5f7f83);
    } else if (look === "bed") {
      box(x, 0.2, z, w, 0.36, d, wood);
      box(x, 0.48, z, w - 0.12, 0.26, d - 0.12, cream);
      box(x, 0.56, z - 0.45, w - 0.06, 0.16, d - 1.1, 0x3f6f86);
      box(x, 0.75, z + d / 2 - 0.06, w, 1.2, 0.12, wood);
      for (const s of [-1, 1])
        box(x + s * 0.55, 0.68, z + d / 2 - 0.5, 0.85, 0.16, 0.5, 0xffffff);
    } else if (look === "basin") {
      m.add(new T.CylinderGeometry(3.4, 3.5, h, 36), 0xc9c1b0, [x, h / 2, z]);
      m.add(new T.CylinderGeometry(3.1, 3.1, 0.02, 36), 0x4f93a8, [
        x,
        h + 0.01,
        z,
      ]);
      m.add(new T.CylinderGeometry(0.35, 0.55, 1.7, 16), 0xc9c1b0, [
        x,
        0.85,
        z,
      ]);
      m.add(new T.CylinderGeometry(1.2, 0.35, 0.3, 24), 0xc9c1b0, [x, 1.75, z]);
      m.add(new T.CylinderGeometry(1.1, 1.1, 0.02, 24), 0x7fc0d2, [x, 1.91, z]);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * PI * 2;
        clear.add(
          new T.CylinderGeometry(0.035, 0.06, 1.35, 6),
          0xd8f2fa,
          [x + 1.32 * cos(a), 1.2, z + 1.32 * sin(a)],
          [0.16 * sin(a), 0, -0.16 * cos(a)],
        );
      }
    } else if (look === "seat") {
      for (let k = -1; k < 2; k++)
        box(x + k * 0.25, h - 0.04, z, 0.2, 0.07, d, 0x9a6b42);
      for (const s of [-1, 1])
        box(x, h / 2 - 0.05, z + s * (d / 2 - 0.4), 0.7, h - 0.08, 0.12, dark);
    } else if (look === "tree") {
      box(x, h / 2, z, w, h, d, 0xa79f90);
      box(x, h, z, w - 0.2, 0.06, d - 0.2, 0x4a3a2a);
      m.rod([x, h, z], [x + 0.1, 3.1, z], 0.1, 0x6d5138);
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9;
        m.add(
          new T.IcosahedronGeometry(0.95 - (k % 3) * 0.12, 1),
          [leaf, 0x5c9050, 0x3f6f3a][k % 3],
          [
            x + (k ? 0.85 * cos(a) : 0),
            3.3 + (k % 2) * 0.55 + (k ? 0 : 0.8),
            z + (k ? 0.85 * sin(a) : 0),
          ],
          [k, k * 2, 0],
        );
      }
    } else if (look === "totem") {
      box(x, h / 2, z, w * 0.4, h, d * 0.6, dark);
      for (const [y, tone, text] of [
        [6.2, 0xf0c23c, 0],
        [5.2, 0xeef1f3, 0],
        [4.2, 0xc98a5c, 0],
      ] as const) {
        box(x, y + text, z, 2.6, 0.8, 0.3, tone);
        light.box(x, y - 0.44, z, 2.6, 0.05, 0.34, 0xfff1d2);
      }
    } else if (look === "stand") {
      box(x, h / 2, z, 0.12, h, 0.12, dark);
      box(x, h, z, 0.1, 0.8, d, 0x17395c, 0, 0);
      light.box(x + 0.06, h, z, 0.02, 0.5, d * 0.8, 0xeef1f3);
    } else if (look === "hedge") {
      box(x, h / 2, z, w, h, d, 0x3f6d3b);
      const long = max(w, d);
      for (let u = -long / 2 + 0.5; u < long / 2; u += 0.9)
        m.add(
          new T.IcosahedronGeometry(0.62, 1),
          floor(u) % 2 ? 0x4b7c45 : 0x3b6537,
          [wide ? x + u : x, h - 0.2, wide ? z : z + u],
          [u, u * 2, 0],
          [1, 0.6, 1],
        );
    } else if (look === "pool") {
      for (const [a, b, u, v] of [
        [0, -d / 2 + 0.3, w, 0.6],
        [0, d / 2 - 0.3, w, 0.6],
        [-w / 2 + 0.3, 0, 0.6, d],
        [w / 2 - 0.3, 0, 0.6, d],
      ])
        box(x + a, h / 2, z + b, u, h, v, 0xf3eee2);
      light.box(x, h - 0.12, z, w - 1.1, 0.02, d - 1.1, 0x2f9dc0);
      for (let k = 0; k < 14; k++)
        light.box(
          x - w / 2 + 1.4 + ((k * 5.3) % (w - 2.8)),
          h - 0.1,
          z - d / 2 + 1.2 + ((k * 3.1) % (d - 2.4)),
          0.8,
          0.008,
          0.03,
          0x6cc3da,
        );
      for (const s of [-1, 1])
        m.rod(
          [x + w / 2 - 0.5, h - 0.1, z + s * 0.3],
          [x + w / 2 - 0.3, h + 0.8, z + s * 0.3],
          0.03,
          steel,
        );
    } else if (look === "lounger") {
      box(x, 0.36, z, w * 0.8, 0.08, d * 0.65, cream);
      box(x, 0.58, z + d * 0.36, w * 0.8, 0.07, d * 0.36, cream, -0.7);
      for (const s of [-1, 1])
        box(x, 0.17, z + s * 0.55, w * 0.7, 0.34, 0.06, wood);
    }
  }
  const drawn = [...sites.map((q) => q.name), "court", "works", "garden"].map(
    (name) => {
      const q = sites.find((q) => q.name === name),
        group = new T.Group(),
        m = mesher(),
        light = mesher(),
        clear = mesher(),
        top = mesher(),
        wall = sheets(),
        ground = sheets(),
        fits = fitted.filter((f) => f.site === name && f.look !== "palm");
      group.name = name;
      root.add(group);
      for (const f of fits) shape(f, m, light, clear, wall, top);
      const at =
        q ??
        {
          court: { x: 50, z: 150 },
          works: { x: 250, z: 150 },
          garden: { x: -450, z: 50 },
        }[name]!;
      let own: T.Material = metal,
        plain: T.Material | undefined;
      if (q) {
        const room = new T.Vector4(
            q.x - q.w / 2 - 0.05,
            q.x + q.w / 2 + 0.05,
            q.z - q.d / 2 + 0.05,
            q.z + q.d / 2 + 0.05,
          ),
          power = name === "Blue Hour" ? dusk : lamps;
        ground.flat(
          q.x,
          q.z,
          q.w,
          q.d,
          0.035,
          name === "Blue Hour" ? 0x3a3f66 : 0xffffff,
          name === "Slow Noodles" ? 2 : 4,
        );
        own = lit({}, room, power, q.h);
        plain = lit(
          {
            map: name === "Blue Hour" ? maps.cloth : maps.wall,
            roughness: 0.92,
          },
          room,
          power,
          q.h,
        );
        const base = lit(
          { map: maps[floors[name] ?? "planks"], roughness: 0.62 },
          room,
          power,
          q.h,
        );
        // Always above the paving of the block.
        base.polygonOffset = true;
        base.polygonOffsetFactor = base.polygonOffsetUnits = -4;
        group.add(ground.finish(base));
        const label = labels[name];
        if (label) {
          const west = name === "Magpie Cabs",
            face = sign(...label),
            long = min(q.w * 0.72, 15),
            high = long * 0.17,
            board = new T.Mesh(new T.PlaneGeometry(long, high), face),
            y = q.h + 0.35 + high / 2;
          board.rotation.y = west ? -PI / 2 : PI;
          const x = west ? q.x - q.w / 2 - 0.5 : q.x,
            z = west ? q.z : q.z - q.d / 2 - 0.5;
          board.position.set(x, y, z);
          m.box(
            west ? x + 0.12 : x,
            y,
            west ? z : z + 0.12,
            west ? 0.2 : long + 0.3,
            high + 0.3,
            west ? long + 0.3 : 0.2,
            dark,
          );
          signs.push(face);
          group.add(board);
        }
      } else {
        // Paving, a drive and a lawn.
        if (name === "court") ground.flat(50, 137, 72, 54, 0.024, 0xf2e6d2, 4);
        if (name === "works") {
          const totem = fits.find((f) => f.look === "totem")!;
          ["Magpie Cabs", "Second Spring", "Lantern Lock-up"].forEach(
            (n, k) => {
              const face = sign(...labels[n]);
              signs.push(face);
              for (const s of [-1, 1]) {
                const card = new T.Mesh(new T.PlaneGeometry(2.6, 0.78), face);
                card.position.set(totem.x, 6.2 - k, totem.z + s * 0.17);
                card.rotation.y = s < 0 ? PI : 0;
                group.add(card);
              }
            },
          );
          ground.flat(250, 150, 72, 72, 0.024, 0xa9abad, 6);
          for (let k = 0; k < 5; k++)
            light.box(216.6 + k * 6.2, 0.04, 164, 0.14, 0.01, 10, 0xd9d2b8);
          for (const s of [-1, 1]) {
            light.box(262, 0.04, 148 + s * 3.4, 7, 0.01, 0.16, 0xf0c23c);
            light.box(262 + s * 3.5, 0.04, 148, 0.16, 0.01, 6.8, 0xf0c23c);
          }
          // Little flags on strings across the yard.
          for (const z of [133, 160])
            for (let k = 0; k < 34; k++) {
              const u = k / 33,
                y = 5.4 - 1.3 * sin(u * PI);
              m.add(
                new T.ConeGeometry(0.17, 0.4, 3),
                goods[k % 5],
                [252 + u * 31, y - 0.2, z],
                [PI, 0, 0],
              );
              if (k)
                m.rod(
                  [
                    252 + ((k - 1) / 33) * 31,
                    5.4 - 1.3 * sin(((k - 1) / 33) * PI),
                    z,
                  ],
                  [252 + u * 31, y, z],
                  0.012,
                  dark,
                );
            }
          for (const z of [133, 160])
            for (const x of [252, 283])
              m.rod([x, 0, z], [x, 5.5, z], 0.07, 0xd9dde0);
        }
        if (name === "garden") {
          const lawn = sheets(),
            grass = new T.MeshStandardMaterial({
              map: maps.wall,
              vertexColors: true,
              roughness: 1,
            });
          lawn.flat(-450, 50, 72, 72, 0.023, 0x7ba356, 5);
          const mesh = lawn.finish(grass);
          mesh.receiveShadow = true;
          group.add(mesh);
          ground.flat(-444, 29, 11, 30, 0.028, 0xf2e6d2, 4);
          ground.flat(-466, 27, 3, 26, 0.028, 0xf2e6d2, 3);
          ground.flat(-466, 71, 22, 15, 0.028, 0xf2e6d2, 3);
          ground.flat(-466, 81, 18, 6, 0.027, 0xf2e6d2, 3);
        }
        const paving = new T.MeshStandardMaterial({
          map: maps.slabs,
          vertexColors: true,
          roughness: 0.95,
        });
        paving.polygonOffset = true;
        paving.polygonOffsetFactor = -1;
        const mesh = ground.finish(paving);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      if (wall.size) {
        const mesh = wall.finish(plain!);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
      if (q) {
        const mesh = top.finish(own);
        mesh.castShadow = true;
        group.add(mesh);
      }
      const solid = m.finish(own);
      solid.castShadow = solid.receiveShadow = true;
      group.add(solid, light.finish(shine));
      if (fits.some((f) => /pane|case|basin/.test(f.look))) {
        const mesh = clear.finish(glass);
        mesh.renderOrder = 2;
        group.add(mesh);
      }
      return { group, at };
    },
  );
  // --- palms around the villa ---
  palms()(
    fitted.filter((f) => f.look === "palm"),
    drawn.at(-1)!.group,
  );

  // --- the lights of the club ---
  const lounge = drawn[sites.findIndex((q) => q.name === "Blue Hour")].group,
    { floor: disco } = club,
    cols = 8,
    rows = 7,
    squares = new T.InstancedMesh(
      new T.BoxGeometry(disco.w / cols - 0.08, 0.05, disco.d / rows - 0.08),
      // In front of the floor, which itself lies in front of the paving.
      new T.MeshBasicMaterial({
        polygonOffset: true,
        polygonOffsetFactor: -8,
        polygonOffsetUnits: -8,
      }),
      cols * rows,
    ),
    place = new T.Matrix4(),
    tone = new T.Color();
  for (let i = 0; i < cols * rows; i++) {
    squares.setMatrixAt(
      i,
      place.makeTranslation(
        disco.x + ((i % cols) - (cols - 1) / 2) * (disco.w / cols),
        0.045,
        disco.z + (floor(i / cols) - (rows - 1) / 2) * (disco.d / rows),
      ),
    );
    squares.setColorAt(i, tone.set(0x202a60));
  }
  const ball = new T.Mesh(
      new T.IcosahedronGeometry(0.6, 3),
      new T.MeshStandardMaterial({
        color: 0xe8f0ff,
        metalness: 0.9,
        roughness: 0.18,
        flatShading: true,
        emissive: 0x34406a,
      }),
    ),
    ray = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.13,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    }),
    rays = [0, 1, 2, 3, 4, 5].map((i) => {
      const material = ray.clone();
      material.color.set([0x58c8ff, 0xff5fc0, 0x8a6bff][i % 3]);
      const mesh = new T.Mesh(
        new T.ConeGeometry(1.15, 7.4, 20, 1, true).translate(0, -3.7, 0),
        material,
      );
      mesh.position.set(
        disco.x - 5 + (i % 3) * 5,
        6.7,
        disco.z - 3 + (i % 2) * 6,
      );
      mesh.renderOrder = 3;
      return mesh;
    });
  ball.position.set(disco.x, 5.4, disco.z);
  lounge.add(squares, ball, ...rays);

  // --- signs at places that nobody owns yet ---
  const offers = holdings.map((h) => {
    const map = picture(256, 160, (g, w, high) => {
        g.fillStyle = "#f6f1e4";
        g.fillRect(0, 0, w, high);
        g.fillStyle = "#b8322a";
        g.fillRect(0, 0, w, 56);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = "#fff";
        g.font = "700 36px Arial";
        g.fillText("FOR SALE", w / 2, 30);
        g.fillStyle = "#1c2024";
        g.font = "600 25px Arial";
        g.fillText(h.name, w / 2, 84, w - 20);
        g.font = "700 34px Arial";
        g.fillText(h.price.toLocaleString("en-US"), w / 2, 126);
      }),
      group = new T.Group(),
      m = mesher(),
      face = new T.MeshStandardMaterial({
        map,
        roughness: 0.8,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: 0.25,
      });
    m.box(0, 0.56, 0, 0.08, 1.12, 0.08, dark);
    m.box(0, 1.55, 0, 1.36, 0.88, 0.05, dark);
    const post = m.finish(metal);
    post.castShadow = true;
    group.add(post);
    for (const s of [0, PI]) {
      const card = new T.Mesh(new T.PlaneGeometry(1.28, 0.8), face);
      card.position.set(0, 1.55, s ? -0.032 : 0.032);
      card.rotation.y = s;
      group.add(card);
    }
    // Beside the spot, turned so that both ways along the street see it.
    group.position.set(
      h.at.x + 1.7,
      0,
      h.at.z + (h.id === "club" ? -1.6 : 0.9),
    );
    group.rotation.y = h.id === "cabs" ? PI / 2 : 0;
    root.add(group);
    return { id: h.id, group, at: h.at };
  });
  let step = -1;
  return {
    update(
      p: { x: number; z: number },
      t: number,
      dim: number,
      owned: Set<string>,
      // Beats of the music, and whether flashing light is unwelcome.
      beat: number,
      calm: boolean,
    ) {
      for (const { group, at } of drawn)
        group.visible = hypot(at.x - p.x, at.z - p.z) < 320;
      for (const { id, group, at } of offers)
        group.visible = !owned.has(id) && hypot(at.x - p.x, at.z - p.z) < 120;
      lamps.value = 0.28 + 0.26 * dim;
      dusk.value = 0.2 + 0.06 * dim;
      const bloom = scene.userData.glow ?? 0;
      shine.color.setScalar(0.78 + 0.22 * dim + bloom * 0.5);
      for (const s of signs) s.color.setScalar(0.7 + 0.3 * dim + bloom * 0.3);
      if (hypot(disco.x - p.x, disco.z - p.z) > 90) return;
      // The floor changes on every second beat, slowly for tender eyes.
      const now = floor(beat / (calm ? 8 : 2));
      if (now !== step) {
        step = now;
        for (let i = 0; i < cols * rows; i++) {
          const x = i % cols,
            y = floor(i / cols),
            on = [
              (x + y + now) % 2 === 0,
              (x + now) % 4 < 2,
              max(abs(x - 3.5), abs(y - 3)) % 2 < 1 === (now % 2 === 0),
              (x * 5 + y * 3 + now * 7) % 5 < 2,
            ][floor(now / 8) % 4];
          tone.setHSL(
            (0.52 + 0.09 * ((x + y + now) % 5)) % 1,
            0.85,
            on ? 0.55 : 0.13,
          );
          squares.setColorAt(i, tone);
        }
        squares.instanceColor!.needsUpdate = true;
      }
      ball.rotation.y = t * 0.5;
      rays.forEach((r, i) => {
        const u = t * (calm ? 0.25 : 0.7) + i * 1.1;
        r.rotation.set(0.45 * sin(u), 0, 0.5 * cos(u * 0.8 + i));
        (r.material as T.MeshBasicMaterial).opacity =
          0.09 + (calm ? 0.02 : 0.08 * (1 - (beat % 1)));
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
      ray.dispose();
      for (const m of Object.values(maps)) m.dispose();
      root.removeFromParent();
    },
  };
}
