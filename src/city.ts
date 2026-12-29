import { roadSurface } from "./surfaces";
import { frontage, downtown } from "./downtown";
import { places, store } from "./places";
import { cityBounds, isExpress } from "./metro";
import { spire, towerX, towerZ, roof } from "./lookout";
import { highrise } from "./highrise";
import { level } from "./storey";
import { venues } from "./venues";
import { publicTower, lobbyMaterial, panorama } from "./west";
import { readingRoomMaterial, library, towerLot } from "./architecture";
import { frond, palmStem } from "./botany";
import { ashlar, pier, valance } from "./masonry";
import { facade } from "./facade";
import * as T from "three";
import { wire } from "./mains";
import { mirrored, mirrorCode } from "./mirror";
import type { Block, Tile, World } from "./types";
import { ramps } from "./sports";
import { furniture } from "./sports-view";

const ceramic = 0xfff4da,
  trim = 0x536976,
  copper = 0xd49459,
  cyan = 0x80fff0;
const { sin, cos, PI, abs } = Math;
function layout(cx: number, cz: number) {
  let seed = (cx * 12149 + cz * 1181 + 6472) >>> 0;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Stable layout across LOD changes
  const lots = [];
  for (const dx of [-17, 17])
    for (const dz of [-17, 17]) {
      lots.push({
        x: cx + dx,
        z: cz + dz,
        w: 20 + rand() * 10,
        d: 19 + rand() * 10,
        h:
          23 +
          rand() ** 2 *
            (abs(cx + 600) === 50 && abs(cz + 600) === 50 ? 32 : 124),
        circular: rand() > 0.46,
        hue: abs(cx + 600) === 50 && abs(cz + 600) === 50 ? 0.8 : rand(),
      });
    }
  const outer = Math.max(abs(cx), abs(cz)) > 1000;
  const park = outer && rand() < 0.13;
  if (outer)
    for (const lot of lots) {
      if (cx < -1000) {
        lot.h = 19 + lot.h * 0.32;
        lot.circular = false;
        lot.hue = 0.84;
      } else if (cx > 1000) {
        lot.circular = true;
        lot.hue = 0.18;
        lot.h *= 1.18;
      } else if (cz < 0) {
        lot.h = 22 + lot.h * 0.48;
        lot.hue = 0.51;
      } else {
        lot.h *= 1.27;
        lot.circular = false;
      }
    }
  return { lots, rand, park };
}
export function bladeGeometry(compact = false) {
  const g = new T.PlaneGeometry(1, 1, compact ? 1 : 2, compact ? 3 : 8);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      t = p.getY(i) + 0.5;
    p.setXYZ(
      i,
      t,
      0.32 * sin(PI * t) - 0.14 * t - 0.14 * abs(a),
      a * Math.pow(sin(PI * t), 0.55),
    );
  }
  g.computeVertexNormals();
  return g;
}

function librarySign(title = "A R C   /   C I T Y   L I B R A R Y") {
  const sign = new T.MeshBasicMaterial({ color: 0x47372a });
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#283230";
    ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = "#ffedbe";
    ctx.font = "500 61px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 512, 84);
    sign.color.set(0xffffff);
    sign.map = new T.CanvasTexture(canvas);
    sign.map.colorSpace = T.SRGBColorSpace;
    sign.map.anisotropy = 4;
  }
  return sign;
}
// Cleared cells stay without roads and buildings, for a mode's own scenery.
export function create(
  scene: T.Scene,
  cleared: (x: number, z: number) => boolean = () => false,
  // Cells that keep their roads and nothing else.
  bare: (x: number, z: number) => boolean = () => false,
): World {
  const asphalt = roadSurface();
  const solid = new T.MeshStandardMaterial({
    roughness: 0.57,
    metalness: 0.07,
  });
  const pane = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.17,
  });
  const leaf = frond();
  const glow = wire(new T.MeshBasicMaterial(), "color");
  // Still pools in the conservatory. Ripples bend the mirrored planting.
  const pond = new T.MeshStandardMaterial({ roughness: 0.08, metalness: 0.1 }),
    ripple = { value: 0 };
  pond.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, mirrored, { ripple });
    s.vertexShader =
      "varying vec3 spot;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n spot=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;",
      );
    s.fragmentShader =
      mirrorCode +
      "uniform float ripple;varying vec3 spot;\n" +
      s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
 vec2 lap=vec2(sin(spot.x*5.+ripple*1.3)+sin(spot.z*3.1-ripple+spot.x*2.),cos(spot.z*4.3+ripple*1.1)+sin(spot.x*3.7+spot.z*2.+ripple*.8))*.035;
 normal=normalize(normal+mat3(viewMatrix)*vec3(lap.x,0.,lap.y));
 float skim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 totalEmissiveRadiance+=mirrorAt(spot,lap)*(.24+.7*skim)*mirrorPower;
 diffuseColor.rgb*=1.-.5*mirrorPower;
 roughnessFactor=mix(roughnessFactor,.95,mirrorPower);`,
      );
  };
  const tower = facade(),
    stonework = ashlar(),
    sign = librarySign();
  const box = new T.BoxGeometry();
  const round = new T.CylinderGeometry(0.5, 0.5, 1, 18);
  const shrub = new T.IcosahedronGeometry(0.5, 1);
  const blade = bladeGeometry(),
    simple = bladeGeometry(true);
  const prototypes: Record<string, [T.BufferGeometry, T.Material]> = {
    box: [box, solid],
    dressed: [box, stonework],
    pier: [pier(), stonework],
    valance: valance(),
    asphalt: [box, asphalt.material],
    interior: [box, readingRoomMaterial()],
    lobby: [box, lobbyMaterial()],
    contact: [
      new T.PlaneGeometry().rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 dist;
        void main(){
          dist=(uv-.5)*2.;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
        fragmentShader: `varying vec2 dist;
        void main(){
          float d=length(max(abs(dist)-.49,0.));
          gl_FragColor=vec4(.042,.024,.019,.42*(1.-smoothstep(.05,.51,d)));
        }`,
      }),
    ],
    knot: [
      new T.TorusKnotGeometry(0.56, 0.17, 128, 12),
      new T.MeshStandardMaterial({ roughness: 0.31, metalness: 0.32 }),
    ],
    grocer: [new T.PlaneGeometry(), librarySign("ORCHARD   /   GROCER")],
    residence: [new T.PlaneGeometry(), librarySign("HARBOR   /   RESIDENCES")],
    parking: [new T.PlaneGeometry(), librarySign("P   /   CANAL PARKING")],
    records: [new T.PlaneGeometry(), librarySign("COBALT   /   RECORDS")],
    freeway: [new T.PlaneGeometry(), librarySign("EXPRESS   /   E — W")],
    northway: [new T.PlaneGeometry(), librarySign("EXPRESS   /   N — S")],
    skylineSign: [new T.PlaneGeometry(), librarySign("SKYLINE   /   260 M")],
    sign: [new T.PlaneGeometry(), sign],
    round: [round, solid],
    globe: [new T.SphereGeometry(0.5, 24, 16), solid],
    bead: [new T.SphereGeometry(0.5, 12, 8), solid],
    decal: [new T.RingGeometry(0.44, 0.5, 28), solid],
    dome: [
      new T.SphereGeometry(0.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      solid,
    ],
    rim: [new T.TorusGeometry(0.47, 0.03, 6, 36), solid],
    gymPlate: [
      new T.CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2),
      solid,
    ],
    orbit: [new T.TorusGeometry(0.49, 0.01, 6, 48).rotateX(Math.PI / 2), glow],
    wall: [box, tower],
    spire: [round, tower],
    glass: [box, pane],
    light: [box, glow],
    pond: [box, pond],
    plant: [shrub, solid],
    leaf: [blade, leaf],
    stem: palmStem(),
  };
  const titles: [string, string][] = [
    ...places.map((p): [string, string] => [p.key, p.name]),
    ["threads", "Threads"],
    ["fade", "Fade barber"],
    ["kicks", "Kicks"],
    ["volt", "Volt audio"],
    ["petals", "Petals"],
    ["foodhall", "Food hall"],
  ];
  for (const [key, name] of titles)
    prototypes[key + "Sign"] = [
      new T.PlaneGeometry(),
      librarySign(name.toUpperCase().split("").join(" ")),
    ];
  for (let i = 1; i <= 4; i++)
    prototypes["lane" + i] = [new T.PlaneGeometry(), librarySign("LANE " + i)];
  for (const v of venues) {
    if (!("theme" in v))
      prototypes[v.key + "Mural"] = [new T.PlaneGeometry(), panorama(v)];
    prototypes[v.key] = [
      new T.PlaneGeometry(),
      librarySign(v.name.toUpperCase().split("").join(" ")),
    ];
    if ("floors" in v) {
      v.floors.forEach((name, i) => {
        prototypes[v.key + i] = [
          new T.PlaneGeometry(),
          librarySign("0" + (i + 1) + "   /   " + name.toUpperCase()),
        ];
      });
      continue;
    }
    prototypes[v.key + "Upper"] = [
      new T.PlaneGeometry(),
      librarySign("02   /   " + v.upper.toUpperCase()),
    ];
  }
  const dummy = new T.Object3D();
  const distant = new T.Group();
  scene.add(distant);
  const far = new T.InstancedMesh(box, tower, 400);
  far.frustumCulled = false;
  distant.add(far);
  // Keep the nine closest tiles in full detail. Rebuild the rest of the
  // 2 km skyline from the same seeds only when the lift clears the podium.
  const overview = new T.Group();
  scene.add(overview);
  // Instances of each lot, so detailed tiles can replace their silhouettes.
  const silhouettes = new Map<string, [T.InstancedMesh, number, T.Matrix4][]>();
  let replaced: string[] = [];
  const nothing = new T.Matrix4().makeScale(0, 0, 0);
  function reveal(x: number, z: number) {
    const cells: string[] = [];
    for (const i of [-100, 0, 100])
      for (const j of [-100, 0, 100]) cells.push([x + i, z + j].join());
    if (cells.join() === replaced.join()) return;
    const touched = new Set<T.InstancedMesh>();
    for (const [list, hide] of [
      [replaced, false],
      [cells, true],
    ] as const)
      for (const key of list)
        for (const [mesh, i, matrix] of silhouettes.get(key) ?? []) {
          mesh.setMatrixAt(i, hide ? nothing : matrix);
          touched.add(mesh);
        }
    for (const mesh of touched) mesh.instanceMatrix.needsUpdate = true;
    replaced = cells;
  }
  function skyline() {
    const batches = new Map<string, [T.Matrix4, T.Color, string][]>();
    let cell = "";
    function add(
      kind: string,
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w, h, d);
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      if (!batches.has(kind)) batches.set(kind, []);
      batches.get(kind)!.push([dummy.matrix.clone(), new T.Color(color), cell]);
    }
    // Distant silhouettes beyond downtown, limited by the sky dome.
    for (let cx = -1850; cx <= 2050; cx += 100)
      for (let cz = -1850; cz <= 2050; cz += 100) {
        if (
          (abs(cx) < 1000 && abs(cz) < 1000) ||
          Math.hypot(cx - towerX, cz - towerZ) > 1910
        )
          continue;
        if (cleared(cx, cz) || bare(cx, cz)) continue;
        cell = [cx, cz].join();
        const { lots, park } = layout(cx, cz);
        if (park) {
          add("box", 0x658450, cx, 0.1, cz, 70, 0.1, 70);
          continue;
        }
        for (const l of lots)
          add("wall", 0x547381, l.x, l.h / 2, l.z, l.w, l.h, l.d);
      }
    for (let cx = -950; cx < 1000; cx += 100)
      for (let cz = -950; cz < 1000; cz += 100) {
        if (cleared(cx, cz)) continue;
        cell = [cx, cz].join();
        add("box", 0x556574, cx - 50, 0.02, cz, 15, 0.06, 100);
        add("box", 0x556574, cx, 0.03, cz - 50, 100, 0.06, 15);
        if (bare(cx, cz)) continue;
        for (const { x, z, h, w, d, circular, hue } of layout(cx, cz).lots) {
          const venue = venues.find((v) => v.x === x && v.z === z);
          if (abs(x) < 100 && abs(z) < 40 && !venue && !(x === 33 && z === -33))
            continue;
          const waterfront = cz === 650 && abs(abs(x) - 700) < 38;
          const top = waterfront
            ? 6
            : venue
              ? "height" in venue
                ? venue.height
                : venue.floors.length * 5.1 + 2
              : 6 + Math.round((h - 6) / 3.8) * 3.8;
          const shape = circular ? "round" : "box";
          const paint =
            hue < 0.33 ? 0x43899b : hue < 0.66 ? 0x67899d : 0x607e77;
          const glass = circular ? "spire" : "wall";
          const size = top > 65 ? 0.72 : top > 36 ? 0.87 : 1;
          const lower = size === 1 ? top : top * 0.59;
          add("box", 0x7c9289, x, 0.04, z, w + 6, 0.09, d + 6);
          add(glass, paint, x, lower / 2, z, w, lower, d);
          if (size < 1) {
            add(
              shape,
              hue > 0.57 ? 0x789456 : 0xd3cbbb,
              x,
              lower,
              z,
              w + 0.6,
              0.52,
              d + 0.6,
            );
            add(
              glass,
              paint,
              x,
              (lower + top) / 2,
              z,
              w * size,
              top - lower,
              d * size,
            );
          }
          const roofColor = waterfront
            ? 0x43939a
            : hue < 0.24
              ? 0x79994d
              : hue < 0.65
                ? 0xcac5b1
                : 0xc7996c;
          add(
            shape,
            roofColor,
            x,
            top,
            z,
            w * size + 0.6,
            0.69,
            d * size + 0.6,
          );
          if (hue < 0.24) {
            add("plant", 0x46693d, x, top + 1.3, z, w * 0.45, 3.1, d * 0.46);
          } else if (hue < 0.65) {
            add(shape, 0x486377, x, top + 1.7, z, w * 0.34, 3, d * 0.35);
          } else {
            for (const side of [-1, 1])
              add(
                "box",
                0x305878,
                x,
                top + 0.62,
                z + side * d * 0.104,
                w * 0.43,
                0.46,
                d * 0.16,
              );
          }
          if (top > 108) add("box", 0xa7adb3, x, top + 5, z, 0.59, 10, 0.59);
        }
      }
    for (const [key, batch] of batches) {
      const [g, m] = prototypes[key];
      const mesh = new T.InstancedMesh(g, m, batch.length);
      batch.forEach(([matrix, color, key], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
        if (!silhouettes.has(key)) silhouettes.set(key, []);
        silhouettes.get(key)!.push([mesh, i, matrix]);
      });
      mesh.frustumCulled = false;
      overview.add(mesh);
    }
  }
  let lastX = Infinity,
    lastZ = Infinity;
  return {
    water: [pond],
    overview(enabled, x, z) {
      if (enabled) {
        if (!overview.children.length) skyline();
        reveal(x, z);
      }
      distant.visible = !enabled;
      overview.visible = enabled;
    },
    update(t, x, z) {
      asphalt.damp.value = scene.userData.wet ?? 0;
      tower.userData.clock.value = t;
      ripple.value = t;
      glow.color.setScalar(1 + (scene.userData.glow ?? 0));
      const a = Math.floor(x / 100),
        b = Math.floor(z / 100);
      if (lastX === a && lastZ === b) return;
      lastX = a;
      lastZ = b;
      let n = 0;
      for (
        let i = Math.max(-cityBounds.x / 100, a - 7);
        i <= Math.min(cityBounds.x / 100 - 1, a + 7);
        i++
      )
        for (
          let j = Math.max(-cityBounds.z / 100, b - 7);
          j <= Math.min(cityBounds.z / 100 - 1, b + 7);
          j++
        ) {
          if (
            Math.max(abs(i - a), abs(j - b)) <= 3 ||
            Math.hypot(i - a, j - b) > 7 ||
            cleared(i * 100 + 50, j * 100 + 50) ||
            bare(i * 100 + 50, j * 100 + 50)
          )
            continue;
          const lookout = i === 1 && j === 1;
          const h = lookout ? roof : 75 + 45 * sin(267 * i + 77 * j);
          dummy.position.set(i * 100 + 50, h / 2, j * 100 + 50);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(lookout ? 18 : 38, h, lookout ? 18 : 30);
          if (lookout) dummy.position.set(towerX, h / 2, towerZ);
          dummy.updateMatrix();
          far.setMatrixAt(n, dummy.matrix);
          far.setColorAt(n++, new T.Color(0x3f7283));
        }
      far.count = n;
      far.instanceMatrix.needsUpdate = true;
      if (far.instanceColor) far.instanceColor.needsUpdate = true;
    },
    dispose() {
      scene.remove(distant, overview);
      for (const child of overview.children)
        (child as T.InstancedMesh).dispose();
      far.dispose();
      for (const [, m] of Object.values(prototypes))
        if (m instanceof T.MeshBasicMaterial) m.map?.dispose();
      simple.dispose();
      for (const g of new Set(Object.values(prototypes).map(([g]) => g)))
        g.dispose();
      for (const m of new Set(Object.values(prototypes).map(([, m]) => m)))
        m.dispose();
    },
    tile(cx, cz, near) {
      const group = new T.Group(),
        blocks: Block[] = [],
        lamps: NonNullable<Tile["lamps"]> = [];
      if (cleared(cx, cz)) return { group, blocks, lamps, dispose() {} };
      const batches = new Map<string, [T.Matrix4, T.Color][]>();
      const { lots, rand, park } = layout(cx, cz);
      function put(
        kind: string,
        color: number,
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        yaw = 0,
        roll = 0,
      ) {
        if (!batches.has(kind)) batches.set(kind, []);
        dummy.position.set(x, y, z);
        dummy.scale.set(w, h, d);
        dummy.rotation.set(0, yaw, roll, "YXZ");
        dummy.updateMatrix();
        batches.get(kind)!.push([dummy.matrix.clone(), new T.Color(color)]);
      }
      function block(
        x: number,
        z: number,
        w: number,
        d: number,
        h = 5.1,
        base = 0,
      ) {
        blocks.push({ x, z, w, d, h, base });
      }
      function palm(x: number, y: number, z: number, h: number) {
        put("stem", 0x987352, x, y + h / 2, z, h * 0.052, h, h * 0.052);
        for (let i = 0; i < 21; i++) {
          const l = h * (0.4 + rand() * 0.38);
          put(
            "leaf",
            [0x5e993c, 0x276545, 0x90bc46, 0x3c8040][i % 4]!,
            x,
            y + h,
            z,
            l,
            l,
            0.18 * l,
            i * 2.4,
            rand() * 1.18 - 0.72,
          );
        }
      }
      // One owner per street segment. Leave the conservatory plaza unpaved.
      for (const vertical of [false, true]) {
        const axis = (vertical ? cx : cz) - 50,
          along = vertical ? cz : cx;
        if (!axis && abs(along) === 50) continue;
        function stripe(
          offset: number,
          at: number,
          width: number,
          length: number,
          color: number,
          y: number,
        ) {
          put(
            width >= 15 ? "asphalt" : "box",
            color,
            vertical ? axis + offset : along + at,
            y,
            vertical ? along + at : axis + offset,
            vertical ? width : length,
            0.012,
            vertical ? length : width,
          );
        }
        const express = isExpress(vertical, axis);
        if (near && !express && downtown(axis, along)) {
          for (const s of [-1, 1]) {
            stripe(s * 7.67, 0, 0.3, 73, 0xc8c2ab, 0.049);
            stripe(s * 6.96, 0, 0.06, 72, 0x272829, 0.03);
            stripe(s * 3.55, s * 37, 6, 0.34, 0xeee7c9, 0.035);
            for (let i = -3; i <= 3; i++) {
              stripe(s * 7.68, i * 10, 0.33, 0.06, 0x535555, 0.059);
              stripe(s * 8.65, i * 10, 1.55, 0.7, 0xb7a488, 0.02);
              if (i % 2 === 0) {
                stripe(s * 6.6, i * 10, 0.48, 1.21, 0x273036, 0.04);
                for (let k = -3; k <= 3; k++)
                  stripe(
                    s * 6.6,
                    i * 10 + k * 0.14,
                    0.45,
                    0.049,
                    0x727875,
                    0.05,
                  );
              }
            }
          }
        }
        if (express) {
          for (const side of [-1, 1]) {
            stripe(side * 9.58, 0, 0.18, 98, 0xffc16e, 0.028);
            for (let k = -4; k <= 4; k++)
              stripe(side * 4.7, k * 10, 0.13, 5, 0xebede7, 0.029);
          }
          if ((along - 50) % 500 === 0) {
            const x = vertical ? axis : along,
              z = vertical ? along : axis;
            for (const side of [-1, 1]) {
              const px = x + (vertical ? side * 10.7 : 0),
                pz = z + (vertical ? 0 : side * 10.7);
              put("box", trim, px, 3.8, pz, 0.32, 7.6, 0.32);
              block(px, pz, 0.32, 0.32, 7.6);
              put(
                vertical ? "northway" : "freeway",
                0xffffff,
                x + (vertical ? 0 : 0.25 * side),
                6.6,
                z + (vertical ? 0.25 * side : 0),
                12,
                1.65,
                1,
                vertical ? (side === 1 ? 0 : PI) : (side * PI) / 2,
              );
            }
            put(
              "box",
              trim,
              x,
              7.5,
              z,
              vertical ? 22 : 0.4,
              0.34,
              vertical ? 0.4 : 22,
            );
          }
        }
        stripe(
          0,
          0,
          express ? 20 : 15,
          100,
          0x505b62,
          vertical ? 0.013 : 0.015,
        );
        for (const side of [-1, 1]) {
          if (!express) stripe(side * 7.12, 0, 0.12, 84, 0xd3e0d9, 0.027);
          if (near && !express)
            for (let j = -3; j <= 3; j++)
              stripe(j * 1.81, side * 40, 1.05, 3.7, 0xb1b9b8, 0.029);
        }
        for (let j = -4; j <= 4; j++)
          stripe(0, j * 8, 0.14, 3.5, 0xf5c86f, 0.027);
      }
      const conservatory = abs(cx) === 50 && abs(cz) === 50,
        empty = bare(cx, cz);
      if (park && !empty) {
        for (const { x, z } of lots) {
          put("box", 0x739756, x, 0.014, z, 29, 0.028, 29);
          for (let k = 0; k < 5; k++) {
            const px = x + rand() * 22 - 11,
              pz = z + rand() * 22 - 11,
              h = 4 + rand() * 5;
            block(px, pz, 0.61, 0.61, h);
            put("round", 0x665036, px, h / 2, pz, 0.61, h, 0.61);
            put("plant", k % 2 ? 0x53804a : 0x859e41, px, h, pz, 6, 5, 6);
          }
        }
      } else if (!empty)
        for (const lot of lots) {
          const { x, z } = lot;
          if (x === towerX && z === towerZ) {
            spire(put, block);
            continue;
          }
          if (x === 33 && z === -33) {
            library(put, block);
            continue;
          }
          const venue = venues.find((v) => v.x === x && v.z === z);
          if (venue) {
            if ("floors" in venue) {
              if (near) block(x, z, 22, 20, 0.6, venue.floors.length * level);
              highrise(venue, near, put, (x, y, z, w, h, d) => {
                if (y - h / 2 < 2.8 && y + h / 2 > 0.1)
                  block(venue.x + x, venue.z + z, w, d, h, y - h / 2);
              });
            } else publicTower(venue, near, put, block);
            continue;
          }
          if (conservatory && abs(z) < 40) continue;
          if (cz === 650 && abs(abs(x) - 700) < 38) {
            if (x > 0) {
              // Linked tidal basins and radial photovoltaic shades.
              put("box", ceramic, x, 0.19, z, 32, 0.38, 34);
              put("box", 0x2195a3, x, 0.4, z, 31, 0.065, 33);
              block(x, z, 32, 34, 0.44);
              block(x, z, 1.2, 1.2, 12);
              const height = 12 + rand() * 5;
              put("round", trim, x, height / 2, z, 1.2, height, 1.2);
              for (let j = 0; j < 18; j++) {
                const r = (PI * j) / 9,
                  roll = 0.16 + 0.19 * cos(3 * r);
                const px = x + 7 * cos(r),
                  pz = z - 7 * sin(r);
                put("box", ceramic, px, height, pz, 13.5, 0.42, 2.45, r, roll);
                put(
                  "box",
                  0x256e92,
                  px,
                  height + 0.25,
                  pz,
                  13.2,
                  0.15,
                  2.35,
                  r,
                  roll,
                );
                put(
                  "light",
                  cyan,
                  px,
                  height - 0.23,
                  pz,
                  13.2,
                  0.06,
                  0.09,
                  r,
                  roll,
                );
              }
            } else {
              // Open garden pavilions with circular roof lanterns.
              put("round", ceramic, x, 9, z, 29, 0.7, 29);
              put("round", trim, x, 8.55, z, 27, 0.3, 27);
              put("round", copper, x, 8.3, z, 22, 0.2, 22);
              put("round", ceramic, x, 8.16, z, 21, 0.17, 21);
              for (let j = 0; j < 8; j++) {
                const r = (PI * (j + 0.5)) / 4,
                  px = x + 10 * cos(r),
                  pz = z + 10 * sin(r);
                put("round", ceramic, px, 4, pz, 0.75, 8.3, 0.75);
                put("round", trim, px, 0.4, pz, 4, 0.8, 4);
                put("plant", 0x438042, px, 1, pz, 4, 1.85, 4);
                block(px, pz, 4, 4);
                if (near) palm(px + cos(r), 1, pz + sin(r), 4 + 1.4 * rand());
              }
            }
            continue;
          }
          if (frontage(x, z, near, put, block) || store(x, z, near, put, block))
            continue;
          towerLot(lot, near, put, block);
        }
      if (near && !empty) {
        for (const s of [-1, 1]) {
          for (const k of [-29, -11, 11, 29]) {
            for (const [x, z] of [
              [cx + s * 36, cz + k],
              [cx + k, cz + s * 36],
            ] as const) {
              if (
                (abs(x) < 24 && abs(z) < 26) ||
                (abs(x - 33) < 16 && abs(z + 33) < 16)
              )
                continue;
              block(x, z, 3, 3, 0.78);
              block(x, z, 0.32, 0.32, 5);
              put("round", ceramic, x, 0.39, z, 3, 0.78, 3);
              put("plant", 0x7a9f30, x, 0.82, z, 3.1, 0.64, 3.1);
              palm(x, 0.75, z, 3 + rand() * 3);
            }
          }
          put("light", cyan, cx + s * 42, 0.02, cz, 0.09, 0.03, 99);
          put("box", trim, cx + s * 42, 0.01, cz, 0.32, 0.02, 99);
          put("box", ceramic, cx + s * 36, 0.25, cz, 1, 0.5, 6);
          put("box", copper, cx + s * 36, 0.54, cz, 1, 0.09, 6);
          block(cx + s * 36, cz, 1, 6, 0.585);
          if (downtown(cx, cz)) {
            const x = cx + s * 36;
            for (let j = 0; j < 6; j++)
              put(
                "box",
                0x945432,
                x - 0.4 + j * 0.16,
                0.603,
                cz,
                0.14,
                0.044,
                5.96,
              );
            for (const dz of [-2.84, 0, 2.84])
              put("box", trim, x, 0.69, cz + dz, 0.92, 0.17, 0.09);
          }
          // Street lamps line the pavements of every district.
          for (const side of [-1, 1])
            for (const [px, pz] of [
              [cx + s * 37.5, cz + side * 5],
              [cx + side * 5, cz + s * 37.5],
            ] as const) {
              if (abs(px) < 24 && abs(pz) < 26) continue;
              lamps.push({ x: px, y: 4, z: pz });
              block(px, pz, 0.32, 0.32, 4.35);
              put("round", 0x293942, px, 2.18, pz, 0.15, 4.36, 0.15);
              put("round", trim, px, 0.39, pz, 0.31, 0.78, 0.31);
              put("light", 0xffebbd, px, 4, pz, 0.38, 0.6, 0.38);
              put("round", 0x293942, px, 4.36, pz, 0.55, 0.12, 0.55);
            }
        }
      }
      // Ramps and counters are solid for walkers and cars.
      if (cz === 50 && abs(cx) === 50)
        for (const b of [...ramps, ...furniture])
          if (Math.sign(b.x) === Math.sign(cx)) block(b.x, b.z, b.w, b.d, b.h);
      if (conservatory) {
        const a = Math.sign(cx),
          b = Math.sign(cz);
        // Glulam trusses brace the glazed end walls above a clear central bay.
        for (let n = 0; n < 7; n++) {
          const x = a * (n + 0.5) * 2;
          put("box", 0x876449, x, 8.1, b * 22, 2.01, 0.32, 0.46);
          put("box", trim, x, 7.52, b * 22, 2, 0.08, 0.12);
          put(
            "box",
            0xaf8660,
            x,
            7.81,
            b * 22,
            2.1,
            0.085,
            0.1,
            0,
            (n % 2 ? 1 : -1) * 0.28,
          );
          const top = 3 + Math.sqrt(225 - x * x);
          put("box", trim, x, (top + 8) / 2, b * 22, 0.075, top - 8, 0.092);
          if (n >= 3) {
            put("box", trim, x, 4, b * 22, 0.1, 8, 0.15);
            put("glass", 0x95bdc9, x, 4, b * 22, 2, 8, 0.025);
          }
        }
        block(a * 10, b * 22, 8, 0.21);
        const R = 15,
          step = PI / 24;
        // Quarter of the vault per cell. Ribs and transparent panels share edge coordinates.
        for (let i = 0; i < 12; i++) {
          const angle = step * (i + 0.5);
          const x = a * R * cos(angle) * cos(step / 2),
            y = R * sin(angle) * cos(step / 2) + 3;
          const length = 2 * R * sin(step / 2);
          const roll = a * (angle + PI / 2);
          put("glass", 0x85efff, x, y, b * 11, length, 0.035, 22, 0, roll);
          for (const z of [5.4, 11, 16.5, 22]) {
            put("box", ceramic, x, y, b * z, length + 0.06, 0.4, 0.38, 0, roll);
            if (z === 22)
              put(
                "light",
                cyan,
                x * 0.985,
                y - 0.19,
                b * z,
                length,
                0.05,
                0.17,
                0,
                roll,
              );
          }
          put(
            "box",
            trim,
            a * R * cos(step * i),
            3 + R * sin(step * i),
            b * 11,
            0.083,
            0.083,
            22,
          );
        }
        for (const z of [5.4, 11, 16.5, 22]) {
          put("box", ceramic, a * 15, 1.5, b * z, 0.44, 3, 0.44);
          put("box", copper, a * 14.7, 1.5, b * z, 0.12, 3, 0.15);
          block(a * 15, b * z, 0.6, 0.6);
        }
        put("glass", 0x85efff, a * 15, 1.5, b * 13.7, 0.05, 3, 16.6);
        block(a * 15, b * 13.7, 0.1, 16.6);
        for (let n = 1; n < 22; n += 2) {
          put("box", trim, a * 4.35, 0.018, b * n, 0.25, 0.035, 2);
          put("light", cyan, a * 4.35, 0.039, b * n, 0.085, 0.012, 1.94);
        }
        put("box", ceramic, a * 10, 0.15, b * 13.4, 8.9, 0.3, 16.3);
        put("pond", 0x289c9b, a * 10, 0.31, b * 13.4, 8.45, 0.05, 15.85);
        block(a * 10, b * 13.4, 8.9, 16.3, 0.34);
        for (const z of [8.5, 14, 19]) {
          const x = a * (8.2 + rand() * 2);
          block(x, b * z, 5, 4.6, 1.3);
          block(x, b * z, 0.42, 0.42, 5);
          put("round", ceramic, x, 0.56, b * z, 5, 0.65, 4.6);
          put("round", copper, x, 0.75, b * z, 5.04, 0.11, 4.64);
          put("plant", 0x417438, x, 0.96, b * z, 4.94, 0.98, 4.58);
          palm(x, 0.92, b * z, 3.65 + rand() * 4);
          if (near)
            for (let k = 0; k < 18; k++) {
              const px = x + cos(k * 2.4) * 2,
                pz = b * z + sin(k * 2.4) * 1.9;
              const len = 0.6 + rand() * 1.43;
              for (let n = 0; n < 8; n++)
                put(
                  "leaf",
                  [0x1c603e, 0x598322, 0x96c247, 0x357341][n % 4]!,
                  px,
                  0.96,
                  pz,
                  len,
                  len,
                  len * 0.32,
                  n * 2.48,
                  0.08 + n * 0.18,
                );
              if (k % 3 === 0)
                put("plant", 0xf78247, px, 1.52, pz, 0.22, 0.45, 0.22);
            }
        }
        for (const z of [6, 12, 18]) {
          const x = a * 5.8,
            h = 5 + rand() * 3;
          put("box", copper, x, (16 + h) / 2, b * z, 0.036, 16 - h, 0.036);
          put("round", copper, x, h, b * z, 0.87, 0.21, 0.87);
          put("light", 0xffe6ac, x, h - 0.72, b * z, 0.16, 1.35, 0.16);
          lamps.push({ x, y: h - 1.3, z: b * z, power: 0.3 });
        }
      }
      const meshes: T.InstancedMesh[] = [];
      let leaves: T.InstancedMesh | undefined;
      for (const [kind, batch] of batches) {
        const [g, m] = prototypes[kind]!;
        const mesh = new T.InstancedMesh(g, m, batch.length);
        batch.forEach(([matrix, color], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, color);
        });
        if (kind === "leaf") leaves = mesh;
        mesh.castShadow =
          near && kind !== "contact" && kind !== "glass" && kind !== "light";
        mesh.receiveShadow = near;
        group.add(mesh);
        meshes.push(mesh);
      }
      return {
        group,
        blocks,
        lamps,
        setLow(low) {
          if (leaves) leaves.geometry = low ? simple : blade;
        },
        dispose() {
          for (const mesh of meshes) mesh.dispose();
        },
      };
    },
  };
}
