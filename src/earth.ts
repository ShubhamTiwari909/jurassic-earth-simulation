import { homes } from "./bond";
import { mirrored, mirrorCode } from "./mirror";
import * as T from "three";
import type { Block, World } from "./types";
import { eruption } from "./volcano";
import {
  trailDistance,
  ventDistance,
  height,
  river,
  noise,
  frost,
  glacier,
  clearings,
} from "./geo";

function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const anchors = [
  ...homes.map((h) => [h.x, h.z]),
  [0, 0],
  [0, -32],
  [-950, -850],
  [950, -650],
  [850, 950],
  [river(800) - 14, 800],
  [river(-300) - 13, -300],
  [river(60) - 9, 60],
];
const falls = [-62, 800];
const tau = Math.PI * 2;
const land = (x: number, z: number) => height("earth", x, z);

// Generate the cutout in the lower 90% of an atlas. The top band is opaque bark.
function leaves() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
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
  // Reserve the right half for vertical ridges and cracked bark.
  g.fillStyle = "#ccc5bb";
  g.fillRect(512, 0, 512, 512);
  for (let i = 0; i < 1250; i++) {
    const x = 512 + r() * 512,
      y = r() * 580 - 68;
    g.strokeStyle = i % 4 ? "#39231950" : "#fff6d977";
    g.lineWidth = 1 + r() * 4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      Math.max(513, x + 6 * r() - 3),
      y + 21,
      Math.max(513, x + 9 * r() - 4),
      y + 15 + r() * 62,
    );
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
    uv.push(u * 0.25, v);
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
      const rings =
        far || compact
          ? [
              [-1.5, d],
              [h, 0.09],
            ]
          : [
              [-1.5, d * 1.25],
              [0.15, d * 1.19],
              [1.3, d * 0.83],
              [h, 0.09],
            ];
      for (let k = 1; k < rings.length; k++) {
        function trunk(j: number, row: number) {
          const [y, radius] = rings[row];
          const flute =
            1 + 0.09 * Math.cos(j * Math.PI) * Math.max(0, 1 - y / 2);
          pt(
            j === i ? a : b,
            radius * flute,
            y,
            c,
            2.04 + (1.92 * j) / n,
            0.02 + (0.96 * (y + 1.5)) / (h + 1.5),
          );
        }
        trunk(i, k - 1);
        trunk(i + 1, k - 1);
        trunk(i, k);
        trunk(i + 1, k - 1);
        trunk(i + 1, k);
        trunk(i, k);
      }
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
        const w =
          (rush
            ? 0.024
            : l * 0.135 * (compact ? 1 : 0.38 + 0.68 * Math.sin(Math.PI * u))) *
          s;
        pt(
          a + Math.atan2(w, d),
          Math.hypot(w, d),
          h +
            l * u * (rush ? 1 : 1 + t * 0.92 - u * 1.16) +
            w * 0.24 * Math.sin(i + u * 3),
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

// A shared seamless noise field, including a high-frequency grain channel.
function mineralTexture() {
  const n = 256,
    data = new Uint8Array(n * n * 4);
  const r = random(376);
  for (let i = 0; i < n * n; i++) {
    let value = 0,
      amp = 0.5;
    for (let period = 8; period <= n; period *= 2) {
      value +=
        noise(
          ((i % n) * period) / n,
          (Math.floor(i / n) * period) / n,
          period,
        ) * amp;
      amp *= 0.56;
    }
    data[i * 4] = Math.min(255, value * 228);
    data[i * 4 + 1] = r() * 255;
    data[i * 4 + 2] = noise((i % n) * 0.25, Math.floor(i / n) * 0.25, 64) * 255;
    data[i * 4 + 3] = 255;
  }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Broad planar fractures separated by recessed, weathered bedding planes.
function outcrop() {
  const pos: number[] = [],
    index: number[] = [];
  const r = random(791),
    n = 11;
  const directions = Array.from({ length: n }, (_, i) => ({
    angle: (tau * (i + 0.38 * r())) / n,
    radius: 0.85 + 0.23 * r(),
  }));
  const rings = [
    [0, 1.11],
    [0.27, 1],
    [0.3, 0.88],
    [0.32, 1],
    [0.57, 0.99],
    [0.61, 0.8],
    [0.63, 0.9],
    [0.91, 0.86],
    [1, 0.7],
  ];
  for (const [j, [y, k]] of rings.entries()) {
    for (const [i, { angle, radius }] of directions.entries()) {
      const d = k * radius * (0.89 + 0.23 * r());
      pos.push(
        Math.cos(angle) * d + 0.24 * y,
        y + 0.041 * Math.sin(angle) + 0.022 * r(),
        Math.sin(angle) * d,
      );
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      if (j) index.push(a - n, a, b, b, b - n, a - n);
    }
  }
  const top = n * (rings.length - 1);
  for (let i = 1; i < n - 1; i++) index.push(top, top + i + 1, top + i);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Water follows a parabolic free fall. The UV coordinate along the arc is
// travel time so the streaks accelerate naturally on the way to the pool.
function curtain() {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  const m = 28,
    n = 48;
  for (let j = 0; j <= m; j++) {
    const t = j / m;
    for (let i = 0; i <= n; i++) {
      const f = i / n - 0.5,
        u = f * 5.6;
      const velocity = 4.55 + 0.4 * Math.sin(u * 3) + 0.15 * Math.sin(u * 13);
      pos.push(
        4.15 - velocity * t + 0.04 * Math.sin(j + u * 8),
        10.8 - 11.2 * t * t + 0.08 * Math.cos(u * 4),
        u * (1 + 0.21 * t * t),
      );
      uv.push(i / n, t);
      const k = j * (n + 1) + i;
      if (i && j) idx.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function create(_scene: T.Scene): World {
  const map = leaves(),
    clock = { value: 0 };
  const wind = { value: 0 };
  const foliage = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    alphaTest: 0.32,
    side: T.DoubleSide,
  });
  foliage.onBeforeCompile = (s) => {
    s.uniforms.time = clock;
    s.uniforms.wind = wind;
    s.vertexShader =
      "varying vec2 canopy;uniform float wind,time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 vec2 root=instanceMatrix[3].xz;
 float phase=dot(root,vec2(.11,.045))-time*1.57;
 float sway=sin(phase)+.38*sin(phase*2.31+position.y*.6);
 float tip=clamp(length(position.xz)*.72,0.,1.);
 transformed.xz+=vec2(.022,.012)*sway*(.6+wind)*max(position.y,0.);
 transformed.y+=.058*tip*sin(time*2.6+phase+position.z*2.)*(.5+wind);
 canopy=vec2((1.-smoothstep(435.,680.,length(root-vec2(1850.,-650.))))*smoothstep(1.,3.,position.y),tip);
 `,
      );
    s.fragmentShader =
      "varying vec2 canopy;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 diffuseColor.rgb*=mix(vec3(.73,.81,.72),vec3(1.17,1.12,.93),canopy.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.86,.95),canopy.x*smoothstep(.16,.94,canopy.y)*.83);`,
      );
  };
  const stone = new T.MeshStandardMaterial({
    color: 0x766f61,
    flatShading: true,
    side: T.DoubleSide,
  });
  const ice = new T.MeshStandardMaterial({
    color: 0xa9e5ff,
    flatShading: true,
    roughness: 0.32,
  });
  const shapes = {
    serac: new T.DodecahedronGeometry(1),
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
    ledge: outcrop(),
  };
  const mineral = mineralTexture();
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.field = { value: mineral };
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
      "uniform sampler2D field;varying vec3 stonePosition;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec3 q=stonePosition;
      vec2 plane=vec2(q.x*.81+q.z*.62,q.y-.04*q.z);
      vec3 seams=texture2D(field,plane*vec2(.036,.082)).rgb;
      vec3 grit=texture2D(field,plane*.28).rgb;
      float band=plane.y+.45*seams.r+.06*grit.b;
      float stratum=texture2D(field,vec2(.006*plane.x,band*.49)).r;
      float cracks=smoothstep(.12,.53,stratum+.07*grit.g);
      float moss=smoothstep(.51,.78,seams.r+.33*grit.r-.13*seams.b);
      float wet=smoothstep(.0,1.5,q.y-.4*grit.b);
      diffuseColor.rgb*=mix(vec3(.45,.39,.36)+vec3(.99,.89,.83)*stratum,vec3(.35,.57,.21),moss)
        *(.38+.62*cracks)*(.65+.48*grit.b+.21*grit.g)*(.35+.65*wet);
    `,
      );
  };
  const water = new T.MeshStandardMaterial({
    color: 0x27635b,
    roughness: 0.16,
    metalness: 0.04,
    side: T.DoubleSide,
  });
  water.onBeforeCompile = (s) => {
    s.uniforms.time = clock;
    Object.assign(s.uniforms, mirrored);
    s.uniforms.field = { value: mineral };
    s.uniforms.pool = {
      value: falls.map((z) => new T.Vector2(river(z) + 3.3, z)),
    };
    s.vertexShader =
      "varying vec3 wp;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 wp=vec3(position.x,uv.x,position.z);
 `,
      );
    s.fragmentShader =
      mirrorCode +
      "uniform float time; uniform vec2 pool[2]; uniform sampler2D field; varying vec3 wp;\n" +
      s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
 #include <normal_fragment_maps>
 vec2 p=wp.xz;
 // Across-stream coordinate follows the changing river centerline.
 vec2 flow=vec2(wp.y,p.y)-vec2(.018,.67)*time;
 flow.x+=.23*sin(flow.y*1.4+wp.y*.8);
 vec3 a=texture2D(field,flow*vec2(.054,.12)).rgb-.5;
 vec3 b=texture2D(field,(p.yx-vec2(.29,-.09)*time)*vec2(.1,.04)+.028*a.rb).rgb-.5;
 float d=min(length((pool[0]-p)*vec2(1.,.56)),length((pool[1]-p)*vec2(1.,.56)));
 float impact=1.-smoothstep(.3,3.7,d+a.r+.8*b.b);
 vec2 slope=vec2(.26*a.r+.06*b.b,.49*b.r+.09*a.b);
 normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*(1.+impact*1.7));
 float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.),3.);
 vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float canopy=texture2D(field,ray.xz+wp.xz*.004).r;
 float sky=smoothstep(.19,.52,ray.y+.34*(canopy-.5));
 vec3 reflection=mix(vec3(.022,.076,.048),vec3(.43,.61,.73),sky);
 float margin=smoothstep(2.8,5.3,abs(wp.y)+a.r);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.22,.137),margin);
 float share=.21+.73*fres,mirrored=mirrorPower*(1.-.3*margin);
 diffuseColor.rgb=mix(diffuseColor.rgb,reflection,share*(1.-mirrored));
 // The mirrored picture is already lit, so it bypasses the lights.
 if(mirrored>0.){
   diffuseColor.rgb*=1.-share*.8*mirrored;
   roughnessFactor=mix(roughnessFactor,.95,mirrored);
   totalEmissiveRadiance+=mirrorAt(vec3(wp.x,0.,wp.z),slope)*(.26+.72*fres)*mirrored;
 }
 float froth=smoothstep(.37,.9,impact+.36*a.b+.78*b.r);
 // Clear reaches show the reflection. Foam stays below the falls.
 froth*=mix(1.,smoothstep(.04,.5,impact),mirrored);
 float shore=1.-smoothstep(.0,.42,abs(abs(wp.y)-4.82+.51*a.r+.32*b.g));
 float ribbon=shore*smoothstep(-.09,.21,b.b+a.g+.09*sin(p.y*6.-time*2.));
 float streak=sin(flow.x*18.+1.2*sin(flow.y*3.)+a.r*4.);
 diffuseColor.rgb+=vec3(.63,.79,.81)*(froth+.45*ribbon);
 diffuseColor.rgb+=vec3(.014,.05,.06)*smoothstep(.73,1.,streak)*smoothstep(.0,.21,b.r);
 roughnessFactor=mix(roughnessFactor,.72,ribbon);
 `,
      );
  };
  const foam = new T.MeshStandardMaterial({
    color: 0xe2f8fa,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.35,
  });
  foam.forceSinglePass = true;
  foam.onBeforeCompile = (s) => {
    s.uniforms.time = clock;
    s.uniforms.field = { value: mineral };
    s.vertexShader =
      "uniform float time;varying vec2 arc;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      arc=uv;
      transformed.x+=.065*uv.y*sin(uv.x*45.+time*3.+uv.y*8.);
    `,
      );
    s.fragmentShader =
      "uniform sampler2D field;uniform float time;varying vec2 arc;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 float t=arc.y-.7*time;
 float eddy=texture2D(field,vec2(arc.x*.9,t*.8)).r;
 float u=arc.x+.035*(eddy-.5)*arc.y;
 float threads=texture2D(field,vec2(u*2.8,t*.35)).r;
 float drops=texture2D(field,vec2(arc.x*1.9,t*2.6)).b;
 float curtain=smoothstep(.19,.61,threads*.7+eddy*.3+.13*sin(u*37.));
 diffuseColor.a*=mix(.15,1.,curtain)*smoothstep(.0,.09,min(u,1.-u))*(.8+.2*drops);
 diffuseColor.rgb*=mix(vec3(.13,.36,.4),vec3(1.18),clamp(arc.y*.43+.45*threads+.24*drops,0.,1.));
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
    opacity=.076*sin(t*3.14159);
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
  const cascade = curtain(),
    vent = eruption(_scene);

  return {
    water: [water],
    update(t, x, z) {
      vent.update(t, x, z);
      clock.value = t;
      wind.value = _scene.userData.gust ?? 0;
    },
    dispose() {
      vent.dispose();
      for (const x of [
        ice,
        ...Object.values(shapes),
        cascade,
        mineral,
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
            material === ice
              ? new T.Color(0.7 + r() * 0.45, 0.94, 1)
              : new T.Color(
                  0.62 + r() * 0.52,
                  0.7 + r() * 0.4,
                  0.58 + r() * 0.5,
                ),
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
          // Keep the fork between the ford and the eastern snow trail clear.
          (x >= 900 &&
            x <= 1000 &&
            z <= -600 &&
            z >= -670 &&
            Math.abs(z + 607 + (x - 928) * 0.7) < 12) ||
          Math.hypot(x - 950, z + 650) < 30 ||
          (x >= 950 && x < 1850 && Math.abs(z + 650) < 8) ||
          Math.hypot(x - glacier.x, z - glacier.z + 25) < 66 ||
          (Math.abs(x - glacier.x) < 78 &&
            z < glacier.z - 50 &&
            z > glacier.z - 124) ||
          ventDistance(x, z) < 1490 ||
          trailDistance(x, z) < 10 ||
          Math.hypot(x + 2200, z) < 30 ||
          (Math.abs(x) < 4 && z > -45 && z < 10) ||
          (x > -40 && x < 10 && z > -55 && z < -10) ||
          Object.values(clearings).some(
            ([a, b]) =>
              Math.hypot((x - a) * 0.8, z - b) <
              54 + noise(x / 22, z / 22) * 16,
          ) ||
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
              (frost(x, z) > 0.5 && y > 58) ||
              y < 0.56 ||
              Math.abs(x - river(z)) < 11 ||
              (!pine && (y > 38 || frost(x, z) > 0.25))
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
      // Seracs along the far lake shore. Assign by center to avoid duplicates across tiles.
      if (Math.hypot(cx - glacier.x, cz - glacier.z + 92) < 175) {
        batch(shapes.serac, ice, 51, (i) => {
          const offset = ((i % 17) - 8) * 8,
            row = Math.floor(i / 17);
          const x = glacier.x + offset + row * 3,
            z = glacier.z - 90 - row * 12 + offset * offset * 0.006;
          if (x < cx - 50 || x >= cx + 50 || z < cz - 50 || z >= cz + 50)
            return false;
          const w = 4 + r() * 4,
            h = 7 + row * 7 + Math.abs(offset) * 0.17 + r() * 17;
          obj.position.set(x, land(x, z) - 2, z);
          obj.scale.set(w, h, w);
          obj.rotation.z = (r() - 0.5) * 0.32;
          blocks.push({ x, z, w: w * 1.85, d: w * 1.85 });
          return true;
        });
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
              if (
                frost(x, z) > 0.3 ||
                ventDistance(x, z) < 1400 ||
                trailDistance(x, z) < 3 ||
                y < -0.21 ||
                (rush && y > 0.69) ||
                (!rush && y < 0.17)
              )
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
          uv: number[] = [],
          indices: number[] = [];
        for (let i = 0; i <= 100; i++) {
          const z = cz - 50 + i,
            x = river(z);
          const edge = (offset: number) =>
            T.MathUtils.clamp(x + offset, cx - 50, cx + 50);
          pos.push(edge(-10), 0, z, edge(10), 0, z);
          uv.push(edge(-10) - x, 0, edge(10) - x, 0);
          const j = i * 2;
          if (i > 0) indices.push(j - 2, j, j - 1, j - 1, j, j + 1);
        }
        const strip = new T.BufferGeometry();
        strip.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
        strip.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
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
        // Keep the cliff arrangement independent of tree density and LOD.
        const rand = random(5823 + z);
        const shelves: {
          x: number;
          z: number;
          h: number;
          w: number;
          d: number;
        }[] = [];
        for (let i = -11; i <= 11; i++) {
          const offset = i * 2.75,
            flank = Math.abs(offset);
          if (flank < 4) continue;
          const w = 2.1 + rand() * 2.6,
            d = 2 + rand();
          const rim = river(z + offset) + 6 + w + rand() * 2;
          const h = 4 + Math.max(0, 1 - flank / 34) * (7 + rand() * 12);
          shelves.push({ x: rim, z: z + offset, h, w, d });
          if (flank < 25) {
            shelves.push({
              x: rim + 7,
              z: z + offset,
              h: h + 3 + rand() * 9,
              w: 5,
              d: 4,
            });
          }
        }
        // Recess the lip behind the sheet and buttress it with smaller stones.
        shelves.push({ x: x + 6, z, h: 10.56, w: 3.45, d: 5 });
        shelves.push({ x: x + 9, z, h: 10.36, w: 4, d: 6 });
        batch(shapes.ledge, stone, shelves.length, (i) => {
          const a = shelves[i];
          obj.position.set(a.x, -1.7, a.z);
          obj.scale.set(a.w, a.h + 1.7, a.d);
          obj.rotation.y = rand() * 0.68;
          if (i < shelves.length - 2) obj.rotation.z = (rand() - 0.5) * 0.19;
          blocks.push({ x: a.x, z: a.z, w: 2 * a.w, d: 2 * a.d });
          return true;
        });
        batch(shapes.fern, foliage, near ? 150 : 0, (i) => {
          const a = shelves[i % (shelves.length - 2)];
          if (i % 3 === 0) {
            obj.position.set(
              a.x - a.w * 0.78,
              (a.h + 1.7) * (i % 2 ? 0.605 : 0.3) - 1.7,
              a.z + (rand() - 0.5) * a.d,
            );
            obj.rotation.z = 0.4 + rand() * 0.7;
            obj.scale.setScalar(0.4 + rand() * 0.9);
            return true;
          }
          obj.position.set(
            a.x + (rand() - 0.5) * a.w,
            a.h - 0.19,
            a.z + (rand() - 0.5) * a.d,
          );
          obj.scale.setScalar(0.65 + rand() * 1.66);
          return true;
        });
        batch(shapes.rock, stone, near ? 115 : 30, () => {
          const side = rand() < 0.5 ? -1 : 1;
          const pz = z + side * (3.25 + rand() ** 2 * 18);
          const px = river(pz) + 2 + rand() * 6;
          const size = 0.14 + rand() ** 3 * 1.7;
          obj.position.set(px, Math.max(-0.34, land(px, pz)) - 0.04, pz);
          obj.scale.set(size * 1.13, size * 0.82, size);
          obj.rotation.x = rand() * 2;
          if (size > 0.52)
            blocks.push({ x: px, z: pz, w: size * 1.85, d: size * 1.8 });
          return true;
        });
        const sheet = new T.Mesh(cascade, foam);
        sheet.position.set(x, 0, z);
        group.add(sheet);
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
