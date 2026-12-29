// The gang districts and the sea west of the city, drawn for Crosstown Heat.
import * as T from "three";
import { wire } from "./mains";
import { glow, mesher, satin } from "./bodywork";
import { frond, palmStem } from "./botany";
import { bladeGeometry } from "./city";
import { gangs } from "./gangs";
import { shoreGlsl, slope } from "./isle";
import { fall, rockGlsl } from "./rock";
import {
  bed,
  coast,
  districts,
  dock,
  murals,
  props,
  quay,
  sand,
  sea,
  ship,
  trims,
  wheel,
  type Mural,
  type Prop,
  type Side,
} from "./hoods";

const { PI, sin, cos, abs, max, min, round, hypot } = Math;
type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
export function picture(w: number, h: number, paint: Paint, wrap = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d")!, w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  if (wrap) map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
export const spray = (
  g: CanvasRenderingContext2D,
  n: number,
  tones: string[],
  size: number,
) => {
  const { width: w, height: h } = g.canvas;
  for (let i = 0; i < n; i++) {
    g.fillStyle = tones[i % tones.length];
    const s = 1 + Math.random() * size;
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
};
// Quads with a texture that repeats by the metre.
export function sheets() {
  const position: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    uv: number[] = [],
    c = new T.Color();
  function quad(p: number[][], n: number[], t: number[][], paint: number) {
    c.set(paint);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      position.push(...p[i]);
      normal.push(...n);
      uv.push(...t[i]);
      color.push(c.r, c.g, c.b);
    }
  }
  return {
    quad,
    // Four walls. A texture tile covers `bay` by `storey` metres.
    walls(
      b: { x: number; z: number; w: number; d: number },
      y0: number,
      y1: number,
      paint: number,
      bay: number,
      storey: number,
      whole = true,
    ) {
      const x0 = b.x - b.w / 2,
        x1 = b.x + b.w / 2,
        z0 = b.z - b.d / 2,
        z1 = b.z + b.d / 2,
        fit = (n: number, by: number) =>
          whole ? max(1, round(n / by)) : n / by,
        v = fit(y1 - y0, storey);
      for (const [ax, az, bx, bz, nx, nz] of [
        [x0, z1, x1, z1, 0, 1],
        [x1, z0, x0, z0, 0, -1],
        [x1, z1, x1, z0, 1, 0],
        [x0, z0, x0, z1, -1, 0],
      ]) {
        const u = fit(hypot(bx - ax, bz - az), bay);
        quad(
          [
            [ax, y0, az],
            [bx, y0, bz],
            [bx, y1, bz],
            [ax, y1, az],
          ],
          [nx, 0, nz],
          [
            [0, 0],
            [u, 0],
            [u, v],
            [0, v],
          ],
          paint,
        );
      }
    },
    flat(
      x: number,
      z: number,
      w: number,
      d: number,
      y: number,
      paint: number,
      tile = 4,
    ) {
      const u = w / tile,
        v = d / tile;
      quad(
        [
          [x - w / 2, y, z + d / 2],
          [x + w / 2, y, z + d / 2],
          [x + w / 2, y, z - d / 2],
          [x - w / 2, y, z - d / 2],
        ],
        [0, 1, 0],
        [
          [0, 0],
          [u, 0],
          [u, v],
          [0, v],
        ],
        paint,
      );
    },
    get size() {
      return position.length;
    },
    finish(material: T.Material) {
      const g = new T.BufferGeometry();
      for (const [name, list, n] of [
        ["position", position, 3],
        ["normal", normal, 3],
        ["color", color, 3],
        ["uv", uv, 2],
      ] as const)
        g.setAttribute(name, new T.Float32BufferAttribute(list, n));
      const m = new T.Mesh(g, material);
      m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}
// Walls with two by two windows. The second picture holds the lit ones.
function windows(
  wall: Paint,
  draw: (
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    i: number,
    lit: boolean,
  ) => void,
) {
  const n = 512,
    both = [false, true].map((lit) =>
      picture(
        n,
        n,
        (g) => {
          g.fillStyle = "#000";
          g.fillRect(0, 0, n, n);
          if (!lit) wall(g, n, n);
          for (let i = 0; i < 4; i++)
            draw(g, (i % 2) * 256, (i >> 1) * 256, 256, i, lit);
        },
        true,
      ),
    );
  return wire(
    new T.MeshStandardMaterial({
      map: both[0],
      emissiveMap: both[1],
      emissive: 0xffffff,
      emissiveIntensity: 0,
      vertexColors: true,
      roughness: 0.88,
    }),
    "emissive",
  );
}
const lamplight = ["#ffcf86", "", "#ffe3ae", ""];
function materials() {
  const bricks = windows(
    (g, w, h) => {
      g.fillStyle = "#b9aea6";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8)
        for (let x = -((y / 8) % 2) * 9; x < w; x += 18) {
          const v = 196 + Math.random() * 59;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(x + 1, y + 1, 16, 6);
        }
      // Soot and damp run down from the sills.
      for (let i = 0; i < 26; i++) {
        g.fillStyle = "rgba(30,24,20,.09)";
        g.fillRect(
          Math.random() * w,
          Math.random() * h,
          6 + Math.random() * 26,
          60,
        );
      }
    },
    (g, x, y, s, i, lit) => {
      const a = x + s * 0.27,
        b = y + s * 0.24,
        w = s * 0.46,
        h = s * 0.5;
      if (lit) {
        if (!lamplight[i]) return;
        g.fillStyle = lamplight[i];
        g.fillRect(a, b, w, h);
        g.fillStyle = "#000";
        g.fillRect(a, b + h / 2 - 3, w, 6);
        return;
      }
      g.fillStyle = "#e8e2d6";
      g.fillRect(a - 9, b - 16, w + 18, 14);
      g.fillRect(a - 12, b + h + 2, w + 24, 10);
      if (i === 3) {
        // Boarded up.
        g.fillStyle = "#a58d68";
        g.fillRect(a, b, w, h);
        g.strokeStyle = "#5d4a33";
        g.lineWidth = 3;
        for (let k = 1; k < 5; k++) {
          g.beginPath();
          g.moveTo(a, b + (h * k) / 5);
          g.lineTo(a + w, b + (h * k) / 5 - 4);
          g.stroke();
        }
        return;
      }
      const sky = g.createLinearGradient(a, b, a + w, b + h);
      sky.addColorStop(0, "#5f7480");
      sky.addColorStop(1, "#1d262c");
      g.fillStyle = sky;
      g.fillRect(a, b, w, h);
      g.fillStyle = "#d9d2c4";
      g.fillRect(a, b + h / 2 - 4, w, 8);
      g.fillRect(a - 3, b - 3, 7, h + 6);
      g.fillRect(a + w - 4, b - 3, 7, h + 6);
      if (i === 1) {
        g.fillStyle = "#e9dfc8cc";
        g.fillRect(a + 4, b + 2, w - 8, h * 0.36);
      }
    },
  );
  const deco = windows(
    (g, w, h) => {
      g.fillStyle = "#f4f2ee";
      g.fillRect(0, 0, w, h);
      spray(g, 2600, ["#e8e5df55", "#ffffff66", "#d9d5cc44"], 3);
      for (const y of [18, 30, 274, 286]) {
        g.fillStyle = "#ffffff";
        g.fillRect(0, y, w, 6);
        g.fillStyle = "#00000018";
        g.fillRect(0, y + 6, w, 4);
      }
    },
    (g, x, y, s, i, lit) => {
      const a = x + s * 0.13,
        b = y + s * 0.3,
        w = s * 0.74,
        h = s * 0.46;
      if (lit) {
        if (!lamplight[(i + 1) % 4]) return;
        g.fillStyle = lamplight[(i + 1) % 4];
        g.fillRect(a, b, w, h);
        g.fillStyle = "#000";
        for (const k of [0.33, 0.66]) g.fillRect(a + w * k - 3, b, 6, h);
        return;
      }
      g.fillStyle = "#ffffff";
      g.fillRect(a - 7, b - 7, w + 14, h + 14);
      const sky = g.createLinearGradient(a, b, a + w, b + h);
      sky.addColorStop(0, "#a9c7d4");
      sky.addColorStop(0.5, "#5b7f92");
      sky.addColorStop(1, "#2b4350");
      g.fillStyle = sky;
      g.fillRect(a, b, w, h);
      g.fillStyle = "#ffffff";
      for (const k of [0.33, 0.66]) g.fillRect(a + w * k - 3, b, 6, h);
      g.fillStyle = "#00000026";
      g.fillRect(a - 7, b + h + 7, w + 14, 9);
    },
  );
  const ribbed = new T.MeshStandardMaterial({
    map: picture(
      256,
      256,
      (g, w, h) => {
        for (let x = 0; x < w; x++) {
          const v =
            206 +
            42 *
              Math.sign(sin((x / 32) * PI * 2)) *
              min(1, 2 * abs(sin((x / 32) * PI * 2)));
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(x, 0, 1, h);
        }
        for (let i = 0; i < 34; i++) {
          g.fillStyle = `rgba(96,52,26,${0.05 + Math.random() * 0.12})`;
          g.fillRect(
            Math.random() * w,
            Math.random() * h,
            2 + Math.random() * 9,
            30 + Math.random() * 110,
          );
        }
      },
      true,
    ),
    vertexColors: true,
    roughness: 0.6,
    metalness: 0.25,
  });
  const boards = new T.MeshStandardMaterial({
    map: picture(
      256,
      256,
      (g, w, h) => {
        for (let y = 0; y < h; y += 16) {
          const v = 214 + Math.random() * 34;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(0, y, w, 16);
          g.fillStyle = "#0000003a";
          g.fillRect(0, y + 14, w, 2);
        }
        spray(g, 900, ["#7d6f5a22", "#ffffff33"], 5);
      },
      true,
    ),
    vertexColors: true,
    roughness: 0.92,
  });
  const floor = new T.MeshStandardMaterial({
    map: picture(
      512,
      512,
      (g, w, h) => {
        g.fillStyle = "#d9d9d4";
        g.fillRect(0, 0, w, h);
        spray(g, 9000, ["#ffffff30", "#8f8f8a30", "#5f5f5a26"], 3);
        g.strokeStyle = "#6d6d6855";
        g.lineWidth = 3;
        for (const n of [0, 256]) {
          g.strokeRect(n, -9, 256, h + 18);
          g.strokeRect(-9, n, w + 18, 256);
        }
        g.strokeStyle = "#46464255";
        g.lineWidth = 2;
        for (let i = 0; i < 7; i++) {
          let x = Math.random() * w,
            y = Math.random() * h;
          g.beginPath();
          g.moveTo(x, y);
          for (let k = 0; k < 9; k++) {
            x += Math.random() * 44 - 18;
            y += Math.random() * 40 - 16;
            g.lineTo(x, y);
          }
          g.stroke();
        }
      },
      true,
    ),
    vertexColors: true,
    roughness: 0.95,
  });
  return { bricks, deco, ribbed, boards, floor };
}
// A painting in the colours of a gang: a cloud, fat letters and drips.
function graffiti(gang: number, kind: number) {
  const { short, color } = gangs[gang],
    words = [
      [short, short + " St"],
      [short, "Low Tide"],
      ["Pier 9", "No. 9"],
      ["Gild", "Crown"],
    ][gang][kind],
    second = ["#f4c95d", "#ff8fb3", "#5fb4e8", "#f2e3b0"][gang];
  return picture(1024, 512, (g, w, h) => {
    const blob = (tone: string, n: number, size: number) => {
      g.fillStyle = tone;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2;
        g.beginPath();
        g.arc(
          w / 2 + cos(a) * w * 0.33,
          h / 2 + sin(a) * h * 0.2,
          size * (0.8 + 0.4 * abs(sin(i * 2.3))),
          0,
          7,
        );
        g.fill();
      }
    };
    blob("#15151a", 17, 118);
    blob(kind ? second : color, 17, 104);
    g.fillStyle = kind ? second : color;
    g.fillRect(w * 0.2, h * 0.3, w * 0.6, h * 0.4);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-0.06);
    g.textAlign = "center";
    g.textBaseline = "middle";
    let size = 270;
    do g.font = `italic 900 ${(size -= 6)}px Impact, "Arial Black", Arial`;
    while (g.measureText(words).width > w * 0.76);
    g.lineJoin = "round";
    for (const [tone, wide, off] of [
      ["#15151a", 56, 12],
      ["#fffaf0", 34, 0],
      ["#15151a", 14, 0],
    ] as const) {
      g.strokeStyle = tone;
      g.lineWidth = wide;
      g.strokeText(words, off, off);
    }
    const fill = g.createLinearGradient(0, -size / 2, 0, size / 2);
    fill.addColorStop(0, "#fff3d0");
    fill.addColorStop(0.45, kind ? color : second);
    fill.addColorStop(1, kind ? "#3a1a18" : color);
    g.fillStyle = fill;
    g.fillText(words, 0, 0);
    g.restore();
    // Drips and stars.
    for (let i = 0; i < 16; i++) {
      const x = w * (0.2 + 0.6 * Math.random()),
        y = h * (0.6 + 0.1 * Math.random());
      g.fillStyle = i % 2 ? "#15151a" : color;
      g.fillRect(x, y, 5, 40 + Math.random() * 90);
    }
    g.fillStyle = "#fffaf0";
    for (const [x, y, r] of [
      [150, 120, 34],
      [880, 380, 26],
      [850, 100, 18],
    ]) {
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * PI * 2 - PI / 2,
          q = k % 2 ? r * 0.42 : r;
        g.lineTo(x + cos(a) * q, y + sin(a) * q);
      }
      g.fill();
    }
  });
}
const yaws: Record<Side, number> = { s: 0, e: PI / 2, n: PI, w: -PI / 2 };
function plates(list: Mural[], rows?: number) {
  const g = new T.BufferGeometry(),
    at: number[] = [],
    uv: number[] = [];
  list.forEach((m, i) => {
    const a = yaws[m.face],
      s = sin(a),
      c = cos(a);
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      const e = (u - 0.5) * m.w;
      at.push(m.x + c * e, m.y + (v - 0.5) * m.h, m.z - s * e);
      uv.push(u, rows ? 1 - (i + 1 - v) / rows : v);
    }
  });
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// The open sea: moving swell, foam along the sand and at the walls.
export function water(
  time: { value: number },
  fine: boolean,
  // Still water without a shore of its own.
  lake = false,
) {
  const m = new T.MeshStandardMaterial({
    color: 0x17505c,
    roughness: 0.14,
    metalness: 0.1,
  });
  // Otherwise the lake and the sea would share one program.
  m.customProgramCacheKey = () => "water" + lake + fine;
  m.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 spot;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nspot=(modelMatrix*vec4(position,1.)).xyz;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 spot;uniform float time;
float grain(vec2 p){return fract(sin(dot(mod(p,512.),vec2(127.1,311.7)))*43758.5);}
float wave(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);}
${shoreGlsl}
${rockGlsl}
float swell(vec2 p){float h=1.1*wave(p*.11+vec2(-.32,.06)*time)+.5*wave(p*.43+vec2(-.5,.3)*time);
${fine ? "h+=.25*wave(p*1.6+vec2(-.9,-.7)*time);" : ""}return h;}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `vec2 at=spot.xz;float away=length(spot-cameraPosition),h=swell(at),rough=${lake ? "0.34" : "1.1"}/(1.+away*.012);
vec3 tilt=vec3(h-swell(at+vec2(.4,0)),0.,h-swell(at+vec2(0,.4)));
normal=normalize((viewMatrix*vec4(normalize(vec3(tilt.x*rough,1.,tilt.z*rough)),0.)).xyz);`,
      )
      .replace(
        "#include <opaque_fragment>",
        `float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),${lake ? "5." : "3."});
#ifdef USE_FOG
outgoingLight=mix(outgoingLight,fogColor*.86,clamp(rim,0.,1.)*${lake ? ".42" : ".72"});
#endif
${
  lake
    ? ""
    : `float bay=step(0.,at.y)*step(at.y,300.);
float shallow=mix(9.,(${(sand + sea / 0.032).toFixed(1)}-at.x),bay);
float reef=min(isle(at)-${(-sea / slope).toFixed(1)},gaol(at)-${(-sea / fall).toFixed(1)});
if(reef<60.){shallow=reef;bay=1.;}
float lap=sin(time*.7+at.y*.05)*2.2+(h-.8)*3.;
float foam=smoothstep(3.4,.4,shallow+lap)+.55*bay*smoothstep(1.2,.2,abs(shallow-9.-lap*1.6));
float berth=step(-400.,at.y)*step(at.y,-100.);
foam=max(foam,(1.-bay)*smoothstep(1.6,.1,mix(${quay.toFixed(1)},${dock.toFixed(1)},berth)-at.x+(h-.8)*1.6));
foam=max(foam,.5*smoothstep(1.32,1.6,h)/(1.+away*.01));
outgoingLight=mix(outgoingLight,mix(outgoingLight,vec3(.06,.42,.42),.55),bay*smoothstep(34.,2.,shallow));
outgoingLight=mix(outgoingLight,vec3(.9,.95,.93)*(.1+.9*dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(4.))),clamp(foam,0.,1.)*.75);`
}
#include <opaque_fragment>`,
      );
  };
  return m;
}
const dark = 0x25282b,
  steel = 0x7d868a,
  wood = 0x7a5a3c,
  warm = 0xffdf9e;

// Palms, as in the rest of the city. They share one trunk and one leaf.
export function palms() {
  const leaf = frond(),
    [stem, bark] = palmStem(),
    blade = bladeGeometry(true),
    o = new T.Object3D();
  return (
    list: { x: number; z: number; h?: number; y?: number }[],
    into: T.Object3D,
  ) => {
    if (!list.length) return;
    const n = 19,
      stems = new T.InstancedMesh(stem, bark, list.length),
      leaves = new T.InstancedMesh(blade, leaf, list.length * n),
      tint = new T.Color();
    list.forEach((q, k) => {
      const h = q.h ?? 7,
        y = q.y ?? 0;
      o.position.set(q.x, y + h / 2, q.z);
      o.rotation.set(0, k * 1.3, 0);
      o.scale.set(h * 0.052, h, h * 0.052);
      o.updateMatrix();
      stems.setMatrixAt(k, o.matrix);
      stems.setColorAt(k, tint.set(0x987352));
      for (let j = 0; j < n; j++) {
        const l = h * (0.38 + ((j * 7) % 10) * 0.03);
        o.position.set(q.x, y + h, q.z);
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
    for (const q of [stems, leaves]) {
      q.castShadow = true;
      into.add(q);
    }
  };
}

export function hoodView(scene: T.Scene, low: boolean) {
  const root = new T.Group();
  scene.add(root);
  const skins = materials(),
    body = satin(),
    shine = wire(glow(), "color"),
    time = { value: 0 };
  const groups = districts.map((d, i) => {
    const group = new T.Group(),
      m = mesher(),
      light = mesher(),
      brick = sheets(),
      deco = sheets(),
      ribs = sheets(),
      plank = sheets(),
      floor = sheets();
    group.name = d.name;
    root.add(group);
    const inside = (q: { x: number; z: number }) =>
      q.x > d.x0 && q.x < d.x1 && q.z > d.z0 && q.z < d.z1;
    // Ground for every block between the roads.
    const tone = [0x7f7d77, 0xe6d6ba, 0x92948f, 0xcfc8b6][i];
    for (let x = max(d.x0, coast) + 50; x < d.x1; x += 100)
      for (let z = d.z0 + 50; z < d.z1; z += 100)
        floor.flat(x, z, 84.8, 84.8, 0.021, tone);
    if (i === 1) floor.flat(-614.6, 150, 14.6, 300, 0.022, 0xe9cfa8, 3);
    if (i === 2)
      floor.flat((dock - 607.5) / 2, -250, -607.5 - dock, 300, 0.021, 0x8b8e8a);

    for (const p of props) if (inside(p)) shape(p);
    for (const q of trims) if (inside(q)) small(q);
    function shape(p: Prop) {
      const { x, z, w, d, h, look } = p,
        lo = p.base ?? 0,
        hi = lo + h,
        paint = p.paint ?? 0xffffff,
        side = p.face ?? "s",
        turned = side === "e" || side === "w",
        s = side === "s" || side === "e" ? 1 : -1,
        // Parts on the front, `u` metres along and `o` metres before it.
        front = (
          u: number,
          y: number,
          o: number,
          a: number,
          b: number,
          c: number,
          paint: number,
          to = m,
        ) =>
          to.box(
            turned ? x + s * (w / 2 + o) : x + u,
            y,
            turned ? z + u : z + s * (d / 2 + o),
            turned ? c : a,
            b,
            turned ? a : c,
            paint,
          );
      if (look === "flats") {
        brick.walls(p, lo, hi, paint, 6.8, 6.4);
        m.box(x, 0.45, z, w + 0.24, 0.9, d + 0.24, 0x5b534c);
        m.box(x, hi - 0.05, z, w - 0.3, 0.2, d - 0.3, 0x4a4745);
        for (const t of [-1, 1]) {
          m.box(x, hi + 0.3, z + t * (d / 2), w + 0.5, 0.9, 0.36, 0xa99b8a);
          m.box(x + t * (w / 2), hi + 0.3, z, 0.36, 0.9, d + 0.5, 0xa99b8a);
        }
        // Door with a stoop and a lamp.
        front(0, 1.5, 0.1, 3, 3, 0.3, 0x4b433c);
        front(0, 1.25, 0.24, 1.7, 2.4, 0.12, 0x2f3b38);
        front(0, 0.2, 0.8, 3.2, 0.4, 1.4, 0x8d877d);
        front(0, 2.8, 0.32, 0.5, 0.22, 0.2, warm, light);
        // Fire escapes on every second bay.
        const long = turned ? d : w;
        for (let u = -long / 2 + 5; u < long / 2 - 3; u += 10.2) {
          if (abs(u) < 3) continue;
          for (let y = 4.1; y < h - 1; y += 3.2) {
            front(u, y, 0.75, 3.4, 0.08, 1.3, dark);
            front(u, y + 1, 1.38, 3.4, 0.06, 0.06, dark);
            front(u, y + 0.5, 1.38, 3.4, 0.05, 0.05, dark);
            for (const e of [-1.65, 0, 1.65])
              front(u + e, y + 0.5, 1.38, 0.05, 1, 0.05, dark);
            const a = turned
                ? [x + s * (w / 2 + 0.75), y, z + u - 1.4]
                : [x + u - 1.4, y, z + s * (d / 2 + 0.75)],
              b = turned
                ? [x + s * (w / 2 + 0.75), y - 3.1, z + u + 1.2]
                : [x + u + 1.2, y - 3.1, z + s * (d / 2 + 0.75)];
            if (y > 5)
              m.rod(
                a as [number, number, number],
                b as [number, number, number],
                0.05,
                dark,
                4,
              );
          }
        }
        // A water tank and boxes on the roof.
        const tx = x + w * 0.22,
          tz = z - d * 0.12;
        if (h > 13) {
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              m.rod(
                [tx + a * 1.1, hi, tz + b * 1.1],
                [tx + a * 0.9, hi + 2.4, tz + b * 0.9],
                0.09,
                dark,
                5,
              );
          m.add(new T.CylinderGeometry(1.5, 1.6, 2.7, 14), 0x6d4f38, [
            tx,
            hi + 3.6,
            tz,
          ]);
          m.add(new T.ConeGeometry(1.75, 1, 14), 0x4d3a2b, [tx, hi + 5.4, tz]);
        } else m.box(tx, hi + 0.7, tz, 2.6, 1.3, 1.8, 0x9aa09f);
        m.box(x - w * 0.24, hi + 1.1, z + d * 0.1, 3, 2.2, 2.6, 0x7c7067);
        m.rod([x - w * 0.1, hi, z], [x - w * 0.1, hi + 3, z], 0.04, steel, 4);
      } else if (look === "house") {
        plank.walls(p, 0.4, h, paint, 3, 3, false);
        m.box(x, 0.2, z, w + 0.1, 0.4, d + 0.1, 0x7b746a);
        const roof = [0x5b4a43, 0x4d5358, 0x66523f][abs(round(x)) % 3];
        // The gable looks to the street.
        for (const t of [-1, 1])
          m.box(
            x + t * w * 0.262,
            h + 0.95,
            z,
            w * 0.6,
            0.18,
            d + 1,
            roof,
            0,
            -t * 0.32,
          );
        for (const t of [-1, 1])
          for (let j = 0; j < 4; j++)
            m.box(
              x,
              h + 0.25 + j * 0.5,
              z + t * (d / 2 - 0.1),
              w * (0.86 - j * 0.22),
              0.5,
              0.16,
              paint,
            );
        // A porch on posts.
        front(0, 0.2, 1.2, 7.6, 0.4, 2.4, 0x8a7c68);
        front(0, 2.9, 1.3, 8, 0.16, 2.8, roof);
        for (const u of [-3.6, 3.6])
          front(u, 1.6, 2.2, 0.16, 2.6, 0.16, 0xdcd5c6);
        front(0, 0.12, 2.7, 2, 0.24, 0.6, 0x8a7c68);
        front(0, 1.45, 0.05, 1.1, 2.1, 0.1, 0x3d4a45);
        for (const u of [-3, 3]) {
          front(u, 1.9, 0.04, 1.9, 1.4, 0.1, 0xe6e0d2);
          front(u, 1.9, 0.1, 1.6, 1.1, 0.06, u > 0 ? 0x6b5a45 : 0x2c3a42);
          if (u < 0) front(u, 1.9, 0.14, 1.5, 1, 0.02, warm, light);
        }
        front(4.9, 1.2, 0.35, 0.9, 0.7, 0.6, 0xb5b8b4);
      } else if (look === "shop") {
        plank.walls(p, 0, h, paint, 3, 3, false);
        m.box(x, h + 0.1, z, w + 0.3, 0.3, d + 0.3, 0x4d4a46);
        front(0, h - 0.95, 0.12, w - 0.3, 1.7, 0.3, 0x3a3532);
        // A shutter half down, a window and an awning.
        front(-w * 0.24, 1.55, 0.04, 5.4, 2.7, 0.12, 0x24313a);
        front(-w * 0.24, 1.5, 0.08, 5, 2.2, 0.08, 0xf6dba4, light);
        front(w * 0.24, 1.55, 0.06, 5, 2.9, 0.14, 0x8b9093);
        for (let j = 0; j < 9; j++)
          front(w * 0.24, 0.35 + j * 0.31, 0.15, 5, 0.05, 0.05, 0x5f6467);
        front(
          -w * 0.24,
          3.05,
          0.9,
          6,
          0.1,
          1.7,
          [0xa33b2e, 0x2f7f86, 0xc79a34, 0x4d5a3c][abs(round(x)) % 4],
        );
        front(0, 1.2, 0.06, 1.2, 2.4, 0.16, 0x2d2a28);
      } else if (look === "hotel") {
        deco.walls(p, 0.02, hi, paint, 7, 6.8);
        m.box(x, hi + 0.1, z, w + 0.5, 0.35, d + 0.5, 0xfbf7ef);
        // A stepped crown, rounded shades over the windows and a porch.
        front(0, hi + 1.1, -0.5, 13, 2, 1.2, paint);
        front(0, hi + 2.6, -0.5, 7, 1.2, 1.1, 0xfbf7ef);
        front(0, hi + 4.4, -0.5, 1.6, 3, 1, paint);
        for (let y = 3.3; y < h - 1; y += 3.4)
          front(0, y, 0.45, d - 1.6, 0.16, 0.9, 0xfbf7ef);
        for (const t of [-1, 1])
          front(t * 3.6, h / 2 + 2, 0.2, 0.5, h - 4.4, 0.4, 0xfbf7ef);
        for (const t of [-1, 1])
          front(
            t * 3.6,
            h / 2 + 2,
            0.44,
            0.12,
            h - 4.8,
            0.06,
            [0xff7fa6, 0x6ff0e0, 0xffd35c, 0x79c8ff, 0xff9a5c, 0xc79bff][
              abs(round(z / 17)) % 6
            ],
            light,
          );
        front(0, 3.4, 1.9, 9, 0.35, 3.8, 0xfbf7ef);
        front(0, 3.16, 1.9, 8, 0.06, 3, 0xffe9bd, light);
        for (const t of [-4, 4]) front(t, 1.6, 3.4, 0.3, 3.2, 0.3, 0xfbf7ef);
        front(0, 1.4, 0.06, 4.4, 2.8, 0.14, 0x3b5866);
        front(0, 1.4, 0.15, 0.1, 2.8, 0.06, 0xfbf7ef);
        m.box(x + 5, hi + 0.9, z + 4, 4, 1.5, 3, 0xd7d2c6);
      } else if (look === "shed") {
        ribs.walls(p, 0, hi, paint, 4, 5, false);
        m.box(x, 0.4, z, w + 0.2, 0.8, d + 0.2, 0x6a6863);
        for (const t of [-1, 1])
          m.box(
            x,
            h + 1.1,
            z + t * d * 0.252,
            w + 1,
            0.2,
            d * 0.53,
            0x6f7678,
            t * 0.16,
          );
        for (const t of [-1, 1])
          m.box(x + t * (w / 2 - 0.1), h + 0.9, z, 0.2, 1.8, d * 0.52, paint);
        for (const u of [-15, 0, 15]) {
          front(u, 2.6, 0.05, 8, 5.2, 0.16, 0x4a4f50);
          for (let j = 0; j < 11; j++)
            front(u, 0.3 + j * 0.46, 0.15, 7.6, 0.07, 0.05, 0x7e8586);
          front(u, 5.9, 0.5, 1.2, 0.2, 0.8, dark);
          front(u, 5.78, 0.5, 1, 0.05, 0.6, 0xfff0cc, light);
        }
        for (const u of [-1, 1])
          front(u * 7.5, 0.55, 0.5, 0.4, 1.1, 0.4, 0xe0b32a);
      } else if (look === "box") {
        ribs.walls(p, lo + 0.05, hi - 0.05, paint, 1.6, 2.6, false);
        m.box(x, hi - 0.06, z, w, 0.12, d, paint);
        for (const a of [-1, 1]) {
          for (const b of [-1, 1])
            m.box(
              x + a * (w / 2 - 0.05),
              lo + h / 2,
              z + b * (d / 2 - 0.05),
              0.16,
              h,
              0.16,
              paint,
            );
          m.box(x, lo + 0.08, z + a * (d / 2 - 0.04), w, 0.16, 0.14, dark);
          for (const e of [-0.6, 0.6])
            m.box(
              x + e,
              lo + h / 2,
              z + a * (d / 2 + 0.02),
              0.05,
              h - 0.4,
              0.06,
              0xb9bdbc,
            );
        }
      } else if (look === "leg") {
        m.box(x, h / 2, z, w, h, d, paint);
        m.box(x, 0.5, z, w + 0.7, 1, d + 0.9, dark);
      } else if (look === "crane") {
        m.box(x, lo + h / 2, z, w, h, d, paint);
        for (let k = 0; k < 14; k++)
          for (const t of [-1, 1])
            m.box(
              x - w / 2 + 2.4 + k * 4.4,
              lo + h / 2,
              z + t * (d / 2 + 0.03),
              0.2,
              h * 0.94,
              0.06,
              0x8c6614,
              0,
              k % 2 ? 0.75 : -0.75,
            );
        for (const t of [-8, 8]) m.box(-687, 23.4, z + t, 22, 1.4, 1.2, paint);
        for (const e of [-697, -677]) {
          m.box(e, 23.4, z, 1.2, 1.4, 16, paint);
          m.box(e, 11, z, 0.7, 0.7, 16, paint);
        }
        // Mast, stays, cabin and the hook with its box.
        m.rod([-697, hi, z], [-690, hi + 13, z], 0.4, paint, 6);
        m.rod([-677, hi, z], [-690, hi + 13, z], 0.4, paint, 6);
        for (const e of [-731, -716, -673])
          m.rod([-690, hi + 13, z], [e, hi, z], 0.09, dark, 5);
        m.box(-712, lo - 1.3, z, 3, 2.4, 2.6, 0xe7e3d6);
        m.box(-713.1, lo - 1.2, z, 1, 1.4, 2.3, 0x24323a);
        for (const e of [-1, 1])
          for (const f of [-1, 1])
            m.rod(
              [-722 + e, lo, z + f],
              [-722 + e, 15.6, z + f * 2],
              0.04,
              dark,
              4,
            );
        ribs.walls(
          { x: -722, z, w: 2.5, d: 12.2 },
          12.9,
          15.5,
          z < -250 ? 0x3f6278 : 0x8a4a33,
          1.6,
          2.6,
          false,
        );
        m.box(-722, 15.5, z, 2.5, 0.1, 12.2, dark);
        m.box(-722, 12.9, z, 2.5, 0.1, 12.2, dark);
        light.box(-690, hi + 13.2, z, 0.4, 0.4, 0.4, 0xff3b2f);
      } else if (look === "hull") {
        hull();
      } else if (look === "bulwark") {
        m.box(x, lo + h / 2, z, w, h, d, 0x7c2f28);
        m.box(x, hi, z, w + 0.16, 0.08, d, 0xe9e4d6);
      } else if (look === "bridge") {
        m.box(x, lo + 4.4, z, w, 8.8, d, 0xefece2);
        m.box(x, lo + 10.4, z, w + 3.4, 3.2, d - 3, 0xefece2);
        m.box(x, lo + 10.7, z, w + 3.5, 1.3, d - 2.9, 0x22313a);
        m.box(x, hi + 0.1, z, w + 4, 0.3, d - 2.4, 0xb23a30);
        for (let f = 0; f < 3; f++)
          for (let k = -3; k <= 3; k++)
            for (const t of [-1, 1]) {
              m.box(
                x + k * 2.2,
                lo + 1.7 + f * 2.7,
                z + t * (d / 2 + 0.03),
                1,
                1,
                0.08,
                0x2a3942,
              );
              if ((k + f * 2 + t) % 3 === 0)
                light.box(
                  x + k * 2.2,
                  lo + 1.7 + f * 2.7,
                  z + t * (d / 2 + 0.08),
                  0.84,
                  0.84,
                  0.02,
                  warm,
                );
            }
        for (const e of [-3, 3])
          m.rod([x + e, hi, z], [x + e, hi + 6 + e / 3, z], 0.1, 0xefece2, 6);
        m.box(x, hi + 4, z, 4.6, 0.3, 0.4, 0xefece2);
      } else if (look === "funnel") {
        m.box(x, lo + h / 2, z, w, h, d, 0xb23a30);
        m.box(x, hi - 0.8, z, w + 0.1, 1.6, d + 0.1, dark);
        m.box(x, hi - 3, z, w + 0.1, 0.8, d + 0.1, 0xe0a021);
      } else if (look === "plank") {
        m.box(x, hi - 0.08, z, w + 0.1, 0.16, d, 0x9a8f7c);
        for (const t of [-1, 1]) {
          m.rod(
            [x, hi, z + t * 1.25],
            [x, hi + 1, z + t * 1.25],
            0.035,
            0xe0b32a,
            5,
          );
          m.box(
            x,
            hi + 1,
            z + t * 1.25,
            w + 0.1,
            0.06,
            0.06,
            0xe0b32a,
            0,
            -0.19,
          );
        }
      } else if (look === "bollard") {
        m.add(new T.CylinderGeometry(0.22, 0.28, 0.6, 10), dark, [x, 0.3, z]);
        m.add(new T.CylinderGeometry(0.34, 0.3, 0.2, 10), dark, [x, 0.66, z]);
      } else if (look === "barrels") {
        for (let k = 0; k < 7; k++) {
          const a = k * 1.05,
            r = k ? 0.95 : 0;
          m.add(
            new T.CylinderGeometry(0.31, 0.31, 0.95, 12),
            [0x2f5f86, 0xa8432f, 0xc79a34][k % 3],
            [x + cos(a) * r, 0.48, z + sin(a) * r],
          );
        }
      } else if (look === "terrace" || look === "step") {
        m.box(x, lo + h / 2, z, w, h, d, paint);
        if (look === "terrace") {
          m.box(x, hi - 0.06, z, w + 0.24, 0.14, d + 0.24, 0xd9cdb6);
          // Gardens in front with a stone path to the stairs, paving above.
          floor.flat(
            x,
            z,
            w - 0.4,
            d - 0.4,
            hi + 0.014,
            lo ? 0xcbbd9f : 0x718f4a,
            3,
          );
          if (!lo)
            floor.flat(x, z + d / 4, 8, d / 2 - 0.4, hi + 0.022, 0xc9bb9c, 3);
          // Courses of stone on the retaining walls.
          for (let y = lo + 0.4; y < hi - 0.2; y += 0.4)
            for (const t of [-1, 1]) {
              m.box(x, y, z + t * (d / 2 + 0.005), w, 0.03, 0.02, 0x8d8069);
              m.box(x + t * (w / 2 + 0.005), y, z, 0.02, 0.03, d, 0x8d8069);
            }
        } else m.box(x, hi - 0.03, z, w + 0.04, 0.06, d + 0.04, 0xe3d8c3);
      } else if (look === "villa") {
        m.box(x, lo + h / 2, z, w, h, d, paint);
        m.box(x, hi + 0.12, z, w + 1.6, 0.3, d + 1.8, 0xfaf8f3);
        // Glass across the front between slim posts.
        const n = max(2, round((w - 2) / 3.4)),
          bay = (w - 2) / n;
        for (let k = 0; k < n; k++) {
          const u = -w / 2 + 1 + bay * (k + 0.5);
          front(u, lo + h * 0.46, 0.03, bay - 0.24, h * 0.82, 0.08, 0x2a4250);
          front(
            u,
            lo + h * 0.46,
            0.075,
            bay - 0.5,
            h * 0.76,
            0.01,
            k % 3 ? 0x7fa4b3 : 0x4d6a78,
          );
          if ((k + round(x)) % 2)
            front(
              u,
              lo + h * 0.46,
              0.09,
              bay - 0.5,
              h * 0.76,
              0.01,
              warm,
              light,
            );
        }
        front(-w / 2 + 0.6, lo + h / 2, 0.5, 0.9, h, 1.2, 0xb08a5e);
        for (const t of [-1, 1])
          m.box(
            x + t * (w / 2 + 0.03),
            lo + h * 0.55,
            z,
            0.06,
            h * 0.4,
            d * 0.4,
            0x2a4250,
          );
      } else if (look === "pool") {
        for (const t of [-1, 1]) {
          m.box(x, lo + h / 2, z + t * (d / 2 - 0.3), w, h, 0.6, paint);
          m.box(x + t * (w / 2 - 0.3), lo + h / 2, z, 0.6, h, d, paint);
        }
        m.box(x, lo + 0.1, z, w - 1, 0.2, d - 1, 0x2fb6c9);
        light.box(x, lo + 0.3, z, w - 1.2, 0.01, d - 1.2, 0x43c9d8);
      } else if (look === "hedge") {
        m.box(x, lo + h / 2, z, w, h, d, 0x3f6433);
        for (let k = 0; k < w; k += 0.8)
          m.box(
            x - w / 2 + 0.4 + k,
            lo + h * (0.55 + 0.3 * abs(sin(k * 5))),
            z,
            0.75,
            h * 0.62,
            d + 0.16 + 0.12 * sin(k * 3),
            k % 1.6 < 0.8 ? 0x4b7440 : 0x37592d,
          );
      } else if (look === "pillar") {
        m.box(x, lo + h / 2, z, w, h, d, paint);
        light.box(x, hi + 0.2, z, 0.44, 0.4, 0.44, 0xffecc0);
      } else if (look === "pier") {
        m.box(x, hi - 0.1, z, w, 0.2, d, 0x9a7a55);
        const cols = round(w / 0.5);
        for (let k = 0; k < cols; k += 2)
          m.box(
            x - w / 2 + (k + 0.5) * (w / cols),
            hi + 0.006,
            z,
            w / cols - 0.05,
            0.02,
            d,
            k % 4 ? 0xa98860 : 0x8a6b48,
          );
        for (let u = -w / 2 + 3; u < w / 2; u += 9)
          for (const t of [-1, 0, 1]) {
            if (bed(x + u, z) > -0.7) continue;
            m.add(new T.CylinderGeometry(0.28, 0.32, 6.4, 8), 0x5a4632, [
              x + u,
              -3.4,
              z + t * (d / 2 - 0.7),
            ]);
          }
      } else if (look === "rail") {
        const along = w > d,
          n = max(w, d);
        for (const y of [0.5, 1.05])
          m.box(x, y, z, along ? n : 0.08, 0.07, along ? 0.08 : n, 0xf3efe4);
        for (let u = -n / 2; u <= n / 2 + 0.1; u += n / round(n / 2.4))
          m.box(
            x + (along ? u : 0),
            0.53,
            z + (along ? 0 : u),
            0.1,
            1.06,
            0.1,
            0xf3efe4,
          );
      } else if (look === "strut") {
        const y = wheel.y;
        for (const e of [-1, 1])
          m.rod([x + e * 6, 0, z], [x, y, z], 0.34, 0xf3efe4, 8);
        m.box(x, 0.3, z, 13.6, 0.6, 1.2, 0xd9d2c4);
      } else if (look === "stand") {
        m.box(x, 0.55, z, w, 1.1, d, 0xf5eee0);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            m.box(
              x + a * (w / 2 - 0.1),
              1.6,
              z + b * (d / 2 - 0.1),
              0.16,
              3.2,
              0.16,
              0xf5eee0,
            );
        m.box(x, 1.7, z - s * (d / 2 - 0.1), w, 2.4, 0.12, paint);
        for (let k = 0; k < 8; k++)
          m.box(
            x - w / 2 + (k + 0.5) * (w / 8),
            3.35,
            z,
            w / 8,
            0.16,
            d + 1.2,
            k % 2 ? 0xf5eee0 : paint,
            0.05,
          );
        light.box(x, 3.18, z, w - 1, 0.06, 0.3, 0xffe9bd);
      } else if (look === "bar") {
        m.box(x, lo + 0.55, z, w, 1.1, d, paint);
        m.box(x, lo + 1.14, z, w + 0.4, 0.1, d + 0.4, 0xd8b483);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            m.rod(
              [x + a * (w / 2 - 0.2), lo, z + b * (d / 2 - 0.2)],
              [x + a * (w / 2 - 0.2), lo + 2.8, z + b * (d / 2 - 0.2)],
              0.1,
              wood,
              6,
            );
        const r = hypot(w, d) / 2 + 0.9;
        m.add(
          new T.ConeGeometry(r, 1.8, 4, 1).rotateY(PI / 4),
          0xb39254,
          [x, lo + 3.5, z],
          [0, 0, 0],
          [(w + 2) / (r * 1.42), 1, (d + 2) / (r * 1.42)],
        );
        for (let k = 0; k < 7; k++)
          m.box(
            x - w * 0.3 + k * w * 0.1,
            lo + 1.36,
            z,
            0.1,
            0.34,
            0.1,
            [0x3f8f5a, 0xb5552f, 0xd9b84a][k % 3],
          );
        light.box(x, lo + 2.7, z, 0.3, 0.3, 0.3, 0xffdca0);
      } else if (look === "tower") {
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            m.rod(
              [x + a * 1.5, lo - 0.4, z + b * 1.5],
              [x + a * 1.1, lo + 2.2, z + b * 1.1],
              0.1,
              0xf3efe4,
              6,
            );
        m.box(x, lo + 2.25, z, 3.2, 0.16, 3.2, 0xd9c9a4);
        m.box(x + 0.3, lo + 3.2, z, 2.1, 1.8, 2.3, paint);
        m.box(x - 0.78, lo + 3.4, z, 0.06, 0.9, 1.6, 0x2b4350);
        m.box(x, lo + 4.25, z, 3.4, 0.16, 3.2, 0xfbf7ef, 0, 0.06);
        m.box(x + 2.4, lo + 1.1, z, 2.6, 0.1, 1, 0xd9c9a4, 0, -0.9);
      } else if (look === "rocks") {
        for (let k = 0; k < 46; k++) {
          const r = 1.3 + ((k * 7) % 5) * 0.32;
          m.add(
            new T.DodecahedronGeometry(r),
            [0x6d6a64, 0x5a5853, 0x7d7a72][k % 3],
            [
              x - w / 2 + ((k * 13.7) % w),
              -1.1 + ((k * 3) % 4) * 0.42,
              z + ((k * 5.3) % d) - d / 2,
            ],
            [k, k * 2, k * 3],
          );
        }
        m.box(x, -2.6, z, w, 6, d - 2, 0x55534e);
      } else if (look === "lamp") {
        const post =
          i === 0 ? wood : i === 3 ? 0x2b2b2e : i === 1 ? 0xf3efe4 : steel;
        const bulb = i === 1 && x < coast && abs(z - 150) < 8 ? 4.2 : 4.6;
        m.rod(
          [x, 0, z],
          [x, bulb + 0.3 + (i === 0 ? 2.6 : 0), z],
          i === 0 ? 0.13 : 0.075,
          post,
          7,
        );
        m.box(x, bulb + 0.2, z, 0.5, 0.14, 0.5, post);
        light.box(
          x,
          bulb,
          z,
          0.34,
          i === 0 ? 0.16 : 0.42,
          0.34,
          i === 0 ? 0xffb765 : 0xffebbd,
        );
        if (i === 0) {
          // Wooden poles with cables along the street.
          m.box(x, 6.7, z, 1.9, 0.14, 0.14, wood);
        }
      } else if (look === "mast") {
        m.rod([x, 0, z], [x, 8.2, z], 0.12, steel, 7);
        m.box(x, 8.2, z, 1.8, 0.2, 0.4, dark);
        light.box(x, 8.06, z, 1.6, 0.08, 0.3, 0xfff1cc);
      } else if (look === "chinup") {
        // Posts and two bars of the open-air gym.
        const y = lo;
        for (const t of [-1, 0, 1])
          m.rod(
            [x, y, z + t * 1.6],
            [x, y + (t < 0 ? 1.7 : 2.5), z + t * 1.6],
            0.055,
            0xd7553a,
            8,
          );
        m.rod([x, y + 2.45, z], [x, y + 2.45, z + 1.6], 0.035, steel, 8);
        m.rod([x, y + 1.65, z - 1.6], [x, y + 1.65, z], 0.035, steel, 8);
      } else if (look === "lift") {
        // A bench under a rack with a loaded bar.
        const y = lo;
        m.box(x, y + 0.44, z, 1.5, 0.09, 0.36, 0x2b4a6b);
        for (const t of [-0.6, 0.6])
          m.box(x + t, y + 0.2, z, 0.08, 0.4, 0.3, dark);
        for (const t of [-0.5, 0.5])
          m.rod(
            [x + 0.55, y, z + t],
            [x + 0.55, y + 1.08, z + t],
            0.035,
            0xd7553a,
            8,
          );
        m.rod(
          [x + 0.55, y + 1.1, z - 0.95],
          [x + 0.55, y + 1.1, z + 0.95],
          0.018,
          steel,
          8,
        );
        for (const t of [-0.8, -0.72, 0.72, 0.8])
          m.add(
            new T.CylinderGeometry(0.2, 0.2, 0.05, 18).rotateX(PI / 2),
            t * t > 0.6 ? 0xb93a2f : 0x23282c,
            [x + 0.55, y + 1.1, z + t],
          );
      } else if (look === "bench") {
        m.box(x, 0.44, z, w, 0.08, d, 0xa9793f);
        m.box(x + 0.3, 0.75, z, 0.08, 0.5, d, 0xa9793f);
        for (const t of [-1, 1])
          m.box(x, 0.2, z + t * (d / 2 - 0.2), w, 0.4, 0.1, dark);
      } else if (look === "picket") {
        const n = round(d / 0.34);
        for (let k = 0; k <= n; k++)
          if ((k * 7) % 11)
            m.box(
              x,
              0.52,
              z - d / 2 + (k * d) / n,
              0.05,
              1.04 - 0.1 * (k % 3 === 0 ? 1 : 0),
              0.2,
              paint,
            );
        for (const y of [0.3, 0.8]) m.box(x + 0.04, y, z, 0.06, 0.08, d, paint);
      } else if (look === "husk") {
        const along = w > d,
          a = max(w, d),
          part = (
            u: number,
            y: number,
            l: number,
            h: number,
            wide: number,
            tone: number,
          ) =>
            m.box(
              x + (along ? u : 0),
              y,
              z + (along ? 0 : u),
              along ? l : wide,
              h,
              along ? wide : l,
              tone,
            );
        part(0, 0.5, a, 0.5, 1.8, paint);
        part(a * 0.32, 0.78, a * 0.3, 0.12, 1.7, 0x4b3527);
        part(-0.1, 1, a * 0.44, 0.5, 1.5, 0x2a2523);
        part(-0.1, 1.26, a * 0.38, 0.08, 1.4, paint);
        for (const e of [-1.4, 1.4]) part(e, 0.28, 0.5, 0.5, 1.9, 0x191817);
      } else if (look === "skip") {
        m.box(x, 0.75, z, w, 1.1, d, paint);
        m.box(x, 1.36, z, w + 0.12, 0.12, d + 0.12, dark);
        m.box(x, 0.12, z, w - 0.4, 0.2, d - 0.4, dark);
        m.box(x + w * 0.1, 1.5, z, w * 0.5, 0.3, d * 0.5, 0x3b3f35, 0.1, 0.2);
      } else if (look === "shack") {
        plank.walls(p, 0, h, paint, 3, 3, false);
        m.box(x, h + 0.1, z, w + 0.6, 0.12, d + 0.6, 0x75513c, 0.08);
      } else if (look === "hoop") {
        m.rod([x, 0, z], [x, 3.4, z], 0.09, steel, 8);
        const o = s * 1.1;
        m.rod([x, 3.3, z], [x + o * 0.8, 3.4, z], 0.06, steel, 6);
        m.box(x + o * 0.82, 3.35, z, 0.06, 1.1, 1.8, 0xe9e6dc);
        m.box(x + o * 0.86, 3.2, z, 0.05, 0.5, 0.6, 0xc8432f);
        m.add(
          new T.TorusGeometry(0.24, 0.022, 6, 18).rotateX(PI / 2),
          0xe0622e,
          [x + o * 0.86 + s * 0.27, 3.05, z],
        );
      } else if (look === "fence") {
        const along = w > d,
          n = max(w, d);
        for (let u = -n / 2; u <= n / 2 + 0.01; u += n / round(n / 3.4))
          m.rod(
            [x + (along ? u : 0), 0, z + (along ? 0 : u)],
            [x + (along ? u : 0), h, z + (along ? 0 : u)],
            0.045,
            steel,
            5,
          );
        for (let y = 0.3; y <= h; y += 0.31)
          m.box(x, y, z, along ? n : 0.018, 0.018, along ? 0.018 : n, 0x8f9896);
        for (let u = -n / 2; u < n / 2; u += 0.31)
          m.box(
            x + (along ? u : 0),
            h / 2,
            z + (along ? 0 : u),
            0.016,
            h,
            0.016,
            0x8f9896,
          );
      }
    }
    // A freighter's hull through a few cross sections, the bow to the north.
    function hull() {
      const { x, z, w, d, deck } = ship,
        rows = [
          [-1, 0.06, 2.6],
          [-0.94, 0.4, 1.8],
          [-0.84, 0.8, 0.9],
          [-0.7, 1, 0],
          [0, 1, 0],
          [0.9, 1, 0],
          [1, 0.86, 0.3],
        ].map(([t, wide, rise]) => {
          const at = z + (t * d) / 2 - (t < -0.9 ? 5 : 0),
            half = (w / 2) * wide;
          return (
            [
              [-half, deck + rise],
              [-half, 0.2],
              [-half * 0.96, -1],
              [-half * 0.7, -6],
              [half * 0.7, -6],
              [half * 0.96, -1],
              [half, 0.2],
              [half, deck + rise],
            ] as const
          ).map(([a, y]) => new T.Vector3(x + a, y, at));
        });
      m.skin(rows, (_i, j) =>
        j === 0 || j === 6
          ? 0x23303c
          : j === 1 || j === 5
            ? 0xe9e4d6
            : 0x8a2f28,
      );
      m.box(x, deck - 0.06, z + 2, w - 0.1, 0.12, d - 14, 0x6e5148);
      m.skin(
        [rows[6], rows[6].map((v) => new T.Vector3(x, v.y, v.z + 0.01))],
        0x23303c,
      );
      m.box(x, deck + 0.9, z - d / 2 + 3, 5, 0.12, 9, 0x6e5148, 0.2);
      m.rod([x, deck, z - 56], [x, deck + 9, z - 56], 0.18, 0xefece2, 7);
      light.box(x, deck + 9, z - 56, 0.3, 0.3, 0.3, 0xffffff);
    }
    function small(q: (typeof trims)[number]) {
      const { x, z, look } = q,
        y = q.y ?? 0,
        paint = q.paint ?? 0xffffff;
      if (look === "bin") {
        m.box(x, 0.5, z, 0.6, 0.95, 0.66, 0x33463c);
        m.box(x, 1.02, z, 0.66, 0.08, 0.72, dark);
      } else if (look === "shrub") {
        for (let k = 0; k < 4; k++)
          m.add(
            new T.IcosahedronGeometry(0.45 + 0.1 * (k % 2), 0),
            paint,
            [x + cos(k * 1.7) * 0.4, 0.35, z + sin(k * 1.7) * 0.4],
            [k, k, 0],
          );
      } else if (look === "laundry") {
        const w = q.w ?? 8;
        for (const s of [-1, 1])
          m.rod(
            [x + (s * w) / 2, 0, z],
            [x + (s * w) / 2, 2.3, z],
            0.05,
            wood,
            5,
          );
        m.box(x, 2.24, z, w, 0.02, 0.02, 0xdcd8cc);
        for (let k = 0; k < 7; k++)
          m.box(
            x - w / 2 + 1 + k * 1.1,
            1.75 - (k % 2) * 0.15,
            z,
            0.8,
            0.95 + (k % 2) * 0.3,
            0.03,
            [
              0xb8553a, 0xe8e2d2, 0x4f7a9a, 0xc9a24a, 0x7a8f6a, 0xd8d3c6,
              0x6b4f86,
            ][k],
          );
      } else if (look === "sofa") {
        m.box(x, 0.32, z, 2, 0.36, 0.85, paint);
        m.box(x, 0.68, z - 0.36, 2, 0.6, 0.2, paint);
        for (const s of [-1, 1])
          m.box(x + s * 0.95, 0.5, z, 0.22, 0.5, 0.85, paint);
      } else if (look === "drum") {
        // A fire in an oil drum.
        m.add(new T.CylinderGeometry(0.31, 0.31, 0.9, 12, 1, true), 0x5b3b2a, [
          x,
          0.45,
          z,
        ]);
        light.add(new T.ConeGeometry(0.24, 0.6, 7), 0xff9a35, [x, 1.05, z]);
        light.add(new T.ConeGeometry(0.13, 0.42, 6), 0xffe08a, [
          x + 0.05,
          1,
          z + 0.04,
        ]);
      } else if (look === "tyres") {
        for (let k = 0; k < 6; k++)
          m.add(
            new T.TorusGeometry(0.27, 0.11, 7, 14).rotateX(PI / 2),
            0x1b1b1c,
            [x + (k > 3 ? 0.8 : 0.05 * k), 0.12 + (k % 4) * 0.21, z],
          );
      } else if (look === "rubble") {
        for (let k = 0; k < 13; k++)
          m.box(
            x + cos(k * 2.4) * (0.3 + k * 0.17),
            0.16,
            z + sin(k * 2.4) * (0.3 + k * 0.17),
            0.5 + (k % 3) * 0.24,
            0.3,
            0.4,
            [0x9c6a4c, 0x8d8a83, 0x7a5b4d][k % 3],
            k,
            k * 0.6,
            k,
          );
      } else if (look === "weeds") {
        for (let k = 0; k < 16; k++)
          m.add(
            new T.ConeGeometry(0.1, 0.5 + (k % 4) * 0.16, 4),
            k % 2 ? 0x7c8a3f : 0x96934c,
            [x + cos(k * 2.4) * k * 0.24, 0.25, z + sin(k * 2.4) * k * 0.24],
            [0.2 * sin(k), 0, 0.2 * cos(k)],
          );
      } else if (look === "court") {
        const w = q.w!,
          d = q.d!;
        floor.flat(x, z, w, d, 0.03, 0x5a7f86);
        const line = (a: number, b: number, w: number, d: number) =>
          m.box(x + a, 0.036, z + b, w, 0.012, d, 0xf0ead8);
        for (const s of [-1, 1]) {
          line(0, s * (d / 2 - 1), w - 2, 0.1);
          line(s * (w / 2 - 1), 0, 0.1, d - 2);
          line(s * (w / 2 - 6.6), 0, 0.1, 4.8);
          for (const t of [-1, 1]) line(s * (w / 2 - 3.8), t * 2.4, 5.6, 0.1);
        }
        line(0, 0, 0.1, d - 2);
        m.add(new T.RingGeometry(1.7, 1.8, 32).rotateX(-PI / 2), 0xf0ead8, [
          x,
          0.043,
          z,
        ]);
      } else if (look === "parasol") {
        const h = q.h ?? 2.4;
        m.rod([x, y - 0.3, z], [x, y + h, z], 0.035, 0xf3efe4, 6);
        for (let k = 0; k < 8; k++)
          m.add(
            new T.ConeGeometry(1.5, 0.5, 2, 1, true, (k * PI) / 4, PI / 4),
            k % 2 ? 0xfbf7ef : paint,
            [x, y + h, z],
          );
      } else if (look === "towel")
        m.box(x, y + 0.05, z, 1, 0.02, 2, paint, 0, 0.032);
      else if (look === "lounger") {
        const a = q.yaw ?? 0,
          s = sin(a),
          c = cos(a);
        m.box(x, y + 0.32, z, 0.66, 0.06, 1.3, paint, 0, 0, a);
        m.box(
          x - s * 0.85,
          y + 0.55,
          z - c * 0.85,
          0.66,
          0.06,
          0.7,
          paint,
          0.72,
          0,
          a,
        );
        for (const t of [-0.5, 0.5])
          m.box(
            x + s * t,
            y + 0.14,
            z + c * t,
            0.6,
            0.3,
            0.05,
            0xe8e0d0,
            0,
            0,
            a,
          );
      } else if (look === "net") {
        for (const s of [-1, 1])
          m.rod(
            [x, y - 0.4, z + (s * q.w!) / 2],
            [x, y + 2.4, z + (s * q.w!) / 2],
            0.06,
            wood,
            6,
          );
        for (let k = 0; k < 6; k++)
          m.box(
            x,
            y + 1.5 + k * 0.17,
            z,
            0.02,
            k % 5 ? 0.015 : 0.06,
            q.w!,
            0xf5f0e4,
          );
        for (let k = 0; k < 46; k++)
          m.box(
            x,
            y + 1.92,
            z - q.w! / 2 + (k * q.w!) / 45,
            0.015,
            0.85,
            0.015,
            0xf5f0e4,
          );
      } else if (look === "pallets")
        for (let k = 0; k < 5; k++)
          m.box(
            x + 1.5 * (k % 2),
            0.1 + 0.16 * k,
            z,
            1.2,
            0.12,
            1.1,
            k % 2 ? 0xb08a5a : 0x9a7648,
            0,
            0,
            k * 0.06,
          );
      else if (look === "lawn")
        floor.flat(x, z, q.w!, q.d!, y + 0.03, 0x6f9448, 3);
      else if (look === "tennis") {
        floor.flat(x, z, q.w!, q.d!, y + 0.03, 0x4f8a5b);
        for (const s of [-1, 1]) {
          m.box(x, y + 0.04, z + s * 5, 20, 0.012, 0.1, 0xffffff);
          m.box(x + s * 10, y + 0.04, z, 0.1, 0.012, 10, 0xffffff);
          m.box(x + s * 5.4, y + 0.04, z, 0.1, 0.012, 8, 0xffffff);
        }
        m.box(x, y + 0.5, z, 0.04, 0.9, 11, 0xe9e6dc);
      } else if (look === "cypress") {
        const h = q.h ?? 5;
        m.add(new T.ConeGeometry(0.75, h, 9), 0x2f5232, [
          x,
          y + h / 2 + 0.3,
          z,
        ]);
        m.add(
          new T.ConeGeometry(0.62, h * 0.7, 7),
          0x3b6340,
          [x + 0.08, y + h / 2 - 0.2, z + 0.06],
          [0, 0.4, 0],
        );
      }
    }
    // Cables from pole to pole.
    if (i === 0) {
      const posts = props.filter((p) => p.look === "lamp" && inside(p));
      for (const a of posts)
        for (const b of posts) {
          const dx = b.x - a.x,
            dz = b.z - a.z;
          if (!(
            (dx > 0 && abs(dz) < 0.1 && dx < 80) ||
            (dz > 0 && abs(dx) < 0.1 && dz < 80)
          ))
            continue;
          if ((abs(dx) > 12 && abs(dx) < 60) || (abs(dz) > 12 && abs(dz) < 60))
            continue;
          for (const o of [-0.8, 0.8]) {
            let last: [number, number, number] | undefined;
            for (let k = 0; k <= 6; k++) {
              const t = k / 6,
                p: [number, number, number] = [
                  a.x + dx * t + (dz ? o : 0),
                  6.8 - 4 * t * (1 - t) * 0.9,
                  a.z + dz * t + (dx ? o * 0.2 : 0),
                ];
              if (last) m.rod(last, p, 0.018, 0x141414, 3);
              last = p;
            }
          }
        }
    }
    for (const [s, k] of [
      [brick, skins.bricks],
      [deco, skins.deco],
      [ribs, skins.ribbed],
      [plank, skins.boards],
      [floor, skins.floor],
    ] as const) {
      if (!s.size) continue;
      const mesh = s.finish(k);
      if (s === floor) mesh.castShadow = false;
      group.add(mesh);
    }
    const solid = m.finish(body);
    solid.castShadow = solid.receiveShadow = true;
    group.add(solid, light.finish(shine));
    return group;
  });
  // Paintings and name signs.
  const neon: T.MeshBasicMaterial[] = [];
  districts.forEach((_, i) => {
    const own = murals.filter((q) => q.gang === i),
      art = own.filter((q) => !q.text),
      names = own.filter((q) => q.text);
    for (const kind of [0, 1]) {
      const list = art.filter((_, k) => k % 2 === kind);
      if (!list.length) continue;
      const mesh = new T.Mesh(
        plates(list),
        new T.MeshStandardMaterial({
          map: graffiti(i, kind),
          transparent: true,
          alphaTest: 0.02,
          roughness: 0.9,
          depthWrite: false,
        }),
      );
      mesh.receiveShadow = true;
      groups[i].add(mesh);
    }
    if (!names.length) return;
    const rows = names.length,
      map = picture(1024, 128 * rows, (g) => {
        names.forEach((q, k) => {
          g.fillStyle = "#16191c";
          g.fillRect(0, k * 128, 1024, 128);
          g.textAlign = "center";
          g.textBaseline = "middle";
          const wide = (128 * q.w) / q.h;
          g.save();
          g.translate(512, k * 128 + 68);
          g.scale(1024 / wide, 1);
          let size = 92;
          do g.font = `800 ${(size -= 2)}px "Arial Narrow", Arial`;
          while (g.measureText(q.text!).width > wide * 0.92);
          g.shadowColor = q.tone!;
          g.shadowBlur = 16;
          g.fillStyle = q.tone!;
          g.fillText(q.text!, 0, 0);
          g.shadowBlur = 0;
          g.fillText(q.text!, 0, 0);
          g.restore();
        });
      }),
      paint = new T.MeshBasicMaterial({ map });
    neon.push(wire(paint, "color"));
    groups[i].add(new T.Mesh(plates(names, rows), paint));
  });
  const grow = palms(),
    spin = new T.Object3D();
  districts.forEach((d, i) =>
    grow(
      trims.filter(
        (q) =>
          q.look === "palm" &&
          q.x > d.x0 &&
          q.x < d.x1 &&
          q.z > d.z0 &&
          q.z < d.z1,
      ),
      groups[i],
    ),
  );

  // The shore: sea, sloping sand, quay walls and the strip beside the road.
  const shore = new T.Group();
  root.add(shore);
  const surface = new T.Mesh(
    new T.PlaneGeometry(3400, 7000, 1, 1).rotateX(-PI / 2),
    water(time, !low),
  );
  surface.position.set(sand - 1700, sea, 0);
  shore.add(surface);
  const grains = new T.MeshStandardMaterial({
      map: picture(
        256,
        256,
        (g, w, h) => {
          g.fillStyle = "#e2c795";
          g.fillRect(0, 0, w, h);
          spray(
            g,
            12000,
            ["#f4dfb455", "#c5a56f55", "#a5875444", "#fff3d455"],
            2,
          );
        },
        true,
      ),
      roughness: 1,
    }),
    slope = new T.PlaneGeometry(150, 300, 30, 40).rotateX(-PI / 2),
    p = slope.attributes.position,
    uv = slope.attributes.uv;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k) + sand - 75,
      z = p.getZ(k) + 150;
    p.setY(
      k,
      bed(x, z) + (x < sand - 1 ? 0.03 * sin(x * 0.7) * sin(z * 0.31) : 0),
    );
    uv.setXY(k, x / 5, z / 5);
  }
  slope.computeVertexNormals();
  const beach = new T.Mesh(slope, grains);
  beach.position.set(sand - 75, 0, 150);
  beach.receiveShadow = true;
  shore.add(beach);
  const wall = mesher(),
    kerb = 0xb7b1a3,
    face = 0x77736a;
  function cliff(x: number, z0: number, z1: number) {
    wall.box(x + 0.4, -3, (z0 + z1) / 2, 0.8, 6, z1 - z0, face);
    wall.box(x + 0.5, 0, (z0 + z1) / 2, 1.1, 0.14, z1 - z0, kerb);
  }
  cliff(quay, -3400, -400);
  cliff(dock, -400, -100);
  cliff(quay, -100, 0);
  cliff(quay, 300, 3400);
  for (const z of [-400, -100]) {
    wall.box((dock + quay) / 2, -3, z, dock - quay, 6, 0.8, face);
    wall.box((dock + quay) / 2, 0, z, quay - dock, 0.14, 1, kerb);
  }
  for (const z of [0, 300])
    wall.box((quay + sand) / 2, -3, z, sand - quay, 6, 0.6, face);
  // Tyres soften the berth.
  for (let z = -392; z < -104; z += 9)
    wall.add(new T.TorusGeometry(0.42, 0.17, 8, 14).rotateY(PI / 2), 0x1b1b1c, [
      dock - 0.15,
      -0.8,
      z,
    ]);
  const rim = wall.finish(body);
  rim.receiveShadow = true;
  shore.add(rim);
  const strip = sheets();
  for (const [z0, z1] of [
    [-1400, -400],
    [-100, 0],
    [300, 1400],
  ])
    strip.flat(
      (quay - 607.5) / 2,
      (z0 + z1) / 2,
      -607.5 - quay,
      z1 - z0,
      0.02,
      0xc9c3b4,
      4,
    );
  const path = strip.finish(skins.floor);
  path.castShadow = false;
  shore.add(path);

  // The big wheel turns. Its cabins stay level.
  const ring = new T.Group(),
    spokes = mesher(),
    bulbs = mesher(),
    hues = [0xff7fa6, 0x6ff0e0, 0xffd35c, 0x79c8ff];
  for (const s of [-1, 1]) {
    for (const r of [wheel.r, wheel.r - 1.6])
      spokes.add(new T.TorusGeometry(r, 0.11, 6, 48), 0xf7f3ea, [
        0,
        0,
        s * 1.5,
      ]);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * PI * 2;
      spokes.rod(
        [0, 0, s * 1.9],
        [cos(a) * wheel.r, sin(a) * wheel.r, s * 1.5],
        0.06,
        0xf7f3ea,
        5,
      );
      for (let j = 0; j < 4; j++) {
        const e = a + (j / 48) * PI * 2;
        bulbs.box(
          cos(e) * (wheel.r + 0.14),
          sin(e) * (wheel.r + 0.14),
          s * 1.6,
          0.26,
          0.26,
          0.14,
          hues[(k + j) % 4],
        );
      }
      if (s > 0)
        spokes.rod(
          [cos(a) * wheel.r, sin(a) * wheel.r, -1.5],
          [cos(a) * wheel.r, sin(a) * wheel.r, 1.5],
          0.07,
          0xf7f3ea,
          5,
        );
    }
  }
  spokes.add(new T.CylinderGeometry(0.7, 0.7, 9, 16).rotateX(PI / 2), 0xd9b23a);
  ring.add(spokes.finish(body), bulbs.finish(shine));
  ring.position.set(wheel.x, wheel.y, wheel.z);
  groups[1].add(ring);
  const seat = mesher();
  seat.box(0, -1.75, 0, 1.7, 0.7, 1.9, 0xffffff);
  seat.box(0, -0.35, 0, 1.9, 0.14, 2.1, 0xffffff);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      seat.box(a * 0.8, -0.95, b * 0.9, 0.07, 1.1, 0.07, 0xf0f0f0);
  const mould = seat.finish(body),
    cabins = new T.InstancedMesh(mould.geometry, body, 12);
  cabins.castShadow = true;
  cabins.frustumCulled = false;
  for (let k = 0; k < 12; k++) cabins.setColorAt(k, new T.Color(hues[k % 4]));
  groups[1].add(cabins);

  return {
    root,
    update(x: number, z: number, y: number, t: number, dim: number) {
      time.value = t;
      const reach = low ? 260 : y > 25 ? 900 : 430;
      districts.forEach((d, i) => {
        const dx = max(d.x0 - x, 0, x - d.x1),
          dz = max(d.z0 - z, 0, z - d.z1);
        groups[i].visible = hypot(dx, dz) < reach;
      });
      shore.visible = x < coast + 900;
      skins.bricks.emissiveIntensity = dim * 0.85;
      skins.deco.emissiveIntensity = dim * 0.9;
      const bloom = scene.userData.glow ?? 0;
      shine.color.setScalar(0.72 + 0.28 * dim + bloom);
      for (const m of neon) m.color.setScalar(0.8 + 0.3 * dim + bloom * 0.8);
      skins.floor.roughness = 0.95 - 0.5 * (scene.userData.wet ?? 0);
      if (!groups[1].visible) return;
      const o = spin,
        a = t * 0.09;
      ring.rotation.z = a;
      for (let k = 0; k < 12; k++) {
        const e = a + (k / 12) * PI * 2;
        o.position.set(
          wheel.x + cos(e) * wheel.r,
          wheel.y + sin(e) * wheel.r,
          wheel.z,
        );
        o.rotation.set(0, 0, 0.08 * sin(t * 0.8 + k));
        o.scale.set(1, 1, 1);
        o.updateMatrix();
        cabins.setMatrixAt(k, o.matrix);
      }
      cabins.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      root.traverse((q) => {
        if (!(q instanceof T.Mesh)) return;
        q.geometry.dispose();
        const list = Array.isArray(q.material) ? q.material : [q.material];
        for (const k of list) {
          k.map?.dispose();
          k.emissiveMap?.dispose();
          k.dispose();
        }
      });
    },
  };
}
