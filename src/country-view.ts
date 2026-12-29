// The country drawn: hills with painted roads, a forest, the lake, the town
// with its lamps, the farm, and the freight train on its line.
import * as T from "three";
import { glow, mesher, satin } from "./bodywork";
import {
  atlas,
  crossings,
  crates as cargo,
  deckOf,
  fields,
  heights,
  hill,
  lake,
  lamps,
  land,
  mesh,
  peak,
  pieces,
  rail,
  reach,
  roads,
  roadside,
  rocks,
  town,
  trees,
  type Tree,
  type Wagon,
} from "./country";
import { picture, spray, water } from "./hood-view";
import { sea } from "./hoods";
import { grass } from "./isle-view";

const { PI, sin, cos, hypot, min, max, abs, floor } = Math;
const part = 20; // cells along one side of a piece of land
const noise = (x: number, z: number) => {
  const n = sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return n - floor(n);
};

// --- the ground ---
function skin(low: boolean) {
  const { data, w, h } = atlas(low ? 2 : 1),
    ways = new T.DataTexture(data, w, h, T.RGBAFormat);
  ways.minFilter = ways.magFilter = T.LinearFilter;
  ways.needsUpdate = true;
  const map = picture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#e2e2dd";
      g.fillRect(0, 0, w, h);
      spray(g, 11000, ["#ffffff66", "#7f86754a", "#c4cbaf66", "#5d634c33"], 3);
    },
    true,
  );
  const m = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 1,
  });
  const box = (f: (typeof fields)[number]) =>
    `vec4(${f.x0}.,${f.x1}.,${f.z0}.,${f.z1}.)`;
  m.onBeforeCompile = (s) => {
    s.uniforms.ways = { value: ways };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 at;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nat=position.xz;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 at;uniform sampler2D ways;float hard=0.;
float inside(vec4 b,vec2 p){vec2 d=min(p-b.xz,b.yw-p);return smoothstep(-.6,.6,min(d.x,d.y));}`,
      )
      .replace("#include <map_fragment>", "")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec3 fine=texture2D(map,at*.31).rgb,wide=texture2D(map,at*.043).rgb;
diffuseColor.rgb*=fine*(.45+.62*wide);
vec4 way=texture2D(ways,(at-vec2(${land.x0}.,${land.z0}.))/vec2(${land.x1 - land.x0}.,${land.z1 - land.z0}.));
float grit=fine.r*wide.g,blur=fwidth(at.x)+fwidth(at.y);
float crop=max(inside(${box(fields[0])},at),inside(${box(fields[1])},at));
vec3 rows=mix(vec3(.5,.38,.13),vec3(.27,.19,.08),smoothstep(.35,.75,abs(fract(at.x*.55)-.5)*2.));
diffuseColor.rgb=mix(diffuseColor.rgb,rows*(.5+.7*grit),crop);
float bed=smoothstep(3.4,2.5,abs(at.x-${rail.x}.)+grit*.7)*step(abs(at.y),${rail.z1 + 20}.);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.21,.19)*(.45+.8*grit),bed);
float mud=way.g*12.75-6.;
float worn=smoothstep(.7,-.5,mud+(grit-.6)*1.4);
float rut=smoothstep(.9,.2,abs(mud+1.7));
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.33,.235,.14),vec3(.23,.155,.09),rut)*(.45+.8*grit),worn);
float rim=way.r*12.75-6.,edge=max(.05,blur*.5);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.27,.21)*(.5+.7*grit),smoothstep(1.3,.2,rim+grit*.8)*.75);
hard=smoothstep(edge,-edge,rim);
vec3 tar=vec3(.062,.066,.072)*(.7+.55*grit);
float half_=(way.b*255.-127.5)/20.,line=smoothstep(.09+edge,.09,abs(rim+.45));
line=max(line,smoothstep(.08+edge,.08,abs(half_))*smoothstep(.55,.5,way.a));
tar=mix(tar,vec3(.62,.6,.5),line*.85*smoothstep(1.4,.25,blur));
diffuseColor.rgb=mix(diffuseColor.rgb,tar,hard);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.86,hard);",
      );
  };
  return { m, ways, map };
}
function ground(material: T.Material) {
  const { cell, nx, nz } = mesh,
    g = heights(),
    at = (u: number, v: number) =>
      g[max(0, min(nz, v)) * (nx + 1) + max(0, min(nx, u))],
    list: { mesh: T.Mesh; x: number; z: number }[] = [],
    c = new T.Color(),
    a = new T.Color(),
    blend = (from: number, to: number, v: number) =>
      T.MathUtils.smoothstep(v, from, to);
  for (let i = 0; i < nx; i += part)
    for (let j = 0; j < nz; j += part) {
      const w = min(part, nx - i),
        d = min(part, nz - j),
        place: number[] = [],
        up: number[] = [],
        paint: number[] = [],
        face: number[] = [];
      for (let v = 0; v <= d; v++)
        for (let u = 0; u <= w; u++) {
          const x = land.x0 + (i + u) * cell,
            z = land.z0 + (j + v) * cell,
            y = at(i + u, j + v),
            sx = (at(i + u + 1, j + v) - at(i + u - 1, j + v)) / (2 * cell),
            sz = (at(i + u, j + v + 1) - at(i + u, j + v - 1)) / (2 * cell),
            l = hypot(sx, 1, sz),
            steep = hypot(sx, sz),
            grain = noise(i + u, j + v),
            patch =
              0.5 + 0.5 * sin(x * 0.021 + sin(z * 0.017) * 2) * cos(z * 0.023);
          place.push(x, y, z);
          up.push(-sx / l, 1 / l, -sz / l);
          // Meadows, dry grass, the floor of the forest, rock and sand.
          c.setHex(0x71953f).lerp(a.setHex(0xa39a52), patch * 0.55);
          c.lerp(a.setHex(0x587f37), blend(0.5, 1, grain) * 0.5);
          const woods = blend(330, 170, hypot((x - 1190) * 0.8, z + 540));
          c.lerp(a.setHex(0x59603a), woods * 0.7);
          c.lerp(
            a.setHex(grain > 0.5 ? 0x8a8172 : 0x77705f),
            max(blend(0.42, 0.75, steep), blend(52, 72, y) * 0.75),
          );
          if (hypot((x - lake.x) / lake.a, (z - lake.z) / lake.b) < 1.6)
            c.lerp(
              a.setHex(y < sea ? 0x5d5a40 : 0xc2b083),
              blend(2.3, 0.8, y) * 0.92,
            );
          c.multiplyScalar(0.92 + 0.16 * grain);
          paint.push(c.r, c.g, c.b);
        }
      for (let v = 0; v < d; v++)
        for (let u = 0; u < w; u++) {
          const n = v * (w + 1) + u;
          // The same diagonal as in hill().
          face.push(n, n + w + 1, n + 1, n + 1, n + w + 1, n + w + 2);
        }
      const q = new T.BufferGeometry();
      q.setAttribute("position", new T.Float32BufferAttribute(place, 3));
      q.setAttribute("normal", new T.Float32BufferAttribute(up, 3));
      q.setAttribute("color", new T.Float32BufferAttribute(paint, 3));
      q.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          place.flatMap((_, k) =>
            k % 3 ? [] : [place[k] / 3, place[k + 2] / 3],
          ),
          2,
        ),
      );
      q.setIndex(face);
      const m = new T.Mesh(q, material);
      m.receiveShadow = true;
      list.push({
        mesh: m,
        x: land.x0 + (i + w / 2) * cell,
        z: land.z0 + (j + d / 2) * cell,
      });
    }
  return list;
}

// --- trees ---
// A fir of drooping, ragged layers, or a crown of a few rough clumps. All one
// metre tall.
function fir(fine: boolean) {
  const m = mesher(),
    layers = fine ? 6 : 3,
    sides = fine ? 11 : 6;
  m.add(
    new T.CylinderGeometry(0.012, 0.026, 0.4, fine ? 7 : 4),
    0x5b4532,
    [0, 0.2, 0],
  );
  for (let i = 0; i < layers; i++) {
    const k = i / layers,
      g = new T.ConeGeometry(
        0.215 * (1 - k * 0.8),
        0.25 + 0.1 * (1 - k),
        sides,
        1,
        true,
      ),
      p = g.attributes.position;
    for (let n = 0; n < p.count; n++)
      if (p.getY(n) < 0) {
        const s = (n % (sides + 1)) % sides,
          r = 0.8 + 0.32 * noise(s, i);
        p.setXYZ(
          n,
          p.getX(n) * r,
          p.getY(n) - 0.05 * noise(s + 5, i),
          p.getZ(n) * r,
        );
      }
    g.computeVertexNormals();
    m.add(
      g,
      [0x2f5230, 0x3a6236, 0x2a4a2d][i % 3],
      [0, 0.27 + k * 0.7, 0],
      [0, i * 0.7, 0],
    );
  }
  return m;
}
function crown(fine: boolean) {
  const m = mesher(),
    clump = (x: number, y: number, z: number, r: number, paint: number) => {
      const g = new T.IcosahedronGeometry(r, fine ? 2 : 0),
        p = g.attributes.position;
      for (let n = 0; n < p.count; n++) {
        const a = p.getX(n),
          b = p.getY(n),
          c = p.getZ(n),
          k =
            1 +
            0.14 * sin(a * 31 + y * 9) * cos(c * 29 + x * 7) +
            0.1 * sin(b * 47 + z * 5);
        p.setXYZ(n, a * k, b * k * 0.86, c * k);
      }
      g.computeVertexNormals();
      m.add(g, paint, [x, y, z]);
    };
  m.add(
    new T.CylinderGeometry(0.018, 0.034, 0.5, fine ? 8 : 4),
    0x6a5540,
    [0, 0.25, 0],
  );
  clump(0, 0.72, 0, 0.27, 0x6b8f3f);
  if (!fine) return m;
  clump(0.17, 0.58, 0.05, 0.19, 0x5d8238);
  clump(-0.15, 0.6, -0.09, 0.2, 0x648a3a);
  clump(0.01, 0.56, -0.17, 0.17, 0x587c35);
  clump(-0.05, 0.62, 0.17, 0.18, 0x739645);
  for (const a of [0.6, 2.7, 4.4])
    m.rod(
      [0, 0.36, 0],
      [cos(a) * 0.13, 0.54, sin(a) * 0.13],
      0.01,
      0x6a5540,
      5,
    );
  return m;
}
function forest(root: T.Object3D, low: boolean) {
  const bark = satin();
  bark.roughness = 0.95;
  bark.metalness = 0;
  const shapes = [fir, crown].map((f) => [f(!low), f(false)]),
    models = shapes.map((q) => q.map((m) => m.finish(bark).geometry)),
    size = 200,
    groups = new Map<string, Tree[]>();
  for (const t of trees) {
    const key = floor(t.x / size) + "," + floor(t.z / size) + "," + t.kind;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  const o = new T.Object3D(),
    tint = new T.Color();
  return [...groups].map(([key, list]) => {
    const [a, b, kind] = key.split(",").map(Number),
      both = models[min(1, kind)].map((g, far) => {
        const m = new T.InstancedMesh(g, bark, list.length);
        list.forEach((t, i) => {
          const wide = t.h * (0.85 + 0.35 * noise(t.x, t.z));
          o.position.set(t.x, t.y - 0.25, t.z);
          o.rotation.set(0, t.x * 3 + t.z, 0);
          o.scale.set(wide, t.h, wide);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
          m.setColorAt(
            i,
            tint.setHSL(
              0.2 + 0.09 * noise(t.z, t.x),
              0.16,
              0.78 + 0.2 * noise(t.x + 3, t.z),
            ),
          );
        });
        m.castShadow = !far && !low;
        m.receiveShadow = !far;
        m.computeBoundingSphere();
        root.add(m);
        return m;
      });
    return { both, x: (a + 0.5) * size, z: (b + 0.5) * size };
  });
}

// --- what people built ---
function sign(text: string, w: number, h: number, tone: string, back: string) {
  const map = picture(512, Math.round((512 * h) / w), (g, a, b) => {
    g.fillStyle = back;
    g.fillRect(0, 0, a, b);
    g.strokeStyle = tone;
    g.lineWidth = b * 0.05;
    g.strokeRect(b * 0.08, b * 0.08, a - b * 0.16, b * 0.84);
    g.fillStyle = tone;
    g.textAlign = "center";
    g.textBaseline = "middle";
    let size = b * 0.62;
    do g.font = `800 ${size}px Georgia, serif`;
    while (g.measureText(text).width > a * 0.86 && (size -= 4) > 8);
    g.fillText(text, a / 2, b * 0.54);
  });
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map, roughness: 0.8 }),
  );
}
const steel = 0x7d868a,
  dark = 0x2b2f31,
  wood = 0x7a5a3c,
  warm = 0xffdf9e;
function buildings(root: T.Object3D) {
  const m = mesher(),
    light = mesher(),
    turning: T.Object3D[] = [];
  const gable = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    paint: number,
    wall: number,
    steep = 0.55,
  ) => {
    // The ridge runs along x.
    const e = d / 2 + 0.5,
      rise = Math.tan(steep) * e;
    for (const s of [-1, 1])
      m.box(
        x,
        y + rise / 2,
        z + (s * e) / 2,
        w + 0.9,
        0.16,
        e / cos(steep) + 0.1,
        paint,
        s * steep,
      );
    for (const s of [-1, 1]) {
      const g = new T.BufferGeometry(),
        k = x + (s * w) / 2,
        a = [k, y, z - d / 2],
        b = [k, y, z + d / 2],
        c = [k, y + (rise * d) / 2 / e, z];
      g.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          s > 0 ? [...a, ...c, ...b] : [...a, ...b, ...c],
          3,
        ),
      );
      g.computeVertexNormals();
      m.add(g, wall);
    }
    m.box(x, y + rise + 0.05, z, w + 0.9, 0.12, 0.3, dark);
  };
  const pane = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    s: number,
  ) => {
    m.box(x, y, z + s * 0.03, w + 0.24, h + 0.24, 0.08, 0xf2ede0);
    light.box(x, y, z + s * 0.07, w, h, 0.05, warm);
    m.box(x, y, z + s * 0.1, 0.06, h, 0.04, 0xf2ede0);
  };
  for (const q of pieces) {
    const { x, z, w, d, look } = q,
      base = q.base ?? 0,
      h = base + q.h, // the top
      y = base + 0.6, // the ground
      paint = q.paint ?? 0xffffff,
      s = q.face === "n" ? -1 : 1,
      front = z + (s * d) / 2;
    if (look === "house") {
      m.box(x, (base + h) / 2, z, w, h - base, d, paint);
      gable(x, h, z, w, d, 0x5b4a42, paint);
      m.box(x, y + 1.05, front + s * 0.04, 1.05, 2.1, 0.1, 0x5a3b2a);
      m.box(x, y + 0.06, front + s * 1, 3.4, 0.3, 2, 0xa8a294);
      for (const k of [-1, 1]) {
        pane(x + k * w * 0.3, y + 1.6, front, 1.5, 1.2, s);
        pane(x + k * w * 0.3, y + 1.6, z - (s * d) / 2, 1.4, 1.2, -s);
        m.box(
          x + k * 1.5,
          y + 1.35,
          front + s * 1.8,
          0.12,
          2.5,
          0.12,
          0xf2ede0,
        );
      }
      m.box(x, y + 2.65, front + s * 1, 3.6, 0.12, 2.1, 0x5b4a42, s * 0.14);
      m.box(x + w * 0.3, h + 2.2, z - s, 0.8, 2.4, 0.8, 0x8c5a4a);
    } else if (look === "shop") {
      m.box(x, (base + h) / 2, z, w, h - base, d, paint);
      // A tall false front, a roofed walk and wide windows.
      m.box(x, h + 0.5, front, w + 0.4, 1.7, 0.35, paint);
      m.box(x, h + 1.4, front, w + 0.8, 0.22, 0.6, 0xf2ede0);
      m.box(x, y + 0.05, front + s * 1.4, w, 0.24, 2.8, 0xa8a294);
      m.box(
        x,
        y + 3.05,
        front + s * 1.45,
        w + 0.3,
        0.14,
        2.9,
        0x6b4d3a,
        s * 0.1,
      );
      const n = Math.round(w / 4);
      for (let i = 0; i <= n; i++)
        m.box(
          x - w / 2 + 0.2 + (i * (w - 0.4)) / n,
          y + 1.5,
          front + s * 2.7,
          0.14,
          2.9,
          0.14,
          0xf2ede0,
        );
      for (const k of [-1, 1])
        pane(x + k * w * 0.27, y + 1.65, front, w * 0.3, 1.8, s);
      m.box(x, y + 1.15, front + s * 0.05, 1.3, 2.3, 0.1, 0x39464d);
      light.box(x, y + 1.6, front + s * 0.11, 0.8, 1, 0.04, warm);
      if (q.text) {
        const b = sign(q.text, min(w - 1.5, 10), 1.25, "#f4e6c4", "#3a2a22");
        b.position.set(x, h + 0.45, front + s * 0.2);
        if (s < 0) b.rotation.y = PI;
        root.add(b);
      }
    } else if (look === "canopy") {
      m.box(x, h - 0.2, z, w, 0.7, d, 0xe9e4d6);
      m.box(x, h - 0.2, z, w + 0.1, 0.24, d + 0.1, 0xc8452f);
      for (const k of [-3.5, 3.5])
        light.box(x + k, h - 0.6, z, 2.4, 0.08, 1.2, 0xfff6e2);
      const b = sign(q.text!, 7, 0.9, "#fff3dc", "#b23a28");
      b.position.set(x, h + 0.72, z - d / 2 + 0.1);
      b.rotation.y = PI;
      root.add(b);
      m.box(x, h + 0.72, z - d / 2 + 0.2, 7.2, 1.1, 0.12, dark);
    } else if (look === "post")
      m.box(x, (base + h) / 2, z, w, h - base, d, 0xe9e4d6);
    else if (look === "pump") {
      m.box(x, y + 0.85, z, 0.9, 1.7, 0.6, 0xc8452f);
      light.box(x, y + 1.35, z - 0.32, 0.6, 0.35, 0.04, 0xdff5ff);
      m.box(x, y + 0.06, z, 2.6, 0.2, 1.6, 0xa8a294);
    } else if (look === "church") {
      m.box(x, (base + h) / 2, z, w, h - base, d, paint);
      // Its ridge runs away from the street.
      const e = w / 2 + 0.5;
      for (const k of [-1, 1])
        m.box(
          x + (k * e) / 2,
          h + 2.1,
          z,
          e * 1.32,
          0.18,
          d + 0.8,
          0x55616b,
          0,
          -k * 0.72,
        );
      for (const k of [-1, 1])
        for (const v of [-5, 0, 5]) {
          m.box(x + k * (w / 2 + 0.02), y + 3.1, z + v, 0.1, 3, 1.2, 0xf8f4ea);
          light.box(
            x + k * (w / 2 + 0.07),
            y + 3.1,
            z + v,
            0.05,
            2.7,
            0.9,
            0xffc98a,
          );
        }
    } else if (look === "steeple") {
      m.box(x, (base + h) / 2, z, w, h - base, d, paint);
      m.box(x, h - 3.4, z, w + 0.3, 0.25, d + 0.3, 0xffffff);
      for (const [a, b] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ])
        m.box(
          x + a * (w / 2 + 0.02),
          h - 1.8,
          z + b * (d / 2 + 0.02),
          a ? 0.1 : 1.6,
          2.2,
          a ? 1.6 : 0.1,
          dark,
        );
      m.add(
        new T.ConeGeometry(w * 0.76, 7, 4),
        0x55616b,
        [x, h + 3.5, z],
        [0, PI / 4, 0],
      );
      m.box(x, h + 7.6, z, 0.14, 1.6, 0.14, 0xd9b55a);
      m.box(x, h + 7.8, z, 0.8, 0.14, 0.14, 0xd9b55a);
      m.box(x, y + 1.3, z - d / 2 - 0.04, 1.8, 2.6, 0.12, 0x5a3b2a);
    } else if (look === "tank") {
      // The water tower of the town.
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          m.rod(
            [x + a * 3.1, base, z + b * 3.1],
            [x + a * 2, h - 4, z + b * 2],
            0.16,
            steel,
          );
      m.add(new T.CylinderGeometry(3.4, 3.4, 4.4, 20), 0xc9cdc6, [x, h - 2, z]);
      m.add(new T.ConeGeometry(3.7, 1.8, 20), 0xb23a28, [x, h + 1.1, z]);
      m.add(new T.CylinderGeometry(3.45, 3.45, 0.9, 20, 1, true), 0xb23a28, [
        x,
        h - 2,
        z,
      ]);
      m.rod([x, base, z], [x, h - 4, z], 0.3, steel);
    } else if (look === "barn") {
      m.box(x, (base + h) / 2, z, w, h - base, d, paint);
      const e = w / 2;
      for (const k of [-1, 1]) {
        // A roof that bends once on each side.
        m.box(
          x + k * (e - 1.4),
          h + 1.5,
          z,
          0.2,
          4.6,
          d + 1,
          0x4d4f50,
          0,
          k * 0.75,
        );
        m.box(
          x + k * e * 0.38,
          h + 4,
          z,
          e * 0.94,
          0.2,
          d + 1,
          0x565a5b,
          0,
          -k * 0.36,
        );
      }
      m.box(x, h + 1.4, z, w - 3.4, 3, d - 0.1, paint);
      const f = z + d / 2 + 0.06;
      m.box(x, y + 2.4, f, 5, 4.8, 0.12, 0x7d2d21);
      for (const [a, b, u, v, r] of [
        [0, 4.9, 5.4, 0.3, 0],
        [-2.6, 2.4, 0.3, 5, 0],
        [2.6, 2.4, 0.3, 5, 0],
        [0, 2.4, 0.25, 6.8, 0.8],
        [0, 2.4, 0.25, 6.8, -0.8],
      ])
        m.box(x + a, y + b, f + 0.08, u, v, 0.1, 0xf2ede0, 0, r);
      light.box(x, h + 1.4, f + 0.02, 1.6, 1.6, 0.08, warm);
    } else if (look === "silo") {
      m.add(new T.CylinderGeometry(w / 2, w / 2, h - base, 22), 0xb9bdb8, [
        x,
        (base + h) / 2,
        z,
      ]);
      m.add(new T.SphereGeometry(w / 2, 22, 8, 0, 7, 0, PI / 2), 0x8e9694, [
        x,
        h,
        z,
      ]);
      for (let i = 1; i < 6; i++)
        m.add(
          new T.CylinderGeometry(w / 2 + 0.05, w / 2 + 0.05, 0.12, 22, 1, true),
          steel,
          [x, y + i * 2, z],
        );
    } else if (look === "windmill") {
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          m.rod(
            [x + a, base, z + b],
            [x + a * 0.2, h, z + b * 0.2],
            0.07,
            steel,
          );
      for (let i = 1; i < 5; i++) {
        const r = 1 - (i / 5) * 0.8;
        for (const k of [-1, 1]) {
          m.rod(
            [x - r, y + i * 2.5, z + k * r],
            [x + r, y + i * 2.5, z + k * r],
            0.04,
            steel,
          );
          m.rod(
            [x + k * r, y + i * 2.5, z - r],
            [x + k * r, y + i * 2.5, z + r],
            0.04,
            steel,
          );
        }
      }
      const fan = mesher();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * PI * 2;
        fan.box(
          cos(a) * 1.25,
          sin(a) * 1.25,
          0,
          1.6,
          0.36,
          0.04,
          0xd5d9d4,
          0.4,
          a,
        );
      }
      const wheel = fan.finish(satin());
      wheel.position.set(x, h + 0.2, z + 0.7);
      wheel.castShadow = true;
      root.add(wheel);
      turning.push(wheel);
      m.box(x, h + 0.2, z - 1.4, 0.06, 1.1, 1.6, 0xb23a28);
      m.rod([x, h + 0.2, z - 1.2], [x, h + 0.2, z + 0.7], 0.06, steel);
    } else if (look === "bale")
      m.add(
        new T.CylinderGeometry(0.85, 0.85, w, 18),
        0xcaa953,
        [x, y + 0.8, z],
        [0, 0, PI / 2],
      );
    else if (look === "jetty") {
      for (let i = 0; i < d / 0.8; i++)
        m.box(
          x,
          h - 0.07,
          z - d / 2 + 0.4 + i * 0.8,
          w,
          0.14,
          0.72,
          i % 3 ? 0x8a6a48 : wood,
        );
      for (let i = 0; i <= 7; i++)
        for (const k of [-1, 1])
          m.rod(
            [x + k * (w / 2 - 0.15), -8, z - d / 2 + (i * d) / 7],
            [
              x + k * (w / 2 - 0.15),
              i % 2 ? h : h + 0.9,
              z - d / 2 + (i * d) / 7,
            ],
            0.14,
            0x5f4730,
          );
    } else if (look === "hut") {
      m.box(x, (base + h) / 2, z, w, h - base, d, paint);
      gable(x, h, z, w, d, 0x6b4d3a, paint, 0.45);
      m.box(x, y + 1.05, front + s * 0.05, 1.1, 2.1, 0.1, 0xf2ede0);
      pane(x + w * 0.3, y + 1.6, front, 1.1, 0.9, s);
    } else if (look === "platform") {
      m.box(x, (base + h) / 2, z, w, h - base, d, 0x9a958a);
      m.box(x - w / 2 + 0.2, h + 0.01, z, 0.3, 0.04, d, 0xe0b322);
      for (const k of [-24, -8, 8, 24]) {
        m.rod([x + 1.7, h, z + k], [x + 1.7, h + 3.4, z + k], 0.07, dark);
        light.add(new T.SphereGeometry(0.2, 10, 8), warm, [
          x + 1.7,
          h + 3.5,
          z + k,
        ]);
      }
      for (const r of [PI / 2, -PI / 2]) {
        const b = sign("EMBER HALT", 4.4, 0.8, "#f4f1e6", "#23424f");
        b.position.set(x + 1.7 + sin(r) * 0.05, h + 2.4, z);
        b.rotation.y = r;
        root.add(b);
      }
    } else if (look === "mast") {
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          m.rod(
            [x + a * 0.7, base, z + b * 0.7],
            [x + a * 0.2, h, z + b * 0.2],
            0.06,
            0xc8452f,
          );
      for (let i = 0; i < 14; i++) {
        const v = y + 1.5 + i * 2.2,
          r = 0.7 - (i / 14) * 0.5;
        m.rod(
          [x - r, v, z - r],
          [x + r, v + 1.4, z + r],
          0.04,
          i % 2 ? 0xf1efe7 : 0xc8452f,
        );
        m.rod(
          [x + r, v, z - r],
          [x - r, v + 1.4, z + r],
          0.04,
          i % 2 ? 0xf1efe7 : 0xc8452f,
        );
      }
      for (const k of [0.4, 0.75, 1])
        light.add(new T.SphereGeometry(0.22, 10, 8), 0xff4a3a, [
          x,
          base + q.h * k + 0.2,
          z,
        ]);
      m.add(
        new T.CylinderGeometry(0.9, 0.9, 0.3, 18),
        0xe5e7e3,
        [x + 0.8, h - 8, z],
        [0, 0, PI / 2],
      );
    } else if (look === "logs")
      for (const [a, b] of [
        [-0.9, 0.5],
        [0, 0.5],
        [0.9, 0.5],
        [-0.45, 1.25],
        [0.45, 1.25],
        [0, 1.95],
      ])
        m.rod(
          [x - w / 2, y + b, z + a],
          [x + w / 2, y + b, z + a],
          0.44,
          0x6b4d36,
          10,
        );
  }
  // Stones on the summit, and boulders on the slopes.
  for (let i = 0; i < 9; i++)
    m.add(
      new T.DodecahedronGeometry(0.75 - i * 0.07),
      0x8a8478,
      [
        peak.x + sin(i * 9) * 0.12,
        hill(peak.x, peak.z) + 0.3 + i * 0.42,
        peak.z,
      ],
      [i, i * 2, 0],
      [1.2, 0.55, 1],
    );
  for (const r of rocks) {
    const g = new T.IcosahedronGeometry(r.r, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k =
        0.78 + 0.36 * noise(floor(p.getX(i) * 9), floor(p.getZ(i) * 9) + r.x);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    m.add(
      g,
      noise(r.x, r.z) > 0.5 ? 0x8a8478 : 0x79746a,
      [r.x, r.y + r.r * 0.25, r.z],
      [0, r.x, 0],
    );
  }
  // Lamps along the main street.
  for (const l of lamps) {
    const s = l.z < 0 ? 1 : -1;
    m.rod([l.x, l.base - 0.3, l.z], [l.x, l.y + 0.1, l.z], 0.07, dark);
    m.rod([l.x, l.y + 0.1, l.z], [l.x, l.y + 0.25, l.z + s * 1.1], 0.05, dark);
    light.add(new T.SphereGeometry(0.19, 10, 8), warm, [
      l.x,
      l.y + 0.1,
      l.z + s * 1.1,
    ]);
  }
  // Signs at the roadside: which way, how far.
  for (const [x, z, turn, text] of [
    [1392, 9.5, -PI / 2, "EMBER · pop. 312"],
    [1712, -22, PI / 2, "EMBER · pop. 312"],
    [848, 108.5, -PI / 2, "EMBER 700 m"],
    [846, -211.5, -PI / 2, "LAKE ROAD"],
    [1489, -62, 0, "LAKE EMBER"],
    [1650, 57, 0.6, "SUMMIT TRACK"],
    [1557, 50, 0, "DUST LOOP"],
  ] as const) {
    const y = hill(x, z);
    for (const k of [-1.3, 1.3])
      m.rod(
        [x + cos(turn) * k, y - 0.4, z - sin(turn) * k],
        [x + cos(turn) * k, y + 2.6, z - sin(turn) * k],
        0.07,
        wood,
      );
    const b = sign(text, 3.4, 0.95, "#f4f1e6", "#2f5a40");
    b.position.set(x + sin(turn) * 0.1, y + 2.1, z + cos(turn) * 0.1);
    b.rotation.y = turn;
    root.add(b);
    m.box(x, y + 2.1, z, 3.5, 1.05, 0.08, wood, 0, 0, turn);
  }
  // Both mouths of the tunnel.
  for (const s of [-1, 1]) {
    const z = s * (rail.z1 + 17),
      y = rail.y;
    for (const k of [-1, 1])
      m.box(rail.x + k * 5, y + 3, z, 5, 10, 9, 0x8b857a);
    m.box(rail.x, y + 8.4, z, 16, 3.4, 9, 0x8b857a);
    m.box(rail.x, y + 10.2, z - s * 4.4, 17, 0.5, 0.6, 0x9d978b);
    m.box(rail.x, y + 3, z - s * 1.5, 6, 9, 1, 0x050606);
  }
  return { m, light, turning };
}

// --- the railway ---
function track(root: T.Object3D, material: T.Material) {
  const y = rail.y,
    long = rail.z1 * 2 + 36,
    m = mesher();
  for (const s of [-1, 1]) {
    m.box(rail.x + s * 0.76, y + 0.27, 0, 0.09, 0.16, long, 0x8d8f8f);
    m.box(rail.x + s * 0.76, y + 0.19, 0, 0.18, 0.05, long, 0x5e5750);
  }
  const rails = m.finish(material),
    n = Math.round(long / 1.1),
    ties = new T.InstancedMesh(
      new T.BoxGeometry(2.6, 0.18, 0.28),
      new T.MeshStandardMaterial({ color: 0x4e3f33, roughness: 1 }),
      n,
    ),
    o = new T.Object3D();
  for (let i = 0; i < n; i++) {
    o.position.set(rail.x, y + 0.09, -long / 2 + (i + 0.5) * 1.1);
    o.rotation.set(0, 0.03 * sin(i * 7), 0);
    o.updateMatrix();
    ties.setMatrixAt(i, o.matrix);
  }
  rails.receiveShadow = ties.receiveShadow = true;
  root.add(rails, ties);
}
function wagon(look: string, l: number, k: number) {
  const m = mesher(),
    light = mesher(),
    wheels = (at: number[]) => {
      for (const z of at)
        for (const s of [-1, 1])
          m.add(
            new T.CylinderGeometry(0.46, 0.46, 0.14, 18),
            0x3a3b3c,
            [s * 0.78, -0.02, z],
            [0, 0, PI / 2],
          );
      for (const z of [at[0] + 0.9, at[at.length - 1] - 0.9])
        m.box(0, 0.1, z, 1.9, 0.5, 2.7, dark);
    };
  const e = l / 2;
  if (look === "engine") {
    wheels([-e + 2, -e + 3.8, e - 3.8, e - 2]);
    m.box(0, 0.75, 0, 2.9, 0.5, l, 0x23424f);
    m.box(0, 2, 1.6, 1.9, 2.1, l - 6.2, 0xc8452f);
    m.box(0, 3.1, 1.6, 1.7, 0.2, l - 6.4, 0x8f2f20);
    m.box(0, 2.35, -e + 3.6, 2.8, 2.7, 3.2, 0xc8452f);
    m.box(0, 3.75, -e + 3.6, 2.9, 0.16, 3.5, 0x23424f);
    m.box(0, 1.75, -e + 1.2, 1.9, 1.5, 1.9, 0xc8452f);
    for (const s of [-1, 1]) {
      light.box(s * 0.75, 2.9, -e + 1.97, 0.95, 0.8, 0.06, 0xbfe3ea);
      light.box(s * 1.42, 2.8, -e + 3.6, 0.05, 0.8, 1.5, 0xbfe3ea);
      light.add(new T.SphereGeometry(0.17, 12, 8), 0xfff6e2, [
        s * 0.55,
        2.2,
        -e + 0.22,
      ]);
      m.box(s * 1.42, 1.12, 0, 0.08, 0.2, l - 1, 0xf2c14e);
      for (let i = 0; i < 7; i++)
        m.rod(
          [s * 1.4, 1, -e + 6 + i * 1.3],
          [s * 1.4, 1.95, -e + 6 + i * 1.3],
          0.03,
          0xf2c14e,
          5,
        );
      m.rod(
        [s * 1.4, 1.95, -e + 5.6],
        [s * 1.4, 1.95, e - 0.5],
        0.03,
        0xf2c14e,
        5,
      );
      for (let i = 0; i < 5; i++)
        m.box(s * 0.97, 2, -e + 7 + i * 1.5, 0.05, 1.3, 0.9, 0xa5382a);
    }
    for (const z of [0, 2.4, 4.8])
      m.add(new T.CylinderGeometry(0.5, 0.55, 0.3, 16), dark, [0, 3.3, z]);
    m.box(0, 0.35, -e - 0.05, 2.6, 0.7, 0.2, 0xf2c14e);
  } else {
    wheels([-e + 1.6, -e + 3.2, e - 3.2, e - 1.6]);
    m.box(0, 0.7, 0, look === "flat" ? 2.9 : 2.7, 0.4, l, dark);
    if (look === "box") {
      const paint = [0x7b3f2f, 0x4d6b57][k % 2];
      m.box(0, 1.9, 0, 2.8, 2, l - 0.3, paint);
      m.box(0, 2.95, 0, 2.7, 0.14, l - 0.2, 0x9aa09d);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 10; i++)
          m.box(
            s * 1.42,
            1.9,
            -e + 0.8 + (i * (l - 1.6)) / 9,
            0.05,
            1.95,
            0.1,
            paint,
          );
        m.box(s * 1.46, 1.9, 0, 0.06, 1.9, 2.6, 0x2f3a37);
      }
    } else if (look === "tank") {
      m.add(
        new T.CapsuleGeometry(1.15, l - 3, 6, 20),
        0xd2d6d2,
        [0, 1.85, 0],
        [PI / 2, 0, 0],
      );
      m.add(new T.CylinderGeometry(0.45, 0.45, 0.4, 14), steel, [0, 2.85, 0]);
      for (const z of [-3, 3])
        m.add(new T.TorusGeometry(1.17, 0.05, 6, 24), dark, [0, 1.85, z]);
      m.box(0, 1.85, 0, 2.34, 0.4, l - 3, 0xc8452f);
    } else m.box(0, 0.86, 0, 2.86, 0.08, l - 0.2, wood);
  }
  m.box(0, 0.45, e + 0.6, 0.24, 0.24, 1.2, dark);
  return { m, light };
}

export function countryView(scene: T.Scene, low: boolean) {
  const root = new T.Group();
  scene.add(root);
  const { m: soil, ways, map } = skin(low),
    pieces_ = ground(soil);
  root.add(...pieces_.map((q) => q.mesh));
  const woods = forest(root, low),
    body = satin(),
    shine = glow(),
    time = { value: 0 };
  body.side = T.DoubleSide;
  const near = new T.Group();
  root.add(near);
  const { m, light, turning } = buildings(near),
    solid = m.finish(body);
  solid.castShadow = solid.receiveShadow = true;
  near.add(solid, light.finish(shine));
  track(near, body);
  const pond = new T.Mesh(
    new T.PlaneGeometry(lake.a * 2.6, lake.b * 2.8).rotateX(-PI / 2),
    water(time, !low, true),
  );
  pond.position.set(lake.x, sea, lake.z);
  root.add(pond);

  // The train: every wagon follows its body in the game.
  const line = new T.Group();
  scene.add(line);
  let coaches: T.Group[] = [];
  const goods = mesher();
  goods.box(0, 0.75, 0, 2.1, 1.5, 2.5, 0xa8824f);
  for (const s of [-1, 1]) {
    goods.box(0, 0.75, s * 0.9, 2.16, 1.54, 0.16, 0x8a6638);
    goods.box(s * 0.75, 0.75, 0, 0.16, 1.54, 2.56, 0x8a6638);
  }
  const boxes = new T.InstancedMesh(
    goods.finish(body).geometry,
    body,
    cargo.length,
  );
  boxes.castShadow = true;
  boxes.frustumCulled = false;
  line.add(boxes);

  // Warning lights and barriers where roads cross the rails.
  const red = [0, 1].map(
      () => new T.MeshBasicMaterial({ color: 0x330806, toneMapped: false }),
    ),
    bulb = new T.SphereGeometry(0.17, 12, 8),
    arms: { arm: T.Mesh; z: number; up: number }[] = [];
  const posts = mesher();
  for (const q of crossings)
    for (const s of [-1, 1]) {
      const road = roads[q.road],
        fx = -sin(q.yaw) * s,
        fz = -cos(q.yaw) * s,
        // To the right of whoever comes.
        x = q.x - fx * 6 - fz * (road.w / 2 + 1),
        z = q.z - fz * 6 + fx * (road.w / 2 + 1),
        y = hill(x, z),
        turn = Math.atan2(-fx, -fz);
      posts.rod([x, y - 0.4, z], [x, y + 3.4, z], 0.07, 0xe5e7e3);
      for (const k of [-1, 1])
        posts.box(x, y + 3.1, z, 1.5, 0.2, 0.05, 0xf4f1e6, 0, k * 0.8, turn);
      posts.box(x, y + 2.35, z, 1.2, 0.16, 0.1, dark, 0, 0, turn);
      red.forEach((r, i) => {
        const l = new T.Mesh(bulb, r),
          k = i ? 0.42 : -0.42;
        l.position.set(
          x + cos(turn) * k - fx * 0.1,
          y + 2.35,
          z - sin(turn) * k - fz * 0.1,
        );
        near.add(l);
      });
      if (road.dirt) continue;
      const a = mesher();
      for (let i = 0; i < 7; i++)
        a.box(
          -0.4 - i * 0.8,
          0,
          0,
          0.8,
          0.13,
          0.09,
          i % 2 ? 0xf4f1e6 : 0xc8452f,
        );
      a.box(0.5, 0, 0, 0.7, 0.35, 0.3, dark);
      const arm = a.finish(body);
      arm.position.set(x, y + 1.1, z);
      arm.rotation.order = "YXZ";
      arm.rotation.y = turn;
      arm.castShadow = true;
      near.add(arm);
      arms.push({ arm, z: q.z, up: 1 });
    }
  const poles = posts.finish(body);
  poles.castShadow = true;
  near.add(poles);

  // The float of a line in the lake, and the line to it.
  const bob = mesher();
  bob.add(new T.SphereGeometry(0.1, 12, 8), 0xe8e6dc);
  bob.add(new T.SphereGeometry(0.105, 12, 5, 0, 7, 0, PI / 2), 0xd0321f);
  bob.box(0, 0.16, 0, 0.02, 0.16, 0.02, dark);
  const float = bob.finish(body),
    string = new T.Line(
      new T.BufferGeometry().setFromPoints([
        new T.Vector3(),
        new T.Vector3(0, 0, 1),
      ]),
      new T.LineBasicMaterial({
        color: 0xf4f4ee,
        transparent: true,
        opacity: 0.55,
      }),
    );
  float.scale.setScalar(1.5);
  string.frustumCulled = false;
  root.add(float, string);

  // Tall grass around the player, only where nobody drives or builds.
  const count = low ? 0 : 2400,
    blades = new T.InstancedMesh(
      grass(),
      new T.MeshStandardMaterial({ roughness: 1 }),
      max(1, count),
    ),
    o = new T.Object3D(),
    tint = new T.Color();
  blades.count = 0;
  blades.frustumCulled = false;
  blades.receiveShadow = true;
  root.add(blades);
  let sown = { x: 1e6, z: 1e6 };
  function sow(x: number, z: number) {
    if (!count || hypot(x - sown.x, z - sown.z) < 9) return;
    sown = { x, z };
    const step = 1.5,
      wide = 36;
    let n = 0;
    for (let i = floor((x - wide) / step); i * step < x + wide; i++)
      for (let j = floor((z - wide) / step); j * step < z + wide; j++) {
        if (n >= count) break;
        const u = (i + noise(i, j) * 0.95) * step,
          v = (j + noise(j, i + 9) * 0.95) * step;
        if (hypot(u - x, v - z) > wide || noise(i + 4, j + 2) > 0.72) continue;
        const y = hill(u, v);
        if (
          y < 0.9 ||
          y > 58 ||
          abs(u - rail.x) < 4 ||
          (abs(v) < 19 && abs(u - town.x) < 125) ||
          fields.some((f) => u > f.x0 && u < f.x1 && v > f.z0 && v < f.z1) ||
          roadside(u, v, 4) < 0.7 ||
          pieces.some(
            (q) => abs(q.x - u) < q.w / 2 + 0.5 && abs(q.z - v) < q.d / 2 + 0.5,
          )
        )
          continue;
        o.position.set(u, y - 0.03, v);
        o.rotation.set(0, i * 3 + j, 0);
        o.scale.setScalar(0.4 + noise(j, i) * 0.5);
        o.updateMatrix();
        blades.setMatrixAt(n, o.matrix);
        blades.setColorAt(
          n++,
          tint.setHex(
            [0x7f9c4a, 0x9a9b52, 0x688a3f][
              (i * 7 + j * 3) & 1 ? 0 : (i + j) % 3 ? 2 : 1
            ],
          ),
        );
      }
    blades.count = n;
    blades.instanceMatrix.needsUpdate = true;
    if (blades.instanceColor) blades.instanceColor.needsUpdate = true;
  }
  return {
    root,
    update(
      p: { x: number; y: number; z: number },
      t: number,
      dim: number,
      train: Wagon[],
      full: boolean[],
      closed: (z: number) => boolean,
      dt: number,
      // Somebody fishing: where they stand, and how hard it pulls.
      angler?: { x: number; y: number; z: number; pull: number },
    ) {
      const out = hypot(
          max(0, land.x0 - p.x, p.x - land.x1),
          max(0, abs(p.z) - land.z1),
        ),
        sight = (low ? 620 : 820) * (p.y > 60 ? 1.5 : 1);
      root.visible = line.visible = out < sight;
      if (!root.visible) return;
      time.value = t;
      for (const q of pieces_)
        q.mesh.visible = hypot(q.x - p.x, q.z - p.z) < sight + 140;
      for (const { both, x, z } of woods) {
        const d = hypot(x - p.x, z - p.z),
          close = d < (low ? 130 : 270);
        both[0].visible = close;
        both[1].visible = !close && d < sight + 60;
      }
      near.visible = p.x > 700 && p.x < reach.x1 + 200;
      shine.color.setScalar(0.72 + 0.28 * dim + (scene.userData.glow ?? 0));
      for (const w of turning) w.rotation.z = t * 0.9;
      if (p.x > land.x0 - 40) sow(p.x, p.z);
      blades.visible = p.x > land.x0 - 40;
      if (!coaches.length)
        coaches = train.map((w, i) => {
          const { m, light } = wagon(w.look, w.d, i),
            g = new T.Group(),
            b = m.finish(body);
          b.castShadow = b.receiveShadow = true;
          g.add(b);
          if (light.size) g.add(light.finish(shine));
          line.add(g);
          return g;
        });
      coaches.forEach((g, i) => {
        g.visible = train[i].z > -1e4;
        g.position.set(rail.x, train[i].base! + 0.3 - 0.35, train[i].z);
      });
      cargo.forEach(({ i, u }, k) => {
        const there = full[k] && train[i].z > -1e4;
        o.position.set(rail.x, deckOf - 0.05, train[i].z + u);
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(there ? 1 : 0);
        o.updateMatrix();
        boxes.setMatrixAt(k, o.matrix);
      });
      boxes.instanceMatrix.needsUpdate = true;
      float.visible = string.visible = !!angler;
      if (angler) {
        const k = angler.pull,
          x = angler.x + 0.8 + k * sin(t * 5.3) * 0.8,
          z = angler.z - 9 + k * cos(t * 3.7) * 1.2,
          y = sea + 0.05 * sin(t * 2) - k * (0.12 + 0.1 * sin(t * 13));
        float.position.set(x, y, z);
        float.rotation.set(0.2 * sin(t * 1.7), 0, 0.2 * cos(t * 1.3));
        const at = string.geometry.attributes.position;
        at.setXYZ(0, angler.x + 0.3, angler.y + 1.35, angler.z - 0.5);
        at.setXYZ(1, x, y + 0.2, z);
        at.needsUpdate = true;
      }
      const any = crossings.some((q) => closed(q.z));
      red.forEach((r, i) =>
        r.color.setHex(any && floor(t * 1.7) % 2 === i ? 0xff2a1a : 0x330806),
      );
      for (const a of arms) {
        const goal = closed(a.z) ? 0 : 1;
        a.up += max(-dt * 0.5, min(dt * 0.5, goal - a.up));
        a.arm.rotation.z = -a.up * 1.35;
      }
    },
    dispose() {
      ways.dispose();
      map.dispose();
      for (const r of [root, line])
        r.traverse((q) => {
          if (!(q instanceof T.Mesh || q instanceof T.Line)) return;
          q.geometry.dispose();
          for (const k of [q.material].flat()) {
            k.map?.dispose();
            k.dispose();
          }
        });
      scene.remove(root, line);
    },
  };
}
