import * as T from "three";
import type { Block, World } from "./types";

const ceramic = 0xfff4da,
  trim = 0x536976,
  copper = 0xd49459,
  cyan = 0x80fff0;
const { sin, cos, PI, abs } = Math;
function bladeGeometry(compact = false) {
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

// Fit the glazing rhythm to each instance so floor heights stay consistent.
function facade() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.23 });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 grid;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      grid = uv * vec2(floor(length(instanceMatrix[0].xyz)*1.4),max(1.,floor(length(instanceMatrix[1].xyz)/3.6)));
    `,
      );
    shader.fragmentShader =
      "varying vec2 grid;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 st=fract(grid);
      vec2 delta=max(fwidth(grid),vec2(.001));
      float light=fract(43758.545*sin(dot(floor(grid),vec2(13.11,36.71))));
      float band=1.-smoothstep(.12-delta.y*.5,.12+delta.y*.5,st.y);
      float rib=1.-smoothstep(.04-delta.x*.5,.04+delta.x*.5,st.x);
      diffuseColor.rgb*=.47+.35*light+.36*st.y;
      diffuseColor.rgb+=vec3(.10,.13,.15)*smoothstep(.25,.9,vNormal.y*.25+vViewPosition.y*-.008);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.81,.68),max(rib,band));
      if(light>.92&&st.y>.2) totalEmissiveRadiance+=vec3(.55,.34,.14);
    `,
      );
  };
  return mat;
}

export function create(scene: T.Scene): World {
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
  const leaf = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.8,
  });
  const glow = new T.MeshBasicMaterial();
  const tower = facade();
  const box = new T.BoxGeometry();
  const round = new T.CylinderGeometry(0.5, 0.5, 1, 18);
  const shrub = new T.IcosahedronGeometry(0.5, 1);
  const blade = bladeGeometry(),
    simple = bladeGeometry(true);
  const prototypes: Record<string, [T.BufferGeometry, T.Material]> = {
    box: [box, solid],
    round: [round, solid],
    wall: [box, tower],
    spire: [round, tower],
    glass: [box, pane],
    light: [box, glow],
    plant: [shrub, solid],
    leaf: [blade, leaf],
  };
  const dummy = new T.Object3D();
  const distant = new T.Group();
  scene.add(distant);
  const far = new T.InstancedMesh(box, tower, 400);
  far.frustumCulled = false;
  distant.add(far);
  let lastX = Infinity,
    lastZ = Infinity;
  return {
    update(_, x, z) {
      const a = Math.floor(x / 100),
        b = Math.floor(z / 100);
      if (lastX === a && lastZ === b) return;
      lastX = a;
      lastZ = b;
      let n = 0;
      for (let i = -10; i < 10; i++)
        for (let j = -10; j < 10; j++) {
          if (
            Math.max(abs(i - a), abs(j - b)) <= 3 ||
            Math.hypot(i - a, j - b) > 7
          )
            continue;
          const h = 75 + 45 * sin(267 * i + 77 * j);
          dummy.position.set(i * 100 + 50, h / 2, j * 100 + 50);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(38, h, 30);
          dummy.updateMatrix();
          far.setMatrixAt(n, dummy.matrix);
          far.setColorAt(n++, new T.Color(0x3f7283));
        }
      far.count = n;
      far.instanceMatrix.needsUpdate = true;
      if (far.instanceColor) far.instanceColor.needsUpdate = true;
    },
    dispose() {
      scene.remove(distant);
      far.dispose();
      simple.dispose();
      for (const g of new Set(Object.values(prototypes).map(([g]) => g)))
        g.dispose();
      for (const m of new Set(Object.values(prototypes).map(([, m]) => m)))
        m.dispose();
    },
    tile(cx, cz, near) {
      const group = new T.Group(),
        blocks: Block[] = [];
      const batches = new Map<string, [T.Matrix4, T.Color][]>();
      let seed = (cx * 12149 + cz * 1181 + 6472) >>> 0;
      function rand() {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
      }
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
      function block(x: number, z: number, w: number, d: number) {
        blocks.push({ x, z, w, d });
      }
      function palm(x: number, y: number, z: number, h: number) {
        put("round", 0x765337, x, y + h / 2, z, h * 0.052, h, h * 0.052);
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
      const conservatory = abs(cx) === 50 && abs(cz) === 50;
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
      for (const { x, z, w, d, h, circular, hue } of lots) {
        if (conservatory && abs(z) < 40) continue;
        if (cz === 650 && abs(abs(x) - 700) < 38) {
          if (x > 0) {
            // Linked tidal basins and radial photovoltaic shades.
            put("box", ceramic, x, 0.19, z, 32, 0.38, 34);
            put("box", 0x2195a3, x, 0.4, z, 31, 0.065, 33);
            block(x, z, 32, 34);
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
        const shell = circular ? "spire" : "wall",
          floor = circular ? "round" : "box";
        block(x, z, w, d);
        const color = hue < 0.33 ? 0x368391 : hue < 0.66 ? 0x43778d : 0x315969;
        put(shell, color, x, h / 2, z, w, h, d);
        put(floor, ceramic, x, h, z, w + 1.7, 1.2, d + 1.7);
        put(floor, trim, x, h + 2, z, w * 0.57, 4, d * 0.65);
        put(floor, ceramic, x, 5, z, w + 2.2, 1, d + 2.2);
        const spacing = hue > 0.62 ? 9 : 17;
        for (let y = spacing; y < h - 2; y += spacing) {
          put(floor, ceramic, x, y, z, w + 2.8, 1.4, d + 2.8);
          if (near) {
            put(floor, trim, x, y - 0.88, z, w + 2, 0.36, d + 2);
            if (!circular)
              for (let i = -2; i <= 2; i++)
                put(
                  "plant",
                  0x578534,
                  x + i * w * 0.18,
                  y + 1,
                  z + Math.sign(cz - z) * (d / 2 + 0.36),
                  w * 0.25,
                  1.5,
                  1.8,
                );
          }
        }
        for (const s of [-1, 1]) {
          put(
            "box",
            ceramic,
            x + s * w * 0.49,
            h * 0.52,
            z,
            1.7,
            h * 1.04,
            d * 0.27,
          );
          put(
            "light",
            cyan,
            x + s * (w * 0.49 + 0.86),
            h * 0.52,
            z,
            0.1,
            h,
            0.24,
          );
          if (!circular) {
            put("box", copper, x, h * 0.5, z + s * d * 0.5, 2, h, 0.82);
            if (near) {
              put("box", trim, x, 1.9, z + s * (d / 2 + 0.2), 4, 3.8, 0.7);
              put("light", cyan, x, 3.8, z + s * (d / 2 + 0.6), 4, 0.09, 0.08);
            }
          }
        }
      }
      if (near) {
        for (const s of [-1, 1]) {
          for (const k of [-29, -11, 11, 29]) {
            for (const [x, z] of [
              [cx + s * 36, cz + k],
              [cx + k, cz + s * 36],
            ] as const) {
              if (abs(x) < 24 && abs(z) < 26) continue;
              block(x, z, 3, 3);
              put("round", ceramic, x, 0.39, z, 3, 0.78, 3);
              put("plant", 0x7a9f30, x, 0.82, z, 3.1, 0.64, 3.1);
              palm(x, 0.75, z, 3 + rand() * 3);
            }
          }
          put("light", cyan, cx + s * 42, 0.02, cz, 0.09, 0.03, 99);
          put("box", trim, cx + s * 42, 0.01, cz, 0.32, 0.02, 99);
          put("box", ceramic, cx + s * 36, 0.25, cz, 1, 0.5, 6);
          put("box", copper, cx + s * 36, 0.54, cz, 1, 0.09, 6);
          block(cx + s * 36, cz, 1, 6);
        }
      }
      if (conservatory) {
        const a = Math.sign(cx),
          b = Math.sign(cz);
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
        put("box", 0x289c9b, a * 10, 0.31, b * 13.4, 8.45, 0.05, 15.85);
        block(a * 10, b * 13.4, 8.9, 16.3);
        for (const z of [8.5, 14, 19]) {
          const x = a * (8.2 + rand() * 2);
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
        mesh.castShadow = near && kind !== "glass" && kind !== "light";
        mesh.receiveShadow = near;
        group.add(mesh);
        meshes.push(mesh);
      }
      return {
        group,
        blocks,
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
