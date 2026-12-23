// Draws the metro and the mine, and the openings that lead down to them.
import * as T from "three";
import type { Below } from "./below";
import {
  cart as rails,
  dig,
  flood,
  lift,
  pits,
  platform,
  pockets,
  rail,
  seam,
  slides,
  stops,
} from "./depths";
import { hash } from "./geo";
import { parts } from "./parts";
import { upstairs } from "./upstairs";

const count = 6;
const lights = {
  lamp: { value: Array.from({ length: count }, () => new T.Vector4()) },
  tone: { value: Array.from({ length: count }, () => new T.Color()) },
};
type Patch = (s: Parameters<T.Material["onBeforeCompile"]>[0]) => void;
// Several changes to one standard material, one after another.
function patch(m: T.Material, key: string, apply: Patch) {
  const before = m.onBeforeCompile,
    old = m.customProgramCacheKey?.() ?? "";
  m.onBeforeCompile = function (s, r) {
    before.call(m, s, r);
    apply(s);
  };
  m.customProgramCacheKey = () => old + key;
  return m;
}
const place = `
vec4 put = vec4(position, 1.);
vec3 out3 = normal;
#ifdef USE_INSTANCING
put = instanceMatrix * put;
mat3 puts = mat3(instanceMatrix);
out3 = puts * (out3 / vec3(dot(puts[0], puts[0]), dot(puts[1], puts[1]), dot(puts[2], puts[2])));
#endif
spotW = (modelMatrix * put).xyz;
faceW = normalize(mat3(modelMatrix) * out3);`;
// Leaves the ground open over stairs and shafts.
export function pierce(m: T.Material) {
  const rects = pits.map((p) => new T.Vector4(p.x0, p.x1, p.z0, p.z1));
  return patch(m, "pierced", (s) => {
    s.uniforms.pit = { value: rects };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 overW;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\noverW = (modelMatrix * vec4(position, 1.)).xz;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec2 overW; uniform vec4 pit[${rects.length}];`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
for (int i = 0; i < ${rects.length}; i++)
  if (overW.x > pit[i].x && overW.x < pit[i].y && overW.y > pit[i].z && overW.y < pit[i].w) discard;`,
      );
  });
}
// Lamps and flares, added up per pixel for underground surfaces only.
const shine = (m: T.Material) =>
  patch(m, "shine", (s) => {
    Object.assign(s.uniforms, lights);
    if (!s.vertexShader.includes("spotW"))
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 spotW; varying vec3 faceW;",
        )
        .replace("#include <begin_vertex>", "#include <begin_vertex>" + place);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
${s.fragmentShader.includes("spotW") ? "" : "varying vec3 spotW; varying vec3 faceW;"}
uniform vec4 lamp[${count}]; uniform vec3 tone[${count}];`,
      )
      .replace(
        "#include <opaque_fragment>",
        `vec3 lampSum = vec3(0.);
for (int i = 0; i < ${count}; i++) {
  vec3 to = lamp[i].xyz - spotW; float far = length(to);
  lampSum += tone[i] * lamp[i].w * (.22 + .78 * max(0., dot(to / far, faceW))) / (1. + far * far * .11) * smoothstep(21., 9., far);
}
outgoingLight += diffuseColor.rgb * lampSum;
#include <opaque_fragment>`,
      );
  });
const noise = `
float rnd(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float mist(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(rnd(i), rnd(i + vec3(1,0,0)), f.x), mix(rnd(i + vec3(0,1,0)), rnd(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(rnd(i + vec3(0,0,1)), rnd(i + vec3(1,0,1)), f.x), mix(rnd(i + vec3(0,1,1)), rnd(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;
// Three finishes: glazed tiles, stained concrete and broken rock.
const finish = {
  tile: `
float along = abs(faceW.x) > .5 ? spotW.z : spotW.x;
vec2 t = abs(faceW.y) > .5 ? spotW.xz * 2.5 : vec2(along * 3.4, spotW.y * 6.6);
t.x += abs(faceW.y) > .5 ? 0. : .5 * mod(floor(t.y), 2.);
vec2 g = abs(fract(t) - .5);
float seam = smoothstep(.45, .485, max(g.x, g.y)), worn = mist(spotW * .7), one = rnd(vec3(floor(t), 3.));
vec3 glaze = vec3(.56, .57, .5);
if (abs(faceW.y) < .5 && abs(spotW.y + 6.72) < .34) glaze = vec3(.05, .2, .17);
glaze *= .8 + .3 * one;
float gone = step(.955, one * .7 + worn * .45);
diffuseColor.rgb = mix(mix(glaze, vec3(.16, .15, .13), gone), vec3(.12, .115, .1), seam);
diffuseColor.rgb *= .35 + .75 * smoothstep(.15, .75, mist(vec3(spotW.x * .9, spotW.y * .25, spotW.z * .9)));
diffuseColor.rgb *= mix(vec3(.45, .5, .38), vec3(1.), smoothstep(-9.1, -7.6, spotW.y));`,
  slab: `
float broad = mist(spotW * .6), small = mist(spotW * 5.), grit = mist(spotW * 24.);
diffuseColor.rgb *= .45 + .5 * broad + .3 * small + .2 * grit;
if (faceW.y > .5 && spotW.y > -8.2) {
  vec2 q = abs(fract(spotW.xz / 1.2) - .5);
  diffuseColor.rgb *= 1. - .45 * smoothstep(.475, .492, max(q.x, q.y));
}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .055, .045), .7 * smoothstep(.62, .75, mist(spotW * vec3(.5, .2, .5) + 9.)));`,
  rock: `
float broad = mist(spotW * .45), small = mist(spotW * 2.4), grit = mist(spotW * 11.);
float layer = mist(vec3(spotW.x * .15, spotW.y * 2.2 + broad * 3., spotW.z * .15));
diffuseColor.rgb *= .55 + .7 * layer + .5 * small + .35 * grit;
float crack = 1. - smoothstep(.0, .022, abs(mist(spotW * vec3(.9, 1.6, .9) + small * .5) - .5));
diffuseColor.rgb *= 1. - .45 * crack * broad;
float ore = smoothstep(.74, .8, mist(spotW * vec3(5., 2.2, 5.) + 20.)) * smoothstep(.6, .72, broad) * step(faceW.y, .5);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .3, .1), ore * .7);`,
};
function surface(kind: keyof typeof finish, fine: boolean) {
  const m = new T.MeshStandardMaterial({
    roughness: kind === "tile" ? 0.42 : 0.93,
  });
  patch(m, kind + fine, (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 spotW; varying vec3 faceW;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>" + place);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 spotW; varying vec3 faceW;" + noise,
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>" + finish[kind],
      );
    // Rough rock leans the light by the slope of the same noise.
    if (fine && kind === "rock")
      s.fragmentShader = s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
vec3 q1 = spotW * 2.4; float n0 = mist(q1);
vec3 bend = vec3(mist(q1 + vec3(.14, 0, 0)), mist(q1 + vec3(0, .14, 0)), mist(q1 + vec3(0, 0, .14))) - n0;
normal = normalize(normal - 2.6 * (viewMatrix * vec4(bend, 0.)).xyz);`,
      );
  });
  return shine(m);
}
function board(text: string, w: number, h: number, back: string, lit = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round((512 * h) / w);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, 512, canvas.height);
  ctx.strokeStyle = "#e8e2cf";
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 496, canvas.height - 16);
  ctx.fillStyle = "#f3eedd";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = canvas.height * 0.62;
  do ctx.font = `bold ${(size -= 2)}px Arial`;
  while (ctx.measureText(text).width > 450);
  ctx.fillText(text, 256, canvas.height / 2 + 2);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const m = lit
    ? new T.MeshBasicMaterial({ map })
    : shine(new T.MeshStandardMaterial({ map, roughness: 0.5 }));
  return new T.Mesh(new T.PlaneGeometry(w, h), m);
}
function haze() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!,
    g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.5, "#fff6");
  g.addColorStop(1, "#fff0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}
export function depthsView(scene: T.Scene, deep: Below, fine: boolean) {
  const root = new T.Group(),
    mouths = new T.Group();
  scene.add(root, mouths);
  const skins = {
    [0x8d9086]: surface("tile", fine),
    [0x5b5249]: surface("rock", fine),
    [0x4d4f4c]: surface("slab", fine),
    [0x6f716b]: surface("slab", fine),
  } as Record<number, T.Material>;
  const part = new T.Object3D(),
    tint = new T.Color();
  const solid = deep.blocks.filter((b) => b.h <= dig || b.ramp);
  for (const [look, m] of Object.entries(skins)) {
    const list = solid.filter((b) => b.look === Number(look) && !b.ramp),
      mesh = new T.InstancedMesh(new T.BoxGeometry(), m, list.length);
    list.forEach((b, i) => {
      const lo = b.lo ?? 0;
      part.position.set(b.x, (lo + b.h) / 2, b.z);
      part.scale.set(b.w, b.h - lo, b.d);
      part.updateMatrix();
      mesh.setMatrixAt(i, part.matrix);
      mesh.setColorAt(i, tint.setHex(b.look!));
    });
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  // Stairs, train bodies and the ladder up the shaft.
  upstairs(
    root,
    solid.filter((b) => b.ramp || !skins[b.look!]),
    deep.ladders,
    [],
  );
  const { box, finish: done } = parts(root);
  // Track in both metro tubes and in the main gallery of the mine.
  const track = (x0: number, x1: number, z0: number, z1: number, y: number) => {
    const long = x1 - x0 > z1 - z0,
      from = long ? x0 : z0,
      to = long ? x1 : z1,
      mid = long ? (z0 + z1) / 2 : (x0 + x1) / 2,
      at = (a: number, c: number) => (long ? [a, mid + c] : [mid + c, a]);
    for (const s of [-1, 1]) {
      const [x, z] = at((from + to) / 2, s * 0.72);
      box(
        x,
        y + 0.12,
        z,
        long ? to - from : 0.07,
        0.12,
        long ? 0.07 : to - from,
        0x6d5a4a,
      );
    }
    for (let a = from + 0.6; a < to; a += y === rail ? 1.6 : 0.95) {
      const [x, z] = at(a, 0);
      box(x, y + 0.04, z, long ? 0.24 : 2.1, 0.08, long ? 2.1 : 0.24, 0x3d3227);
    }
  };
  for (const c of [0.4, -3.1]) {
    track(-256, 256, -112 + c, -112 + c, rail);
    track(112 + c, 112 + c, -110, 186, rail);
  }
  track(rails.x0 - 6, rails.x1 + 4, rails.z, rails.z, seam);
  // Windows, stripes and seats turn plain blocks into trains.
  for (const b of solid) {
    if (b.look !== 0x7d6a42 || b.h !== -5.45) continue;
    const turned = b.d > b.w,
      long = Math.max(b.w, b.d);
    if (long < 1) continue;
    const n = Math.max(1, Math.round(long / 2.3));
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * long;
      box(
        b.x + (turned ? 0 : u),
        -6.55,
        b.z + (turned ? u : 0),
        turned ? 0.17 : (long / n) * 0.72,
        0.95,
        turned ? (long / n) * 0.72 : 0.17,
        0x12191b,
      );
    }
    box(
      b.x,
      -7.45,
      b.z,
      turned ? 0.15 : long,
      0.22,
      turned ? long : 0.15,
      0x7c2a20,
    );
  }
  for (const [i, s] of stops.entries()) {
    const at = (a: number, c: number) =>
      s.turned ? ([s.x + c, s.z + a] as const) : ([s.x + a, s.z + c] as const);
    // The yellow line, benches and bins.
    for (const [a, w] of [[0, 52]]) {
      const [x, z] = at(a, 2.35);
      box(
        x,
        platform + 0.005,
        z,
        s.turned ? 0.22 : w,
        0.02,
        s.turned ? w : 0.22,
        0xb08a2c,
      );
    }
    for (const a of [-10, -4.5, 1.5]) {
      const [x, z] = at(a, 8.5);
      for (const [y, h, d, off] of [
        [platform + 0.42, 0.07, 0.5, 0],
        [platform + 0.8, 0.4, 0.06, 0.24],
      ]) {
        const [bx, bz] = at(a, 8.5 + off);
        box(bx, y, bz, s.turned ? d : 1.9, h, s.turned ? 1.9 : d, 0x5a3d25);
      }
      for (const k of [-0.7, 0.7])
        box(
          x + (s.turned ? 0 : k),
          platform + 0.2,
          z + (s.turned ? k : 0),
          0.07,
          0.4,
          0.07,
          0x23282a,
        );
    }
    for (const [a, c, facing] of [
      [-8, 8.96, 1],
      [4, 8.96, 1],
      [-15, -4.96, -1],
      [6, -4.96, -1],
      [20, -4.96, -1],
    ]) {
      const sign = board(s.name, 3.6, 0.72, "#12303c"),
        [x, z] = at(a, c);
      sign.position.set(x, -5.35, z);
      sign.rotation.y =
        (facing > 0 ? Math.PI : 0) + (s.turned ? Math.PI / 2 : 0);
      root.add(sign);
    }
    // A lit arch over the stairs on the street.
    const p = pits[i],
      cx = s.turned ? (p.x0 + p.x1) / 2 : p.x0 - 0.15,
      cz = s.turned ? p.z0 - 0.15 : (p.z0 + p.z1) / 2,
      sign = board("METRO · " + s.name, 3, 0.56, "#0d4450", true);
    sign.position.set(cx, 2.75, cz);
    sign.rotation.y = s.turned ? 0 : Math.PI / 2;
    (sign.material as T.MeshBasicMaterial).color.setScalar(0.75);
    // Readable from both sides.
    const back = sign.clone();
    back.rotation.y += Math.PI;
    mouths.add(sign, back);
  }
  const frame = parts(mouths);
  for (const [i, s] of stops.entries()) {
    const p = pits[i];
    for (const k of [-1, 1])
      frame.box(
        s.turned ? (p.x0 + p.x1) / 2 + k * 1.52 : p.x0 - 0.15,
        1.5,
        s.turned ? p.z0 - 0.15 : (p.z0 + p.z1) / 2 + k * 1.52,
        0.12,
        3.05,
        0.12,
        0x23363a,
      );
  }
  // The timber mouth of the mine and the winding tower over the shaft.
  const m = pits[4],
    wood = 0x4d3b26;
  for (const [z, h] of [
    [m.z0 - 0.3, 3],
    [m.z0 + 5, 1.6],
  ]) {
    for (const x of [m.x0 - 0.35, m.x1 + 0.35])
      frame.box(x, h / 2, z, 0.34, h, 0.34, wood);
    frame.box(
      (m.x0 + m.x1) / 2,
      h + 0.1,
      z,
      m.x1 - m.x0 + 1.5,
      0.32,
      0.4,
      wood,
    );
  }
  const plate = board("HALDEN MINE", 3.2, 0.5, "#3a2a18", true);
  plate.position.set((m.x0 + m.x1) / 2, 2.6, m.z0 - 0.52);
  plate.rotation.y = Math.PI;
  (plate.material as T.MeshBasicMaterial).color.setScalar(0.5);
  mouths.add(plate);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      frame.box(
        lift.x + a * 2.35,
        3.6,
        lift.z + b * 2.35,
        0.28,
        7.2,
        0.28,
        0x5c4a36,
        b * -0.06,
        a * 0.06,
      );
    }
  for (const y of [3.2, 6.9])
    for (const s of [-1, 1]) {
      frame.box(lift.x, y, lift.z + s * 2.25, 4.9, 0.2, 0.2, 0x5c4a36);
      frame.box(lift.x + s * 2.25, y, lift.z, 0.2, 0.2, 4.9, 0x5c4a36);
    }
  frame.box(lift.x, 7.1, lift.z, 0.3, 0.3, 4.9, 0x3b3f40);
  frame.finish().castShadow = true;
  const wheel = new T.Mesh(
    new T.TorusGeometry(0.95, 0.09, 6, 22),
    new T.MeshStandardMaterial({ color: 0x3b3f40, roughness: 0.6 }),
  );
  wheel.position.set(lift.x, 7.5, lift.z);
  mouths.add(wheel);
  // Props along the narrow galleries, clear of every junction.
  for (const r of deep.rooms) {
    if (!r.mine) continue;
    const w = r.x1 - r.x0,
      d = r.z1 - r.z0;
    if (Math.min(w, d) > 4.5) continue;
    const long = w > d,
      to = long ? r.x1 : r.z1;
    for (let a = (long ? r.x0 : r.z0) + 2; a < to - 0.5; a += 4.5) {
      const c0 = long ? r.z0 : r.x0,
        c1 = long ? r.z1 : r.x1,
        crossed = deep.rooms.some(
          (q) =>
            q !== r &&
            [c0 - 0.5, c1 + 0.5].some((c) => {
              const [x, z] = long ? [a, c] : [c, a];
              return (
                x > q.x0 - 0.8 &&
                x < q.x1 + 0.8 &&
                z > q.z0 - 0.8 &&
                z < q.z1 + 0.8
              );
            }),
        );
      if (
        crossed ||
        deep.pit(long ? a : (c0 + c1) / 2, long ? (c0 + c1) / 2 : a)
      )
        continue;
      const [cx, cz] = long ? [a, (c0 + c1) / 2] : [(c0 + c1) / 2, a],
        floor = deep.blocks.find(
          (b) =>
            b.ramp &&
            Math.abs(cx - b.x) < b.w / 2 &&
            Math.abs(cz - b.z) < b.d / 2,
        );
      if (floor) continue;
      const roof = r.hi - 0.16,
        lean = (hash(Math.round(cx), Math.round(cz)) - 0.5) * 0.09;
      for (const s of [-1, 1])
        box(
          long ? a : (s < 0 ? c0 : c1) - s * 0.14,
          (seam + roof) / 2,
          long ? (s < 0 ? c0 : c1) - s * 0.14 : a,
          0.26,
          roof - seam,
          0.26,
          wood,
          long ? lean : 0,
          long ? 0 : lean,
        );
      box(cx, roof, cz, long ? 0.3 : c1 - c0, 0.3, long ? c1 - c0 : 0.3, wood);
    }
  }
  // Generators, with a lamp that turns green.
  const lamps: T.Mesh[] = [];
  for (const g of deep.motors) {
    box(g.x, g.y + 0.5, g.z, 1.35, 0.75, 0.75, 0x8a5a1e);
    box(g.x, g.y + 0.12, g.z, 1.55, 0.14, 0.9, 0x22272a);
    box(g.x - 0.35, g.y + 0.98, g.z, 0.4, 0.24, 0.55, 0x2d3335);
    box(g.x + 0.45, g.y + 1.1, g.z + 0.1, 0.1, 0.5, 0.1, 0x3d4244);
    const eye = new T.Mesh(
      new T.SphereGeometry(0.07, 8, 6),
      new T.MeshBasicMaterial(),
    );
    eye.position.set(g.x + 0.2, g.y + 0.95, g.z);
    root.add(eye);
    lamps.push(eye);
  }
  const drawn = done();
  drawn.frustumCulled = false;
  // Lamp housings glow once their zone has power.
  const tubes = deep.motors.map((_, zone) => {
    const { box, finish } = parts(root, true);
    for (const l of deep.lamps)
      if (l.zone === zone) {
        if (zone === 4) box(l.x, l.y, l.z, 0.16, 0.22, 0.16, 0xffffff);
        else {
          const turned = stops[zone].turned;
          box(
            l.x,
            l.y,
            l.z,
            turned ? 0.13 : 1.7,
            0.07,
            turned ? 1.7 : 0.13,
            0xffffff,
          );
        }
      }
    return finish().material as T.MeshBasicMaterial;
  });
  // Black water over the track bed.
  const time = { value: 0 },
    wet = shine(
      patch(
        new T.MeshStandardMaterial({
          color: 0x0d1614,
          roughness: 0.14,
          metalness: 0.1,
          transparent: true,
          opacity: 0.86,
        }),
        "flood",
        (s) => {
          s.uniforms.time = time;
          s.vertexShader = s.vertexShader
            .replace(
              "#include <common>",
              "#include <common>\nvarying vec3 spotW; varying vec3 faceW;",
            )
            .replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>" + place,
            );
          s.fragmentShader = s.fragmentShader
            .replace(
              "#include <common>",
              "#include <common>\nvarying vec3 spotW; varying vec3 faceW; uniform float time;" +
                noise,
            )
            .replace(
              "#include <normal_fragment_maps>",
              `#include <normal_fragment_maps>
vec3 q1 = vec3(spotW.xz * 1.7, time * .5); float n0 = mist(q1);
vec3 tip = vec3(mist(q1 + vec3(.2, 0, 0)) - n0, 0., mist(q1 + vec3(0, .2, 0)) - n0);
normal = normalize(normal - .8 * (viewMatrix * vec4(tip, 0.)).xyz);`,
            );
        },
      ),
    );
  for (const r of deep.rooms) {
    if (r.mine || r.lo !== rail) continue;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0).rotateX(-Math.PI / 2),
      wet,
    );
    mesh.position.set((r.x0 + r.x1) / 2, flood, (r.z0 + r.z1) / 2);
    root.add(mesh);
  }
  // The lift cage.
  const cage = new T.Group(),
    c = parts(cage);
  c.box(0, -0.1, 0, lift.w - 0.2, 0.2, lift.d - 0.2, 0x4b4338);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      c.box(a * 1.8, 1.25, b * 1.8, 0.09, 2.5, 0.09, 0x7c6230);
  for (const s of [-1, 1]) {
    c.box(0, 2.5, s * 1.8, 3.7, 0.09, 0.09, 0x7c6230);
    c.box(s * 1.8, 2.5, 0, 0.09, 0.09, 3.7, 0x7c6230);
    c.box(0, 1, s * 1.8, 3.7, 0.06, 0.06, 0x7c6230);
  }
  c.finish();
  cage.position.set(lift.x, 0, lift.z);
  const rope = new T.Mesh(
    new T.CylinderGeometry(0.03, 0.03, 1, 5),
    new T.MeshStandardMaterial({ color: 0x1c1f20 }),
  );
  mouths.add(cage, rope);
  // The cart.
  const tub = new T.Group(),
    t = parts(tub);
  t.box(0, 0.42, 0, 1.7, 0.1, 1.05, 0x3a3d3c);
  for (const s of [-1, 1]) {
    t.box(0, 0.76, s * 0.52, 1.75, 0.66, 0.07, 0x59463a);
    t.box(s * 0.86, 0.76, 0, 0.07, 0.66, 1.05, 0x59463a);
    for (const b of [-1, 1])
      t.box(s * 0.5, 0.26, b * 0.7, 0.4, 0.34, 0.07, 0x232526);
  }
  t.finish();
  root.add(tub);
  // Rubble in the galleries, hidden until it falls.
  const rubble = slides.map((s, i) => {
    const mesh = new T.InstancedMesh(
      new T.DodecahedronGeometry(1),
      skins[0x5b5249],
      46,
    );
    for (let k = 0; k < 46; k++) {
      const u = hash(k, i * 7 + 1),
        v = hash(k, i * 7 + 2),
        w = hash(k, i * 7 + 3),
        r = 0.35 + 0.6 * hash(k, i * 7 + 4);
      part.position.set(
        s.x0 + 0.3 + u * (s.x1 - s.x0 - 0.6),
        seam + 0.2 + w * (3.2 - Math.abs(v - 0.5) * 4),
        (s.z0 + s.z1) / 2 + (v - 0.5) * 5,
      );
      part.rotation.set(u * 6, v * 6, w * 6);
      part.scale.set(r, r * 0.8, r);
      part.updateMatrix();
      mesh.setMatrixAt(k, part.matrix);
      mesh.setColorAt(k, tint.setHex(0x5b5249));
    }
    part.rotation.set(0, 0, 0);
    root.add(mesh);
    return mesh;
  });
  // Gas is a faint yellow-green haze.
  const puff = haze();
  const vapour = pockets.map((p, i) => {
    const n = 26,
      at = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      const a = hash(k, i + 40) * 6.283,
        r = Math.sqrt(hash(k, i + 50)) * p.r * 0.85;
      // Galleries are narrow, so keep the haze inside them.
      const room = deep.room(p.x, p.z, p.y + 1)!;
      at[k * 3] = T.MathUtils.clamp(
        p.x + Math.cos(a) * r,
        room.x0 + 0.7,
        room.x1 - 0.7,
      );
      at[k * 3 + 1] = p.y + 0.4 + hash(k, i + 60) * 1.9;
      at[k * 3 + 2] = T.MathUtils.clamp(
        p.z + Math.sin(a) * r,
        room.z0 + 0.7,
        room.z1 - 0.7,
      );
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(at, 3));
    const mesh = new T.Points(
      g,
      new T.PointsMaterial({
        map: puff,
        color: 0x8f9a35,
        size: 3.1,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
      }),
    );
    root.add(mesh);
    return mesh;
  });
  const torches = Array.from({ length: 4 }, () => {
    const g = new T.Group(),
      stick = new T.Mesh(
        new T.CylinderGeometry(0.025, 0.025, 0.24, 6).rotateZ(1.4),
        new T.MeshBasicMaterial({ color: 0xff5a3c }),
      ),
      glow = new T.Sprite(
        new T.SpriteMaterial({
          map: puff,
          color: 0xff4a26,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      );
    g.add(stick, glow);
    scene.add(g);
    return { g, glow };
  });
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material instanceof T.MeshBasicMaterial)
      return;
    if (!o.material.customProgramCacheKey().includes("shine"))
      shine(o.material);
  });
  const nearest: {
    x: number;
    y: number;
    z: number;
    d: number;
    hot: boolean;
  }[] = [];
  let seen = 0;
  return {
    // The strongest light near the player, for zombies and hands.
    glow: undefined as (typeof nearest)[number] | undefined,
    update(
      p: { x: number; y: number; z: number },
      clock: number,
      still: boolean,
      show: boolean,
    ) {
      root.visible = show;
      const near = (x: number, z: number) => Math.hypot(x - p.x, z - p.z);
      mouths.visible = p.y > -5 || pits.some((q) => near(q.x0, q.z0) < 40);
      const turn = clock - seen;
      seen = clock;
      cage.position.y = deep.stage.h;
      rope.scale.y = 7.2 - deep.stage.h - 2.5;
      rope.position.set(lift.x, (7.2 + deep.stage.h + 2.5) / 2, lift.z);
      if (deep.hoist.at !== deep.hoist.to) wheel.rotation.z += turn * 2.2;
      nearest.length = 0;
      torches.forEach(({ g, glow }, i) => {
        const f = deep.flares[i];
        g.visible = !!f;
        if (!f) return;
        g.position.set(f.x, f.y + 0.03, f.z);
        const beat = still
          ? 1
          : 0.85 + 0.15 * Math.sin(clock * 31 + i) * Math.sin(clock * 17);
        glow.scale.setScalar(1.3 * beat);
        nearest.push({
          x: f.x,
          y: f.y + 0.35,
          z: f.z,
          d: near(f.x, f.z) * 0.6,
          hot: true,
        });
      });
      if (!show) return (this.glow = nearest[0]);
      time.value = still ? 0 : clock;
      for (const l of deep.lamps) {
        const d = near(l.x, l.z);
        if (deep.power[l.zone] && d < 34)
          nearest.push({ x: l.x, y: l.y - 0.15, z: l.z, d, hot: false });
      }
      nearest.sort((a, b) => a.d - b.d);
      for (let i = 0; i < count; i++) {
        const l = nearest[i],
          v = lights.lamp.value[i];
        if (!l) {
          v.set(0, 90, 0, 0);
          continue;
        }
        v.set(l.x, l.y, l.z, l.hot ? 3.4 : 1.7);
        lights.tone.value[i].setHex(l.hot ? 0xff4422 : 0xffe2ad);
      }
      this.glow = nearest[0];
      tubes.forEach((m, i) =>
        m.color.setHex(deep.power[i] ? 0xfff0cc : 0x1b1d1c),
      );
      lamps.forEach((l, i) =>
        (l.material as T.MeshBasicMaterial).color.setHex(
          deep.power[i] ? 0x48ff6a : 0xff3a22,
        ),
      );
      tub.position.set(deep.cart.x, seam + 0.08, rails.z);
      rubble.forEach((r, i) => (r.visible = deep.fallen[i]));
      vapour.forEach((v, i) => {
        v.visible = !deep.gas[i];
        v.position.y = still ? 0 : 0.12 * Math.sin(clock * 0.6 + i);
      });
    },
  };
}
