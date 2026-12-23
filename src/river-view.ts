// Water, the suspension bridge, boats and the ground on both banks.
import * as T from "three";
import { parts } from "./parts";
import { pierce } from "./depths-view";
import {
  bed,
  deck,
  east,
  half,
  panels,
  pylons,
  quay,
  river,
  shore,
  slipways,
  span,
} from "./shore";

type Boat = { x: number; z: number; yaw: number; v: number };
type State = {
  clock: number;
  level: number;
  storm: number;
  // 0 with the span raised, 1 with it down.
  down: number;
  boats: Boat[];
  low: boolean;
  still: boolean;
};
const steel = 0x5d4038,
  tar = 0x3b3a38,
  dark = 0x2a2624,
  paint = 0xa79a78;

function speckle(base: string, marks: string[], repeat: [number, number]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = marks[i % marks.length];
    ctx.globalAlpha = 0.25 + Math.random() * 0.4;
    ctx.fillRect(
      Math.random() * 256,
      Math.random() * 256,
      1 + Math.random() * 3,
      1 + Math.random() * 3,
    );
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(...repeat);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: 1 });
}
// Dark water with moving ripples, a pale sheen at low angles and foam where
// it is shallow or meets a pier.
function water(piers: T.Vector3[], time: { value: number }, fine: boolean) {
  const material = new T.MeshStandardMaterial({
    color: 0x1d3432,
    roughness: 0.16,
    transparent: true,
    opacity: 0.95,
  });
  if (fine) Object.assign(material, { defines: { STANDARD: "", FINE: "" } });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.uniforms.piers = { value: piers };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 spot;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nspot = (modelMatrix * vec4(position, 1.)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 spot;
uniform float time;
uniform vec3 piers[${piers.length}];
float grain(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5);
}
float wave(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x),
    mix(grain(i + vec2(0, 1)), grain(i + 1.), f.x), f.y);
}
float swell(vec2 p) {
  float h = wave(p * .35 - vec2(.2, .5) * time);
  h += .5 * wave(p * .9 + vec2(.5, -1.1) * time);
#ifdef FINE
  h += .22 * wave(p * 2.7 - vec2(.9, 1.6) * time);
#endif
  return h;
}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `vec2 at = spot.xz;
float away = length(spot - cameraPosition),
  h = swell(at), rough = .5 / (1. + away * .03);
vec3 tilt = vec3(h - swell(at + vec2(.25, 0)), 0., h - swell(at + vec2(0, .25)));
normal = normalize((viewMatrix * vec4(normalize(vec3(tilt.x * rough * 4., 1., tilt.z * rough * 4.)), 0.)).xyz);`,
      )
      .replace(
        "#include <opaque_fragment>",
        `float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 4.);
#ifdef USE_FOG
outgoingLight = mix(outgoingLight, fogColor * .82, clamp(rim, 0., 1.) * .68);
#endif
float shallow = spot.y + 4. * clamp((${shore.toFixed(1)} - spot.x) / 30., 0., 1.);
float foam = smoothstep(.45, .02, shallow + (h - .8) * .35);
foam = max(foam, smoothstep(1.6, .2, spot.x - ${quay.toFixed(1)} + (h - .8) * 1.4));
#ifdef FINE
for (int i = 0; i < ${piers.length}; i++) {
  vec2 q = abs(at - piers[i].xy) - vec2(1.2, 1.7) * piers[i].z;
  float d = length(max(q, 0.)), trail = step(piers[i].y, at.y) * 2.2;
  foam = max(foam, smoothstep(1. + trail, .1, d + (h - .8) * 1.6) * .8);
}
#endif
outgoingLight = mix(outgoingLight, vec3(.72, .76, .72) * (.12 + .9 * dot(fogColorish, vec3(.33))), foam * .7);
#include <opaque_fragment>`,
      )
      .replace(
        "dot(fogColorish, vec3(.33))",
        "dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(4.))",
      );
  };
  return material;
}
// An open boat, lofted from a few cross sections. The bow is at -Z.
function hull() {
  const root = new T.Group(),
    at: number[] = [],
    sections = [
      [-2.7, 0.04, 0.62],
      [-2.1, 0.5, 0.55],
      [-1.2, 0.86, 0.48],
      [0.2, 0.98, 0.45],
      [1.6, 0.93, 0.45],
      [2.3, 0.85, 0.46],
    ];
  const ring = ([z, w, top]: number[], inset: number) =>
    [
      [-w + inset, top],
      [-w * 0.72 + inset * 0.6, -0.12 + inset],
      [0, -0.3 + inset],
      [w * 0.72 - inset * 0.6, -0.12 + inset],
      [w - inset, top],
    ].map(([x, y]) => [x, y, z]);
  for (const inset of [0, 0.05])
    for (let i = 0; i < sections.length - 1; i++) {
      const a = ring(sections[i], Math.min(inset, sections[i][1] / 2)),
        b = ring(sections[i + 1], inset);
      for (let k = 0; k < 4; k++)
        at.push(
          ...a[k],
          ...b[k],
          ...a[k + 1],
          ...a[k + 1],
          ...b[k],
          ...b[k + 1],
        );
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  const shell = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      color: 0x6f7d78,
      roughness: 0.55,
      metalness: 0.25,
      side: T.DoubleSide,
    }),
  );
  root.add(shell);
  const { box, finish } = parts(root);
  box(0, 0.08, 2.3, 1.66, 0.72, 0.08, 0x59645f);
  for (const z of [-1, 0.5, 1.8]) box(0, 0.26, z, 1.6, 0.06, 0.32, 0x7a5b3c);
  box(0, -0.12, 0, 1.1, 0.03, 4, 0x4b4f47);
  // The outboard motor and its tiller.
  box(0, 0.72, 2.52, 0.34, 0.42, 0.44, 0x20252a);
  box(0, 0.1, 2.52, 0.12, 0.9, 0.16, 0x33393d);
  box(0.05, 0.72, 2.05, 0.05, 0.05, 0.6, 0x15181a, -0.12);
  for (const s of [-1, 1])
    for (const z of [-1.2, 0.4, 1.7])
      box(s * 0.92, 0.47, z, 0.08, 0.05, 1.1, 0x394340);
  finish();
  root.traverse((o) => {
    o.castShadow = o.receiveShadow = true;
  });
  return root;
}
function sign(lines: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#20453b";
  c.fillRect(0, 0, 512, 128);
  c.strokeStyle = c.fillStyle = "#d8d5c2";
  c.lineWidth = 5;
  c.strokeRect(8, 8, 496, 112);
  c.textAlign = "center";
  lines.forEach((line, i) => {
    c.font = i ? "28px Arial" : "bold 46px Arial";
    c.fillText(line, 256, i ? 102 : 60);
  });
  c.fillStyle = "#4a2d1c55";
  for (let i = 0; i < 70; i++)
    c.fillRect(
      Math.random() * 512,
      Math.random() * 128,
      3 + Math.random() * 9,
      14,
    );
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(9, 2.25),
    new T.MeshStandardMaterial({ map, roughness: 0.8 }),
  );
}
export function riverView(scene: T.Scene, fine: boolean) {
  const root = new T.Group();
  scene.add(root);
  // Both banks, so the far side is never an empty edge.
  const lawn = new T.Mesh(
    new T.PlaneGeometry(east + 160 - shore, 1120),
    speckle("#4a5230", ["#5d6638", "#363f22", "#69593a", "#72793f"], [60, 160]),
  );
  // The mine opens in the jungle floor.
  pierce(lawn.material);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.x = (east + 160 + shore) / 2;
  const mud = speckle("#6a5b42", ["#7d6d50", "#4f4433", "#8b7c5f"], [5, 160]),
    beach = new T.Mesh(new T.PlaneGeometry(Math.hypot(30, 4), 1120), mud);
  beach.rotation.set(-Math.PI / 2, Math.atan2(4, 30), 0, "ZXY");
  beach.rotation.set(-Math.PI / 2, 0, 0);
  beach.geometry.applyMatrix4(
    new T.Matrix4().makeRotationY(-Math.atan2(4, 30)),
  );
  beach.position.set(shore - 15, -2, 0);
  for (const m of [lawn, beach]) {
    m.receiveShadow = true;
    root.add(m);
  }
  const time = { value: 0 };
  const piers = [454.4, 485.6, 372, 428, 512, 566].flatMap((x) =>
    [-1, 1].map((s) => new T.Vector3(x, s * 4.6, 1)),
  );
  for (const x of pylons)
    for (const s of [-1, 1]) piers.push(new T.Vector3(x, s * 9.2, 1.5));
  const surface = new T.Mesh(
    new T.PlaneGeometry(shore - quay, 1120),
    water(piers, time, fine),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.x = (quay + shore) / 2;
  surface.receiveShadow = true;
  root.add(surface);

  const batches = new Map<number, ReturnType<typeof parts>>();
  const at = (x: number) => {
    const key = Math.floor(x / 70);
    if (!batches.has(key)) batches.set(key, parts(root));
    return batches.get(key)!.box;
  };
  // Tilted slabs for the ramps and what fell.
  const slope = (
    from: [number, number],
    to: [number, number],
    z: number,
    d: number,
    h: number,
    color: number,
  ) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]),
      angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    at((from[0] + to[0]) / 2)(
      (from[0] + to[0]) / 2 + (Math.sin(angle) * h) / 2,
      (from[1] + to[1]) / 2 - (Math.cos(angle) * h) / 2,
      z,
      long,
      h,
      d,
      color,
      0,
      angle,
    );
  };
  for (const [a, b] of [
    [290, 346],
    [650, 594],
  ]) {
    slope(
      [Math.min(a, b), a < b ? 0 : deck],
      [Math.max(a, b), a < b ? deck : 0],
      0,
      15,
      0.7,
      tar,
    );
    for (const s of [-1, 1]) {
      const y = (x: number) => (deck * Math.abs(x - a)) / 56;
      const lo = Math.min(a, b),
        hi = Math.max(a, b);
      slope(
        [lo, y(lo) + 1.15],
        [hi, y(hi) + 1.15],
        s * 7.35,
        0.3,
        1.9,
        0x77716a,
      );
      slope([lo, y(lo) + 0.02], [hi, y(hi) + 0.02], s * 6.7, 0.14, 0.02, paint);
    }
    for (let i = 1; i < 14; i++) {
      const x = a + (b - a) * (i / 14),
        dy = ((b > a ? 1 : -1) * 0.9 * deck) / 56,
        y = (deck * Math.abs(x - a)) / 56 + 0.02;
      slope([x - 0.9, y - dy], [x + 0.9, y + dy], 0, 0.16, 0.02, paint);
    }
    // Closed sides under the low end.
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = a + Math.sign(b - a) * (2 + i * 4),
          h = (deck * (2 + i * 4)) / 56;
        at(x)(x, h / 2, s * 7.3, 4, h, 0.3, 0x6e6a62);
      }
  }
  for (const z of slipways) slope([quay, 0], [376, -4], z, 8, 0.4, 0x767267);
  // Lane paint, joints and patches on the level part.
  const gone = (x: number, z: number) =>
    (x > span.from && x < span.to) || (x > 506 && x < 526 && z > -1.5);
  for (let x = 348; x < 594; x += 4) {
    const box = at(x);
    if (!gone(x, 0)) box(x, deck + 0.012, 0, 1.8, 0.02, 0.16, paint);
    for (const s of [-1, 1])
      if (!gone(x, s * 6.7))
        box(x, deck + 0.012, s * 6.7, 4, 0.02, 0.14, paint);
    // Girders under the edges.
    if (!gone(x, 0))
      for (const s of [-1, 1]) {
        if (gone(x, s * 7)) continue;
        box(x, deck - 1.9, s * 7, 4, 0.22, 0.4, steel);
        box(x, deck - 1.3, s * 7, 0.16, 1.4, 0.16, steel);
        box(
          x + 2,
          deck - 1.35,
          s * 7,
          0.13,
          4.2,
          0.13,
          steel,
          0,
          x % 8 ? 1.2 : -1.2,
        );
      }
    const u = Math.sin(x * 12.9) * 6;
    if (!gone(x, u))
      box(x + 1, deck + 0.008, u * 0.8, 2.6, 0.014, 1.7, 0x2c2b2a, 0, 0, u);
  }
  // Torn edges and bent reinforcement where the deck fell.
  for (let i = 0; i < 19; i++) {
    const z = -1.2 + i * 0.47;
    for (const [x, s] of [
      [506, 1],
      [526, -1],
    ]) {
      const out = 0.3 + ((i * 7) % 5) * 0.22;
      at(x)(
        x + (s * out) / 2,
        deck - 0.42,
        z,
        out,
        0.5,
        0.5,
        0x5a5650,
        0,
        0,
        i,
      );
      at(x)(
        x + s * (out + 0.4),
        deck - 0.5,
        z,
        1.3,
        0.035,
        0.035,
        0x6b3b24,
        0,
        -s * (0.25 + (i % 4) * 0.2),
        (i % 3) * 0.2,
      );
    }
  }
  for (let i = 0; i < 10; i++)
    at(516)(
      507 + i * 1.9,
      deck - 0.4,
      -1.4 + (i % 3) * 0.22,
      1.2,
      0.5,
      0.5 + (i % 3) * 0.3,
      0x5a5650,
      0,
      0,
      i,
    );
  slope([502, -4], [526, deck - 0.35], 3.1, 8.4, 0.8, tar);
  for (let i = 0; i < 6; i++) {
    const x = 506 + i * 3.4,
      y = -4 + ((x - 502) / 24) * (deck + 3.65) + 0.02;
    slope([x - 0.8, y - 0.33], [x + 0.8, y + 0.33], 0.4, 0.16, 0.02, paint);
  }
  // Pylons: cross bracing, bands and saddles.
  for (const x of pylons) {
    const box = at(x);
    for (const [lo, hi] of [
      [9, 22],
      [24, 38.6],
    ])
      for (const s of [-1, 1])
        for (const face of [-1.4, 1.4])
          box(
            x + face,
            (lo + hi) / 2,
            0,
            0.34,
            Math.hypot(hi - lo, 15.4),
            0.4,
            steel,
            s * Math.atan2(15.4, hi - lo),
          );
    for (const s of [-1, 1]) {
      for (let y = 4; y < 44; y += 5)
        box(x, y, s * 9.2, 4.6, 0.3, 3.2, 0x4a332d);
      box(x, 44.5, s * 8, 5, 1, 1.2, dark);
    }
    for (const s of [-1, 1]) {
      box(x, 42.2, s * 7.4, 5.2, 0.08, 0.08, dark);
      for (const k of [-2.5, 0, 2.5])
        box(x + k, 41.6, s * 7.4, 0.08, 1.2, 0.08, dark);
    }
  }
  // Cars that never made it across.
  const rust = [0x6b4433, 0x55616a, 0x7a6e58, 0x4a4f45, 0x6d3a32];
  [
    [366, 3.6],
    [381, -2.8],
    [413, 2.2],
    [421, -4.4],
    [441, 0.6],
    [496, -2],
    [538, 3],
    [552, -3.6],
    [571, 1.8],
    [585, -4.2],
  ].forEach(([x, z], i) => {
    const box = at(x),
      c = rust[i % 5],
      lean = Math.sin(i * 5) * 0.08,
      put = (
        u: number,
        y: number,
        v: number,
        w: number,
        h: number,
        d: number,
        k: number,
        roll = 0,
      ) => box(x + u, deck + y, z + v, w, h, d, k, 0, roll, lean);
    put(0, 0.56, 0, 4.7, 0.52, 1.84, c);
    put(-1.75, 0.84, 0, 1.2, 0.1, 1.7, c, 0.06);
    put(0.25, 1.06, 0, 2.3, 0.5, 1.6, 0x1c2123);
    put(0.3, 1.34, 0, 1.9, 0.08, 1.62, c, i % 3 ? 0 : 0.05);
    for (const u of [-1, 0.2, 1.4])
      for (const s of [-1, 1])
        put(
          u,
          1.07,
          s * 0.79,
          0.09,
          0.5,
          0.06,
          c,
          u < 0 ? -0.5 : u > 1 ? 0.45 : 0,
        );
    for (const u of [-1.45, 1.45])
      for (const s of [-1, 1])
        if ((i + u + s) % 3) put(u, 0.31, s * 0.84, 0.66, 0.62, 0.22, 0x171614);
    put(-2.36, 0.6, 0, 0.08, 0.2, 1.5, 0x26292a);
    if (i % 2) put(2.7, 0.03, -0.5, 1.4, 0.05, 0.9, 0x2d3130);
  });
  // Control posts for the lifting span, bollards and lamps on the quay.
  for (const { x } of panels) {
    const box = at(x);
    box(x, deck + 0.75, 6.62, 0.95, 1.5, 0.6, 0x8a6b2f);
    box(x, deck + 1.02, 6.29, 0.7, 0.5, 0.05, 0x23282a);
    box(x, deck + 1.56, 6.62, 1.05, 0.08, 0.7, 0x4c3e22);
    box(x + 0.62, deck + 0.4, 6.5, 0.4, 0.8, 0.5, 0x3d4347);
  }
  for (let z = -330; z <= 330; z += 15) {
    if (Math.abs(z) < 12 || slipways.some((s) => Math.abs(s - z) < 6)) continue;
    const box = at(quay);
    box(quay - 1.1, 0.3, z, 0.34, 0.6, 0.34, 0x24282a);
    box(quay - 1.1, 0.6, z, 0.5, 0.12, 0.5, 0x24282a);
    if (z % 45) continue;
    box(quay - 3, 2.6, z + 4, 0.14, 5.2, 0.14, 0x2a302e);
    box(quay - 2.3, 5.2, z + 4, 1.6, 0.1, 0.12, 0x2a302e);
  }
  for (const s of [-1, 1]) {
    at(296)(296, 3.4, s * 8.2, 0.3, 6.8, 0.3, 0x35393b);
    at(296)(296, 6.6, s * 4.2, 0.2, 0.2, 8.2, 0x35393b);
  }
  const board = sign(["HALDEN BRIDGE", "Lift span closed · No crossing"]);
  board.position.set(295.8, 7.6, 0);
  board.rotation.y = -Math.PI / 2;
  root.add(board);
  // Floating barriers mark the ends of the open water.
  for (const s of [-1, 1])
    for (let x = 354; x < 588; x += 6) {
      at(x)(x, -0.75, s * 336, 5.2, 0.8, 0.8, x % 12 ? 0xb5532a : 0xb9b3a2);
      at(x)(x + 3, -0.6, s * 336, 1, 0.1, 0.1, dark);
    }
  for (const b of batches.values()) {
    const mesh = b.finish();
    mesh.castShadow = mesh.receiveShadow = true;
  }
  // The two halves of the lifting span turn on their outer edges.
  const leaves = [-1, 1].map((s) => {
    const g = new T.Group(),
      { box, finish } = parts(g),
      long = (span.to - span.from) / 2,
      mid = -s * (long / 2);
    box(mid, -0.4, 0, long - 0.06, 0.8, half * 2, tar);
    for (const k of [-1, 1]) {
      box(mid, 0.55, k * 7.35, long - 0.06, 0.16, 0.24, steel);
      box(mid, 1.08, k * 7.35, long - 0.06, 0.14, 0.24, steel);
      for (let i = 0; i < 7; i++)
        box(-s * (1 + i * 2), 0.5, k * 7.35, 0.14, 1.2, 0.2, steel);
      box(mid, 0.012, k * 6.7, long, 0.02, 0.14, paint);
      box(mid, -1.1, k * 5.4, long - 0.4, 0.7, 0.4, steel);
    }
    for (let i = 0; i < 3; i++)
      box(-s * (2.5 + i * 4), 0.012, 0, 1.8, 0.02, 0.16, paint);
    // Hazard stripes at the free end.
    for (let i = 0; i < 15; i++)
      box(
        -s * (long - 0.4),
        0.014,
        i - 7,
        0.6,
        0.02,
        0.5,
        i % 2 ? 0xc99a2b : 0x1d1d1d,
      );
    const mesh = finish();
    mesh.castShadow = mesh.receiveShadow = true;
    g.position.set(s < 0 ? span.from : span.to, deck, 0);
    root.add(g);
    return { g, s };
  });
  // Main cables sag between the pylons. Hangers follow them.
  const swing = new T.Group();
  root.add(swing);
  const rope = new T.MeshStandardMaterial({ color: 0x2b2725, roughness: 0.7 });
  const sag = (x: number) => {
    if (x < pylons[0])
      return 1 + 43.5 * ((x - 302) / (pylons[0] - 302)) ** 1.25;
    if (x > pylons[1])
      return 1 + 43.5 * ((638 - x) / (638 - pylons[1])) ** 1.25;
    return 10.5 + 34 * ((x - 470) / 70) ** 2;
  };
  const hangers: [number, number][] = [];
  for (const s of [-1, 1]) {
    const line = Array.from({ length: 57 }, (_, i) => {
      const x = 302 + i * 6;
      return new T.Vector3(x, sag(x), s * 7.95);
    });
    swing.add(
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(line), 168, 0.17, 6),
        rope,
      ),
    );
    for (let x = 318; x <= 622; x += 6)
      if (
        sag(x) > deck + 2 &&
        !(x > span.from - 1 && x < span.to + 1) &&
        pylons.every((q) => Math.abs(q - x) > 3)
      )
        hangers.push([x, s]);
  }
  const hanger = new T.InstancedMesh(
      new T.CylinderGeometry(0.045, 0.045, 1, 5),
      rope,
      hangers.length,
    ),
    o = new T.Object3D();
  hangers.forEach(([x, s], i) => {
    const top = sag(x),
      road =
        x < 346
          ? (deck * (x - 290)) / 56
          : x > 594
            ? (deck * (650 - x)) / 56
            : deck,
      // Some have snapped and hang free.
      loose = s > 0 && x > 503 && x < 530,
      low = loose ? top - 4 - (x % 5) : road;
    o.position.set(x, (top + low) / 2, s * 7.95);
    o.scale.set(1, top - low, 1);
    o.updateMatrix();
    hanger.setMatrixAt(i, o.matrix);
  });
  swing.add(hanger);
  swing.traverse((m) => (m.castShadow = true));
  const lamp = new T.MeshBasicMaterial({ color: 0xff3a22 }),
    ball = new T.SphereGeometry(0.28, 8, 6);
  for (const x of pylons)
    for (const s of [-1, 1]) {
      const m = new T.Mesh(ball, lamp);
      m.position.set(x, 45.5, s * 9.2);
      root.add(m);
    }
  const pilots = panels.map(({ x }) => {
    const m = new T.Mesh(ball, new T.MeshBasicMaterial({ color: 0xffa322 }));
    m.position.set(x, deck + 1.72, 6.62);
    m.scale.setScalar(0.42);
    root.add(m);
    return m;
  });
  const fleet: T.Group[] = [];
  const rings = Array.from({ length: 14 }, () => {
    const m = new T.Mesh(
      new T.RingGeometry(0.78, 1, 28).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0xc3d0c9,
        transparent: true,
        depthWrite: false,
      }),
    );
    m.visible = false;
    root.add(m);
    return { m, age: 9, size: 1 };
  });
  let turn = 0;
  return {
    root,
    // A ring on the water, from a swimmer, a shot or something falling in.
    ripple(x: number, z: number, size = 1) {
      if (!river(x) || bed(x) > -0.6) return;
      const r = rings[turn++ % rings.length];
      Object.assign(r, { age: 0, size });
      r.m.position.set(x, surface.position.y + 0.03, z);
    },
    update(dt: number, px: number, s: State) {
      // Fog hides all of it from the middle of the district.
      root.visible = px > 120;
      if (!root.visible) return;
      time.value = s.clock * (1 + s.storm * 0.8);
      surface.position.y = s.level;
      lamp.color.setHex(Math.sin(s.clock * 3) > -0.2 ? 0xff3a22 : 0x3a0f0a);
      for (const { g, s: side } of leaves)
        g.rotation.z = -side * (1 - s.down) * 1.12;
      for (const m of pilots)
        m.material.color.setHex(
          s.down === 1
            ? 0x59e07a
            : s.down && Math.sin(s.clock * 9) > 0
              ? 0xffe27a
              : 0xff8a1e,
        );
      if (!s.still) {
        const wind = 0.05 + 0.16 * s.storm;
        swing.position.z = Math.sin(s.clock * 1.3) * wind;
        swing.position.y = Math.sin(s.clock * 1.9) * wind * 0.4;
      }
      s.boats.forEach((b, i) => {
        if (!fleet[i]) {
          fleet[i] = hull();
          root.add(fleet[i]);
        }
        const g = fleet[i],
          t = s.clock * 1.4 + i * 2,
          bob = s.still ? 0 : 0.03 + 0.05 * s.storm;
        g.position.set(b.x, s.level + 0.16 + Math.sin(t) * bob, b.z);
        g.rotation.set(
          Math.sin(t * 0.8) * bob + b.v * 0.012,
          b.yaw,
          Math.cos(t) * bob * 1.4,
          "YXZ",
        );
      });
      for (const r of rings) {
        r.age += dt;
        r.m.visible = r.age < 1.5;
        r.m.scale.setScalar(r.size * (0.35 + r.age * 1.3));
        r.m.material.opacity = 0.42 * (1 - r.age / 1.5);
      }
    },
  };
}
