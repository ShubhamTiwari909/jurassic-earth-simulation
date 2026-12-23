// Draws the far bank: trees, hills, grass, the waterfall and the camp.
import * as T from "three";
import { hash } from "./geo";
import { parts } from "./parts";
import { fern, greens, scatter, type Plant } from "./plants";
import {
  camp,
  cascade,
  edgeEast,
  grass,
  mesas,
  track,
  type wilds,
} from "./wilds";
import { sporeLife } from "./outbreak";
import { shore } from "./shore";

type State = {
  clock: number;
  dark: number;
  storm: number;
  still: boolean;
  // Metres the player can see.
  far: number;
  low: boolean;
};
// Rock with layers, moss on level parts and dark streaks.
function rock() {
  const m = new T.MeshStandardMaterial({ color: 0x8a8371, roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 spot; varying vec3 up;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vec4 placed = vec4(position, 1.);
vec3 turned = normal;
#ifdef USE_INSTANCING
placed = instanceMatrix * placed;
turned = mat3(instanceMatrix) * turned;
#endif
spot = (modelMatrix * placed).xyz;
up = normalize(mat3(modelMatrix) * turned);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 spot; varying vec3 up;
float rnd(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float mist(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(rnd(i), rnd(i + vec3(1,0,0)), f.x), mix(rnd(i + vec3(0,1,0)), rnd(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(rnd(i + vec3(0,0,1)), rnd(i + vec3(1,0,1)), f.x), mix(rnd(i + vec3(0,1,1)), rnd(i + vec3(1,1,1)), f.x), f.y), f.z);
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float broad = mist(spot * .35), fine = mist(spot * 2.3), grain = mist(spot * 9.);
float layer = mist(vec3(spot.x * .12, spot.y * 1.7 + broad * 2., spot.z * .12));
diffuseColor.rgb *= .5 + .45 * layer + .25 * fine + .2 * grain;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.42, .4, .38), smoothstep(.55, .8, mist(vec3(spot.x * 1.4, spot.y * .16, spot.z * 1.4))));
float moss = smoothstep(.25, .8, up.y + (broad - .5) * .9 + (fine - .5) * .5);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .135, .035) * (.6 + fine * .8 + grain * .4), moss);`,
      );
  };
  return m;
}
// Uneven sides for a hill, with a level top so feet match the surface.
function hill(w: number, d: number, h: number, seed: number) {
  const g = new T.BoxGeometry(
      w,
      h,
      d,
      Math.round(w / 2.4),
      5,
      Math.round(d / 2.4),
    ),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      u = y / h + 0.5;
    if (u > 0.99) continue;
    // Only the sides move, and only outwards near the foot.
    const side = Math.abs(Math.abs(x) - w / 2) < 0.01,
      face = Math.abs(Math.abs(z) - d / 2) < 0.01,
      n =
        hash(Math.round(x * 3) + seed, Math.round(z * 3) + Math.round(y * 7)) *
          (1 - u) *
          1.1 +
        Math.max(0, Math.sin((x + z) * 0.7 + seed)) * 0.5 * (1 - u);
    if (side) p.setX(i, x + Math.sign(x) * n);
    if (face) p.setZ(i, z + Math.sign(z) * n);
  }
  const flat = g.toNonIndexed();
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}
// A lumpy ball of leaves with ragged edges.
function crown(detail: number) {
  const g = new T.IcosahedronGeometry(1, detail),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k =
        0.86 +
        0.16 * Math.sin(x * 5.1 + y * 3) * Math.cos(z * 4.7 - y * 2) +
        0.28 * hash(Math.round(x * 50), Math.round(z * 50 + y * 90)) -
        0.1;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
export function wildsView(
  scene: T.Scene,
  wild: ReturnType<typeof wilds>,
  fine: boolean,
) {
  const root = new T.Group();
  scene.add(root);
  const stone = rock(),
    groves: T.InstancedMesh[] = [];
  const grow = (g: T.BufferGeometry, m: T.Material, list: Plant[]) => {
    const made = scatter(root, g, m, list, 56);
    groves.push(...made);
    return made;
  };
  for (const [i, m] of mesas.entries()) {
    const mesh = new T.Mesh(hill(m.w, m.d, m.h, i * 31), stone);
    mesh.position.set(m.x, m.h / 2, m.z);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  // Cliffs close the shore to the north, east and south.
  const wall = (x: number, z: number, w: number, d: number, i: number) => {
    const h = 16 + hash(i, 71) * 12,
      mesh = new T.Mesh(hill(w, d, h, i * 17), stone);
    mesh.position.set(x, h / 2, z);
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1])
      wall(
        shore + 24 + i * 40,
        s * (344 + hash(i, s + 5) * 3),
        43,
        16,
        i * 2 + s,
      );
  for (let i = 0; i < 17; i++)
    wall(906 + hash(i, 9) * 3, -320 + i * 40, 16, 43, i + 40);

  const bark = new T.MeshStandardMaterial({ roughness: 1 }),
    leaf = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.85 });
  const time = { value: 0 },
    wind = { value: 0 };
  // Leaves move with the wind, more towards their tips.
  leaf.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { time, wind });
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float time, wind;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
#ifdef USE_INSTANCING
float gust = sin(time * 1.7 + instanceMatrix[3].x * .3 + instanceMatrix[3].z * .23);
transformed.xz += vec2(gust, gust * .6) * wind * position.y * .09;
#endif`,
      );
  };
  const trunks: Plant[] = [],
    roots: Plant[] = [],
    crowns: Plant[] = [],
    ferns: Plant[] = [],
    rocks: Plant[] = [],
    logs: Plant[] = [],
    creepers: Plant[] = [],
    caps: Plant[] = [];
  for (const [i, t] of wild.trees.entries()) {
    const yaw = hash(i, 5) * 6.3,
      brown = [0x6b5138, 0x5d4a36, 0x75614a][i % 3];
    trunks.push({
      x: t.x,
      y: t.h / 2,
      z: t.z,
      s: [t.r, t.h, t.r],
      yaw,
      color: brown,
    });
    const legs = t.r > 1 ? 5 : 3;
    for (let k = 0; k < legs; k++) {
      const a = yaw + (k * 6.283) / legs;
      roots.push({
        x: t.x + Math.cos(a) * t.r * 0.9,
        y: 0,
        z: t.z + Math.sin(a) * t.r * 0.9,
        s: [t.r * 1.5, t.r * (1.8 + hash(i, k)), t.r * 0.32],
        yaw: -a,
        color: brown,
      });
    }
    const n = t.r > 1 ? 9 : 6;
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + yaw,
        out = k ? 2.5 + t.r * 3 * hash(k, i) : 0,
        r = 2.6 + t.r * 1.7 + hash(i, k + 9) * 2.4;
      crowns.push({
        x: t.x + Math.cos(a) * out,
        y: t.h + 1 - hash(k, i + 3) * 8,
        z: t.z + Math.sin(a) * out,
        s: [r, r * (0.42 + hash(k, i + 8) * 0.3), r],
        yaw: a,
        color: greens[(i + k) % 4],
      });
    }
    // Hanging creepers and a few glowing caps at the foot.
    for (let k = 0; k < 3; k++) {
      const a = hash(i, k + 60) * 6.3,
        out = 1.5 + hash(i, k + 70) * 4,
        long = 5 + hash(i, k + 80) * 9;
      creepers.push({
        x: t.x + Math.cos(a) * out,
        y: t.h - 4 - long / 2,
        z: t.z + Math.sin(a) * out,
        s: [1, long, 1],
        yaw: a,
        color: 0x41562a,
      });
    }
    if (i % 3 === 0)
      for (let k = 0; k < 5; k++) {
        const a = hash(i, k + 90) * 6.3,
          s = 0.09 + hash(i, k + 95) * 0.16;
        caps.push({
          x: t.x + Math.cos(a) * (t.r + 0.25 + hash(k, i) * 0.5),
          y: s * 1.1,
          z: t.z + Math.sin(a) * (t.r + 0.25 + hash(k, i) * 0.5),
          s: [s, s * 1.2, s],
          yaw: a,
          color: [0x6ff0c8, 0x8fe07a, 0x64c9ff][i % 3 ? 1 : (i / 3) % 3],
        });
      }
    for (let k = 0; k < 4; k++) {
      const a = hash(i, k + 20) * 6.3,
        r = t.r + 0.5 + hash(i, k + 30) * 3,
        s = 0.8 + hash(i, k + 40) * 1.2;
      ferns.push({
        x: t.x + Math.cos(a) * r,
        y: 0,
        z: t.z + Math.sin(a) * r,
        s: [s, s, s],
        yaw: a * 3,
        color: greens[k % 4],
      });
    }
  }
  const near = (x: number, z: number) => Math.hypot(x - camp.x, z - camp.z);
  for (let i = 0; i < 1500; i++) {
    const x = shore + 6 + hash(i, 503) * (edgeEast - shore - 8),
      z = (hash(i, 502) - 0.5) * 664,
      s = 0.5 + hash(i, 504) ** 3 * 2;
    if (near(x, z) < 22) continue;
    const m = mesas.find(
      (m) => Math.abs(x - m.x) < m.w / 2 && Math.abs(z - m.z) < m.d / 2,
    );
    ferns.push({
      x,
      y: m?.h ?? 0,
      z,
      s: [s, s, s],
      yaw: i,
      color: greens[i % 4],
    });
  }
  const { box, finish } = parts(root);
  for (const [i, b] of wild.blocks.entries()) {
    if (b.look === -2)
      rocks.push({
        x: b.x,
        y: b.h * 0.42,
        z: b.z,
        s: [1.62, b.h * 0.62, 1.5],
        yaw: hash(i, 3) * 6,
        color: 0xa39d8b,
      });
    else if (b.look === -3)
      logs.push({
        x: b.x,
        y: 0.4,
        z: b.z,
        s: [0.5, 8, 0.5],
        yaw: b.w > b.d ? Math.PI / 2 : 0,
        tilt: Math.PI / 2,
        color: 0x5b442d,
      });
    else if (b.look === -4) {
      // Ridge tents with torn doors.
      const c = [0x5d6a42, 0x7d7352, 0x4f5f5b][i % 3],
        lean = Math.atan2(b.w / 2, b.h),
        long = Math.hypot(b.w / 2, b.h);
      for (const s of [-1, 1])
        box(b.x + (s * b.w) / 4, b.h / 2, b.z, 0.06, long, b.d, c, 0, s * lean);
      box(b.x, b.h, b.z, 0.09, 0.09, b.d + 0.6, 0x3a3a34);
      box(b.x, b.h / 2, b.z - b.d / 2 + 0.05, 0.05, b.h, 0.05, 0x3a3a34);
      for (const [y, w] of [
        [0.35, 0.82],
        [1.05, 0.5],
        [1.6, 0.22],
      ])
        box(b.x, y, b.z + b.d / 2 - 0.12, b.w * w, 0.7, 0.05, c);
    } else if (b.look === -1 && b.w === 1.7) {
      // Planks of the rope bridge.
      const n = 4;
      for (let k = 0; k < n; k++)
        if ((i * 3 + k) % 11)
          box(
            b.x + (hash(i, k) - 0.5) * 0.12,
            b.h - 0.05,
            b.z + ((k + 0.5) / n - 0.5) * b.d,
            1.6,
            0.07,
            (b.d / n) * 0.78,
            k % 2 ? 0x6f5638 : 0x5e4930,
            0,
            0,
            (hash(k, i) - 0.5) * 0.1,
          );
      for (const s of [-1, 1]) {
        box(b.x + s * 0.86, b.h + 1.05, b.z, 0.05, 0.05, b.d + 0.05, 0x8a7a55);
        box(b.x + s * 0.8, b.h - 0.09, b.z, 0.07, 0.07, b.d + 0.05, 0x8a7a55);
        box(b.x + s * 0.84, b.h + 0.5, b.z, 0.03, 1.1, 0.03, 0x8a7a55);
      }
    }
  }
  for (const m of [mesas[0], mesas[1]])
    for (const s of [-1, 1])
      box(
        818 + s * 1,
        12.6,
        m === mesas[0] ? m.z + m.d / 2 - 0.3 : m.z - m.d / 2 + 0.3,
        0.2,
        1.4,
        0.2,
        0x5e4930,
      );
  // The dirt track, in short overlapping pieces.
  for (let i = 1; i < track.length; i++) {
    const [ax, az] = track[i - 1],
      [bx, bz] = track[i],
      long = Math.hypot(bx - ax, bz - az),
      yaw = Math.atan2(-(bz - az), bx - ax);
    for (let k = 0; k < long / 3; k++) {
      const u = (k + 0.5) / (long / 3),
        wide = 4.4 + hash(i, k) * 1.4;
      box(
        ax + (bx - ax) * u,
        0.012 + (k % 3) * 0.004,
        az + (bz - az) * u,
        4,
        0.02,
        wide,
        [0x6a573c, 0x725e41, 0x635138][k % 3],
        0,
        0,
        yaw + (hash(k, i) - 0.5) * 0.2,
      );
      for (const s of [-1, 1])
        box(
          ax + (bx - ax) * u + Math.sin(yaw) * s * 0.95,
          0.03,
          az + (bz - az) * u + Math.cos(yaw) * s * 0.95,
          3.4,
          0.02,
          0.4,
          0x4f412d,
          0,
          0,
          yaw,
        );
    }
  }
  // Camp yard, mast, dish, table, cables and a torn fence.
  box(camp.x, 0.02, camp.z, 38, 0.03, 38, 0x645640);
  box(camp.x - 3, 7, camp.z - 16.5, 0.16, 14, 0.16, 0x9b4a35);
  for (let y = 2; y < 14; y += 2.4)
    box(camp.x - 3, y, camp.z - 16.5, 0.9, 0.06, 0.06, 0xb9b3a2, 0, 0, y);
  for (const s of [-1, 1])
    box(
      camp.x - 3 + s * 2.4,
      5.5,
      camp.z - 16.5,
      0.03,
      12,
      0.03,
      0x2d2d2a,
      0,
      s * 0.41,
    );
  box(camp.x + 1, 0.8, camp.z + 9, 0.01, 0.01, 0.01, 0);
  for (const [x, z] of [
    [-2, 3],
    [1.4, 3.6],
  ]) {
    box(camp.x + x, 0.76, camp.z + z, 1.9, 0.05, 0.8, 0x8b7a56);
    for (const a of [-0.85, 0.85])
      box(camp.x + x + a, 0.38, camp.z + z, 0.05, 0.76, 0.7, 0x4d4c45);
    box(camp.x + x - 0.4, 0.92, camp.z + z, 0.4, 0.28, 0.3, 0x2f3a3c);
    box(camp.x + x + 0.4, 0.84, camp.z + z, 0.22, 0.12, 0.3, 0xd8d2be);
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283,
      x = camp.x + Math.cos(a) * 23.5,
      z = camp.z + Math.sin(a) * 23.5;
    if (i % 7 === 3 || Math.abs(Math.sin(a * 2)) > 0.96) continue;
    box(
      x,
      0.95,
      z,
      0.1,
      1.9,
      0.1,
      0x55524a,
      (hash(i, 1) - 0.5) * 0.3,
      (hash(i, 2) - 0.5) * 0.3,
    );
    // Wire between the posts, with gaps where it was torn down.
    for (const y of [0.5, 1, 1.5])
      if (hash(i, y * 10) > 0.25)
        box(
          x - Math.sin(a) * 2.8,
          y + (hash(y * 9, i) - 0.5) * 0.2,
          z + Math.cos(a) * 2.8,
          0.025,
          0.025,
          5.7,
          0x3f4039,
          (hash(i, y + 4) - 0.5) * 0.05,
          0,
          -a,
        );
  }
  const built = finish();
  built.castShadow = built.receiveShadow = true;

  const buttress = new T.BufferGeometry();
  buttress.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0.4],
        [1, 0, 0],
        [0, 0, -1],
        [0, 1, -0.4],
        [0, 1, 0.4],
        [1, 0, 0],
        [0, 1, -0.4],
      ].flat(),
      3,
    ),
  );
  buttress.computeVertexNormals();
  grow(new T.CylinderGeometry(0.62, 1.08, 1, 9), bark, trunks);
  grow(
    buttress,
    new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }),
    roots,
  );
  grow(crown(fine ? 2 : 1), leaf, crowns);
  grow(fern(), leaf, ferns);
  grow(new T.CylinderGeometry(1, 0.95, 1, 9), bark, logs);
  grow(new T.IcosahedronGeometry(1, 1), stone, rocks);
  for (const m of grow(
    new T.CylinderGeometry(0.035, 0.02, 1, 4),
    bark,
    creepers,
  ))
    m.castShadow = false;
  const glow = new T.MeshStandardMaterial({
    roughness: 0.6,
    emissive: 0xffffff,
    emissiveIntensity: 0,
  });
  // Glow in the colour of each cap.
  glow.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "totalEmissiveRadiance *= vColor;",
    );
  };
  for (const m of grow(
    new T.SphereGeometry(1, 8, 5, 0, 6.3, 0, 1.6),
    glow,
    caps,
  ))
    m.castShadow = false;
  // Climbable vines: three twisted stems with leaves.
  const stems: Plant[] = [],
    leaves: Plant[] = [];
  for (const [i, l] of wild.ladders.entries()) {
    if (l.hi === 7.2) continue;
    const tall = l.hi - l.lo + 0.7,
      sx = l.nx ? 0 : 1,
      sz = l.nx ? 1 : 0;
    for (let y = 0; y < tall; y += 0.5)
      for (let k = 0; k < 3; k++) {
        const a = y * 1.3 + k * 2.1,
          off = Math.sin(a) * 0.2 + (k - 1) * 0.12;
        stems.push({
          x: l.x + sx * off,
          y: l.lo + y + 0.25,
          z: l.z + sz * off,
          s: [1.5, 0.6, 1.5],
          yaw: l.nx ? Math.PI / 2 : 0,
          tilt: 0,
          color: 0x5a4c2c,
        });
        if ((k + Math.round(y * 2)) % 2)
          leaves.push({
            x: l.x + sx * off * 1.8 - l.nx * 0.08,
            y: l.lo + y,
            z: l.z + sz * off * 1.8 - l.nz * 0.08,
            s: [0.32, 0.3, 0.32],
            yaw: i + y * 5 + k,
            color: greens[(i + k) % 4],
          });
      }
  }
  grow(new T.CylinderGeometry(0.03, 0.035, 1, 5), bark, stems);
  grow(fern(), leaf, leaves);

  // Falling water and the pool below it.
  const flow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time, bright: { value: 1 } },
    vertexShader: `varying vec2 at;
void main() { at = uv; vec3 p = position; p.z += (1. - uv.y) * 1.1 * (1. - uv.y) ; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 at; uniform float time, bright;
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.2))) * 43758.5); }
float wave(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
 return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + 1.), f.x), f.y); }
void main() {
  float n = wave(vec2(at.x * 26., at.y * 3. + time * 2.6)) * .6 + wave(vec2(at.x * 60., at.y * 9. + time * 4.4)) * .4;
  float side = smoothstep(0., .14, at.x) * smoothstep(1., .86, at.x);
  gl_FragColor = vec4(mix(vec3(.45, .58, .58), vec3(.93, .97, .96), n) * bright, side * (.35 + n * .6));
}`,
  });
  const fall = new T.Mesh(new T.PlaneGeometry(9, cascade.h + 0.4, 1, 10), flow);
  fall.position.set(cascade.x, cascade.h / 2 + 0.2, cascade.z);
  fall.rotation.y = -Math.PI / 2;
  const { pool } = cascade;
  const basin = new T.Mesh(
    new T.CircleGeometry(pool.r, 40).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({
      color: 0x234640,
      roughness: 0.12,
      transparent: true,
      opacity: 0.88,
    }),
  );
  basin.position.set(pool.x, 0.06, pool.z);
  basin.receiveShadow = true;
  const mist = Array.from({ length: 5 }, (_, i) => {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: puff(),
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      }),
    );
    m.scale.setScalar(5 + i);
    root.add(m);
    return m;
  });
  root.add(fall, basin);

  // Up to twelve clouds of spores, three puffs each.
  const spores = Array.from({ length: 36 }, () => {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: puff(),
        color: 0xc9b04a,
        transparent: true,
        depthWrite: false,
      }),
    );
    m.visible = false;
    scene.add(m);
    return m;
  });
  // Tall grass follows the player and only grows where it hides someone.
  const field = fine ? 5200 : 1900,
    reach = fine ? 34 : 24;
  const blade = new T.BufferGeometry(),
    points: number[] = [];
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4,
      c = Math.cos(a),
      s = Math.sin(a),
      r = 0.05 + (k % 3) * 0.13,
      lean = 0.12 + (k % 4) * 0.06,
      x = Math.cos(k * 1.7) * r,
      z = Math.sin(k * 1.7) * r,
      top = 0.78 + (k % 3) * 0.11;
    points.push(
      x - c * 0.035,
      0,
      z - s * 0.035,
      x + c * 0.035,
      0,
      z + s * 0.035,
      x - s * lean,
      top,
      z + c * lean,
    );
  }
  blade.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  // Light from above reads better than the true normals of thin blades.
  blade.setAttribute(
    "normal",
    new T.Float32BufferAttribute(
      points.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  const reeds = new T.InstancedMesh(blade, leaf, field);
  reeds.frustumCulled = false;
  reeds.receiveShadow = true;
  reeds.count = 0;
  root.add(reeds);
  const o = new T.Object3D(),
    tint = new T.Color();
  let ox = Infinity,
    oz = Infinity;
  function sow(px: number, pz: number) {
    ox = px;
    oz = pz;
    let n = 0;
    const gap = (reach * 2) / Math.sqrt(field * 1.55);
    for (let i = Math.floor((px - reach) / gap); i * gap < px + reach; i++)
      for (let j = Math.floor((pz - reach) / gap); j * gap < pz + reach; j++) {
        const x = (i + hash(i, j)) * gap,
          z = (j + hash(j, i + 7)) * gap,
          h = grass(x, z);
        if (!h || n >= field) continue;
        o.position.set(x, 0, z);
        o.rotation.y = hash(i, j + 3) * 6.3;
        const wide = fine ? 1.5 : 2.1;
        o.scale.set(wide, h * (0.85 + 0.35 * hash(i + 5, j)), wide);
        o.updateMatrix();
        reeds.setMatrixAt(n, o.matrix);
        reeds.setColorAt(
          n++,
          tint.setHex(0x74803a).lerp(new T.Color(0x47602a), hash(i, j + 11)),
        );
      }
    reeds.count = n;
    reeds.instanceMatrix.needsUpdate = true;
    if (reeds.instanceColor) reeds.instanceColor.needsUpdate = true;
  }
  return {
    root,
    update(
      px: number,
      pz: number,
      s: State,
      clouds: { x: number; y: number; z: number; life: number }[],
    ) {
      spores.forEach((m, i) => {
        const c = clouds[Math.floor(i / 3)];
        m.visible = !!c;
        if (!c) return;
        const age = sporeLife - c.life,
          a = i * 2.1 + age * 0.4;
        m.position.set(
          c.x + Math.cos(a) * 0.7,
          c.y + 0.7 + (i % 3) * 0.45,
          c.z + Math.sin(a) * 0.7,
        );
        m.scale.setScalar(1.6 + Math.min(2.2, age * 2.4));
        m.material.opacity =
          0.5 * Math.min(1, c.life) * (0.35 + 0.65 * (1 - s.dark));
      });
      root.visible = px > shore - 190;
      if (!root.visible) return;
      // Haze hides anything further away than this.
      for (const m of groves) {
        const { center, radius } = m.boundingSphere!;
        m.visible = Math.hypot(center.x - px, center.z - pz) < s.far + radius;
      }
      time.value = s.clock;
      wind.value = s.still ? 0 : 0.5 + s.storm * 1.6;
      glow.emissiveIntensity = 0.25 + 1.5 * s.dark;
      flow.uniforms.bright.value = 0.18 + 0.82 * (1 - s.dark);
      fall.visible = basin.visible =
        Math.hypot(px - cascade.x, pz - cascade.z) < 170;
      mist.forEach((m, i) => {
        m.visible = fall.visible;
        const t = (s.clock * 0.12 + i / 5) % 1;
        m.position.set(
          cascade.x - 1.5 - t * 4,
          0.8 + t * 3,
          cascade.z + (i - 2) * 1.6,
        );
        m.material.opacity =
          0.22 * Math.sin(t * Math.PI) * (0.3 + 0.7 * (1 - s.dark));
      });
      reeds.visible = px > shore - 30;
      if (reeds.visible && Math.hypot(px - ox, pz - oz) > 5) sow(px, pz);
    },
  };
}
let soft: T.CanvasTexture | undefined;
function puff() {
  if (soft) return soft;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!,
    ring = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  ring.addColorStop(0, "#ffffffcc");
  ring.addColorStop(1, "#ffffff00");
  g.fillStyle = ring;
  g.fillRect(0, 0, 64, 64);
  soft = new T.CanvasTexture(c);
  return soft;
}
