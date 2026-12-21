import * as T from "three";
import type { Block, World } from "./types";
import { height, river } from "./geo";

function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const anchors = [
  [0, 0],
  [0, -32],
  [-950, -850],
  [950, -650],
  [850, 950],
  [river(800) - 14, 800],
  [river(60) - 9, 60],
];
const falls = [-62, 800];
const tau = Math.PI * 2;
const land = (x: number, z: number) => height("earth", x, z);

// Generate the cutout in the lower 90% of an atlas. The top band is opaque bark.
function leaves() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "white";
  g.fillRect(0, 0, 256, 42);
  g.fillRect(124, 45, 8, 467);
  const r = random(448);
  for (let i = 0; i < 39; i++) {
    const y = 510 - i * 11;
    for (const side of [-1, 1]) {
      const w = side * (102 + 20 * r()) * (1 - (i / 40) ** 3);
      g.fillStyle = "hsl(0,0%," + (70 + r() * 30) + "%)";
      g.beginPath();
      g.moveTo(128, y);
      g.quadraticCurveTo(128 + w * 0.45, y - 2, 128 + w, y - 32);
      g.quadraticCurveTo(128 + w * 0.45, y - 18, 128, y - 8);
      g.fill();
    }
  }
  // A drooping conifer branch with clusters of needles. The triangle
  // narrows at the trunk, leaving a ragged silhouette on each bough.
  for (let i = 0; i < 160; i++) {
    const x = 384 + (r() - 0.5) * 250,
      y = 280 + r() * 226;
    g.strokeStyle = "hsl(0,0%," + (47 + r() * 53) + "%)";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(384, 0);
    g.lineTo(x, y);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    for (let j = 0; j < 50; j++) {
      const t = r(),
        a = 384 + (x - 384) * t,
        b = y * t;
      g.moveTo(a, b);
      g.lineTo(a + (r() - 0.5) * 26, b + r() * 25);
    }
    g.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 2;
  return map;
}

function plant(
  kind: "fern" | "conifer" | "distant" | "palm" | "rush",
  compact = false,
) {
  const pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [];
  const r = random(107);
  function pt(a: number, d: number, y: number, c: T.Color, u = 0.5, v = 0.96) {
    pos.push(Math.sin(a) * d, y, Math.cos(a) * d);
    uv.push(u * 0.5, v);
    rgb.push(c.r, c.g, c.b);
  }
  const palm = kind === "palm",
    pine = kind === "conifer" || kind === "distant",
    far = kind === "distant";
  const h = pine ? 19 : palm ? 5 : 0;
  if (h) {
    const n = far ? 4 : 8;
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = a + tau / n;
      const c = new T.Color(palm ? 0x584831 : 0x554436).multiplyScalar(
        0.55 + r(),
      );
      const d = pine ? 0.54 : 0.23;
      pt(a, d, -1.5, c);
      pt(b, d, -1.5, c);
      pt(a, 0.09, h, c);
      pt(b, d, -1.5, c);
      pt(b, 0.09, h, c);
      pt(a, 0.09, h, c);
    }
  }
  if (pine) {
    const tiers = far ? 4 : compact ? 6 : 11;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers,
        y = h * (0.26 + 0.74 * t);
      const n = far ? 6 : compact ? 9 : 17;
      const d = (1 - t * 0.78) * 4 * (0.75 + r() * 0.55);
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n + i;
        const c = new T.Color(0x45643a).multiplyScalar(
          0.55 + t * 0.5 + r() * 0.42,
        );
        const b = a + tau / n;
        pt(
          a,
          d * (0.76 + r() * 0.28),
          y + r() * 0.4,
          c,
          far ? 0.05 : 1,
          far ? 0.96 : 0,
        );
        pt(
          b,
          d * (0.76 + r() * 0.28),
          y + r() * 0.4,
          c,
          far ? 0.95 : 2,
          far ? 0.96 : 0,
        );
        pt(
          a,
          0,
          y + (far ? 6 : 4) * (1 - t * 0.45),
          c,
          far ? 0.5 : 1.5,
          far ? 0.96 : 1,
        );
      }
    }
  } else {
    const rush = kind === "rush";
    for (let i = 0; i < (compact ? 7 : rush ? 11 : 13); i++) {
      const a = i * 2.4,
        t = i / 14;
      const c = new T.Color(rush ? 0x8c9649 : 0x759c37).multiplyScalar(
        0.52 + t * 0.61 + r() * 0.35,
      );
      const l = (palm ? 3.6 : 1) * (0.8 + r() * 0.42);
      const n = rush || compact ? 1 : 3;
      function edge(k: number, s: number) {
        const u = k / n,
          d = l * u * (rush ? 0.4 : 1 - t * 0.42);
        const w = (rush ? 0.024 : l * 0.135) * s;
        pt(
          a + Math.atan2(w, d),
          Math.hypot(w, d),
          h + l * u * (rush ? 1 : 1 + t * 0.92 - u * 1.16),
          c,
          (s + 1) / 2,
          rush ? 0.98 : u * 0.89,
        );
      }
      for (let k = 0; k < n; k++) {
        edge(k, -1);
        edge(k, 1);
        edge(k + 1, 1);
        edge(k, -1);
        edge(k + 1, 1);
        edge(k + 1, -1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  return geo;
}

export function create(_scene: T.Scene): World {
  const map = leaves(),
    clock = { value: 0 };
  const foliage = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    alphaTest: 0.32,
    side: T.DoubleSide,
  });
  foliage.onBeforeCompile = (s) => {
    s.uniforms.time = clock;
    s.vertexShader =
      "uniform float time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 transformed.x+=.03*max(position.y,0.)*sin(time+instanceMatrix[3].x+position.y*.23);
 `,
      );
  };
  const stone = new T.MeshStandardMaterial({
    color: 0x766f61,
    flatShading: true,
  });
  const shapes = {
    fern: plant("fern"),
    sparse: plant("fern", true),
    short: plant("rush", true),
    simple: plant("conifer", true),
    frond: plant("palm", true),
    palm: plant("palm"),
    rush: plant("rush"),
    pine: plant("conifer"),
    far: plant("distant"),
    rock: new T.DodecahedronGeometry(1, 0),
  };
  stone.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 stonePosition;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      stonePosition=(instanceMatrix*vec4(position,1.)).xyz;
    `,
      );
    shader.fragmentShader =
      "varying vec3 stonePosition;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec3 q=stonePosition;
      float strata=sin(q.y*22.+sin(q.x*2.)+q.z*3.);
      float moss=smoothstep(.1,1.7,sin(q.x*3.)+cos(q.z*5.)+.6*strata);
      diffuseColor.rgb*=mix(vec3(.85+.12*strata),vec3(.47,.75,.39),moss);
    `,
      );
  };
  const water = new T.MeshStandardMaterial({
    color: 0x397b72,
    roughness: 0.22,
    metalness: 0.08,
    side: T.DoubleSide,
  });
  water.onBeforeCompile = (s) => {
    s.uniforms.time = clock;
    s.vertexShader =
      "varying vec3 wp;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 wp=position;
 `,
      );
    s.fragmentShader =
      "uniform float time; varying vec3 wp;\n" +
      s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
 #include <normal_fragment_maps>
 vec2 p=wp.xz;
 float wave=sin(p.y*8.+time*2.+sin(p.x*2.+time))*cos(p.x*4.-time);
 float crest=sin(p.y*25.+wave*4.+time*3.+sin(p.x*7.));
 normal=normalize(normal+vec3(.08*wave,.05*crest,0.));
 float fres=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.);
 diffuseColor.rgb+=vec3(.11,.17,.19)*fres+vec3(.28)*smoothstep(.86,1.,crest*wave);
 `,
      );
  };
  const foam = new T.MeshStandardMaterial({
    color: 0xcbf3ee,
    transparent: true,
    opacity: 0.78,
    side: T.DoubleSide,
  });
  foam.onBeforeCompile = (s) => {
    s.uniforms.time = clock;
    s.fragmentShader =
      "uniform float time;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 float ripple=sin(vViewPosition.y*4.-time*7.+sin(vViewPosition.x*9.));
 float streak=sin(vViewPosition.x*67.+sin(vViewPosition.y*3.-time*11.)*.75);
 diffuseColor.a*=.84+.16*streak;
 diffuseColor.rgb*=.85+.15*ripple;
 `,
      );
  };
  const spray = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: clock },
    vertexShader: `
   uniform float time;
   varying float opacity;
   void main(){
    float t=fract(position.y+time*.42);
    vec3 p=vec3(position.x-t*2.,t*(2.8+position.x),position.z+sin(position.y*80.)*t);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    opacity=.14*sin(t*3.14159);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=min(96.,(400.+700.*t)/max(.1,-mv.z));
   }`,
    fragmentShader: `
   varying float opacity;
   void main(){
    vec2 delta=gl_PointCoord-.5;
    gl_FragColor=vec4(.83,.96,1.,opacity*(1.-smoothstep(.0,.25,dot(delta,delta))));
   }`,
  });
  const cascade = new T.CylinderGeometry(0.55, 1, 1, 10, 1, true);

  return {
    update(t) {
      clock.value = t;
    },
    dispose() {
      for (const x of [
        ...Object.values(shapes),
        cascade,
        spray,
        foliage,
        stone,
        water,
        map,
        foam,
      ])
        x.dispose();
    },
    tile(cx, cz, near) {
      const group = new T.Group(),
        blocks: Block[] = [];
      const r = random(cx * 7951 + cz * 10861);
      const free: (() => void)[] = [];
      const lod: Array<(low: boolean) => void> = [];
      let compact = false;
      const obj = new T.Object3D();
      function batch(
        geo: T.BufferGeometry,
        material: T.Material,
        amount: number,
        place: (i: number) => boolean,
      ) {
        if (!amount) return;
        const mesh = new T.InstancedMesh(geo, material, amount);
        let j = 0;
        for (let i = 0; i < amount; i++) {
          obj.rotation.set(0, r() * tau, 0);
          if (!place(i)) continue;
          obj.updateMatrix();
          mesh.setMatrixAt(j, obj.matrix);
          mesh.setColorAt(
            j++,
            new T.Color(0.62 + r() * 0.52, 0.7 + r() * 0.4, 0.58 + r() * 0.5),
          );
        }
        mesh.count = j;
        if (material === foliage) {
          const cheap =
            geo === shapes.fern
              ? shapes.sparse
              : geo === shapes.rush
                ? shapes.short
                : geo === shapes.pine
                  ? shapes.simple
                  : geo === shapes.palm
                    ? shapes.frond
                    : geo;
          lod.push((low) => {
            mesh.geometry = low ? cheap : geo;
            mesh.count =
              low && (geo === shapes.fern || geo === shapes.rush)
                ? Math.ceil(j * 0.48)
                : j;
            mesh.boundingSphere = null;
          });
        }
        if (j) {
          mesh.castShadow = near && geo !== shapes.rush && geo !== shapes.fern;
          mesh.receiveShadow = near;
          group.add(mesh);
        }
        free.push(() => mesh.dispose());
      }
      function sample() {
        const x = cx + r() * 100 - 50,
          z = cz + r() * 100 - 50,
          y = land(x, z);
        obj.position.set(x, y, z);
        return { x, y, z };
      }
      function clear(x: number, z: number) {
        return (
          (Math.abs(x) < 4 && z > -45 && z < 10) ||
          (x > -37 && x < 9 && z > -44 && z < -12) ||
          anchors.some(([a, b]) => Math.hypot(x - a, z - b) < 4)
        );
      }
      for (const pine of [true, false]) {
        batch(
          pine ? (near ? shapes.pine : shapes.far) : shapes.palm,
          foliage,
          pine ? 130 : near ? 92 : 0,
          () => {
            const { x, y, z } = sample();
            if (
              clear(x, z) ||
              y < 0.56 ||
              Math.abs(x - river(z)) < 11 ||
              (!pine && y > 38)
            )
              return false;
            if (Math.sin(x * 0.075) + Math.sin(z * 0.134) < -1.0) return false;
            const s = 0.52 + r() * 0.84;
            obj.scale.set(s, s * (0.84 + r() * 0.52), s);
            const w = (pine ? 1 : 0.42) * s;
            blocks.push({ x, z, w, d: w });
            return true;
          },
        );
      }
      batch(shapes.rock, stone, near ? 90 : 24, () => {
        const { x, y, z } = sample();
        if (clear(x, z) || y < -0.28) return false;
        const s = 0.23 + r() ** 3 * (y > 20 ? 4 : 1.5);
        obj.scale.set(s * 1.2, s * 0.89, s);
        obj.rotation.x = r() * 1.5;
        if (s > 0.42) blocks.push({ x, z, w: s * 1.7, d: s * 1.7 });
        return true;
      });
      if (near) {
        for (const rush of [false, true]) {
          batch(
            rush ? shapes.rush : shapes.fern,
            foliage,
            rush ? 900 : 630,
            () => {
              const { x, y, z } = sample();
              if (y < -0.21 || (rush && y > 0.69) || (!rush && y < 0.17))
                return false;
              const s = (rush ? 0.35 : 0.72) + r() ** 2 * 1.25;
              obj.scale.set(s, s * (clear(x, z) ? 0.41 : 1), s);
              return true;
            },
          );
        }
      }
      if (cx === 50 && cz === -50) {
        batch(shapes.palm, foliage, 4, (i) => {
          const z = [-4, -6, -8, -12][i],
            x = [-5.5, 6.2, -7.8, 7][i];
          obj.position.set(x, land(x, z), z);
          obj.scale.setScalar(0.8 + r() * 0.4);
          blocks.push({ x, z, w: 0.44, d: 0.44 });
          return true;
        });
        batch(shapes.fern, foliage, 36, (i) => {
          const a = ((i + 0.5) * Math.PI) / 36;
          obj.position.set(
            Math.cos(a) * 3.32,
            land(0, -32) + 0.28 + Math.sin(a) * 3.86,
            -31.65 + r() * 0.26,
          );
          obj.scale.setScalar(0.37 + r() * 0.59);
          obj.rotation.x = r() * 0.88;
          return true;
        });
        batch(shapes.fern, foliage, 130, () => {
          const z = r() * 39 - 36,
            x = (r() < 0.5 ? -1 : 1) * (2.6 + r() * 5);
          obj.position.set(x, land(x, z), z);
          obj.scale.setScalar(0.62 + r() * 1.03);
          return true;
        });
      }
      if (Math.abs(cx - river(cz)) < 125) {
        const pos: number[] = [],
          indices: number[] = [];
        for (let i = 0; i <= 100; i++) {
          const z = cz - 50 + i,
            x = river(z);
          const edge = (offset: number) =>
            T.MathUtils.clamp(x + offset, cx - 50, cx + 50);
          pos.push(edge(-10), 0, z, edge(10), 0, z);
          const j = i * 2;
          if (i > 0) indices.push(j - 2, j, j - 1, j - 1, j, j + 1);
        }
        const strip = new T.BufferGeometry();
        strip.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
        strip.setIndex(indices);
        strip.computeVertexNormals();
        const surface = new T.Mesh(strip, water);
        surface.receiveShadow = near;
        group.add(surface);
        free.push(() => strip.dispose());
      }
      for (const z of falls) {
        const x = river(z) + 4;
        if (Math.abs(cx - x) > 50 || z < cz - 50 || z >= cz + 50) continue;
        const droplets = new T.BufferGeometry().setFromPoints(
          Array.from(
            { length: 145 },
            (_, i) =>
              new T.Vector3(
                Math.sin(i * 42),
                (i * 0.618) % 1,
                3.1 * Math.cos(i * 2.4),
              ),
          ),
        );
        const plume = new T.Points(droplets, spray);
        plume.position.set(x - 1, 0.1, z);
        group.add(plume);
        free.push(() => droplets.dispose());
        batch(shapes.rock, stone, 29, (i) => {
          const offset = (i % 9) - 4;
          const h = 7 + r() * 4 - Math.abs(offset) * 1.1;
          obj.position.set(x + 6 + r() * 4, h * 0.52, z + offset * 2);
          obj.scale.set(3 + r() * 2, h * 0.91, 3);
          blocks.push({ x: obj.position.x, z: obj.position.z, w: 6, d: 5 });
          return true;
        });
        batch(shapes.rock, stone, 6, (i) => {
          obj.position.set(x + 4, 7.8, z + i - 2.5);
          obj.scale.set(2.7, 1, 1.7);
          return true;
        });
        batch(cascade, foam, 12, (i) => {
          obj.position.set(x + 0.55 + r() * 0.35, 4, z + i * 0.41 - 2.45);
          obj.scale.set(0.58, 9 + r(), 0.67);
          obj.rotation.z = -0.29;
          return true;
        });
        batch(shapes.rock, foam, 42, () => {
          obj.position.set(x - 1 + r() * 1.25, 0.06, z + r() * 6 - 3);
          obj.scale.set(0.7, r() * 0.57, 0.74);
          return true;
        });
      }
      return {
        group,
        blocks,
        setLow(low) {
          if (low !== compact) {
            compact = low;
            lod.forEach((fn) => fn(low));
          }
        },
        dispose() {
          free.forEach((f) => f());
        },
      };
    },
  };
}
