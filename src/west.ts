import { storey } from "./storey";
import * as T from "three";
import { towerLot, type Put, type Block } from "./architecture";

// Baked-in pools under the pendants and a honed stone floor. One material
// for both rooms so the fittings don't need individual dynamic lights.
export function lobbyMaterial() {
  const m = new T.MeshStandardMaterial({ roughness: 0.53 });
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 lobby; varying float cafeRoom;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 lobby=(instanceMatrix*vec4(position,1.)).xyz;
 cafeRoom=step(-50.,lobby.x);
 lobby.x+=mix(67.,33.,cafeRoom);
 lobby.z+=33.;`,
      );
    s.fragmentShader =
      "varying vec3 lobby; varying float cafeRoom;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 p=abs(lobby.xz);
 vec2 base=p-vec2(5.5,4.);
 float beam=exp(-.29*dot(base,base));
 float wall=exp(-.75*(10.-p.y))*(.5+.5*cos(1.6*lobby.x));
 float light=.24+.72*beam+.52*wall;
 if(lobby.y<.035 || abs(lobby.y-5.1)<.001){
 vec2 uv=lobby.xz/1.2;
 vec2 edge=abs(fract(uv)-.5);
 vec2 seams=smoothstep(vec2(.49)-fwidth(uv)*.35,vec2(.5),edge);
 float speck=fract(sin(dot(floor(uv*310.),vec2(41.,29.)))*218.3);
 float contact=smoothstep(.56,1.67,length(base))*smoothstep(0.,1.1,min(11.-p.x,10.-p.y));
 if(lobby.y>5.){
   vec2 gap=vec2(abs(abs(lobby.x+1.)-4.8),mix(abs(p.y-3.),abs(lobby.z-2.5),cafeRoom));
   vec2 footprintSize=mix(vec2(1.16),vec2(1.8,1.9),cafeRoom);
   float footprint=length(max(gap-footprintSize,vec2(0.)));
   contact=smoothstep(0.,.68,footprint)*smoothstep(0.,1.2,min(11.-p.x,10.-p.y));
   light+=.18+.4*exp(-.27*dot(gap,gap));
 }
 diffuseColor.rgb*=(.94+.12*speck-.22*max(seams.x,seams.y))*(.48+.52*contact);
 }
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.76,.52)*light;`,
      );
  };
  return m;
}

// Original panoramas drawn once for the two back walls.
export function panorama(cafe: boolean) {
  const m = new T.MeshBasicMaterial();
  if (typeof document === "undefined") return m;
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const palette = cafe
    ? ["#e7bd88", "#fff1ba", "#c87743", "#a54b32", "#58383a", "#242d31"]
    : ["#a3c7c8", "#fbf1d9", "#5d979a", "#325964", "#173b49", "#11252d"];
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = palette[1];
  ctx.beginPath();
  ctx.arc(cafe ? 510 : 1000, 194, 129, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 512);
    for (let x = 0; x <= 1536; x += 2) {
      const u = x * 0.007 + i * 8;
      ctx.lineTo(
        x,
        231 +
          65 * i +
          65 * Math.sin(u) +
          20 * Math.cos(3 * u) +
          6 * Math.sin(u * 9) +
          2 * Math.sin(x * 0.48),
      );
    }
    ctx.lineTo(1536, 512);
    ctx.fillStyle = palette[i + 2];
    ctx.fill();
  }
  m.map = new T.CanvasTexture(c);
  m.map.colorSpace = T.SRGBColorSpace;
  return m;
}

const brass = 0xc58c50,
  charcoal = 0x242c30,
  walnut = 0x75402c,
  cream = 0xe6dbbf,
  lamp = 0xffe3ab;
export function westTower(X: number, near: boolean, put: Put, block: Block) {
  const cafe = X === -33;
  towerLot(
    {
      x: X,
      z: -33,
      w: 24,
      d: 22,
      h: cafe ? 56 : 97,
      circular: false,
      hue: cafe ? 0.86 : 0.19,
    },
    near,
    put,
    block,
    true,
  );
  const part: Put = (kind, color, x, y, z, w, h, d, yaw, roll) =>
    put(kind, color, X + x, y, z - 33, w, h, d, yaw, roll);
  const solid = (x: number, z: number, w: number, d: number) =>
    block(X + x, z - 33, w, d);
  const accent = cafe ? brass : cream;
  // A ribbed warm canopy and deep window reveals frame the public entrance.
  part("lobby", charcoal, 0, 4.14, 11, 12, 0.42, 4.5);
  part("light", lamp, 0, 3.92, 13, 11, 0.05, 0.08);
  part(cafe ? "coffee" : "gallery", 0xffffff, 0, 4.5, 13.28, 7, 0.92, 1);
  part("lobby", charcoal, 0, 4.5, 13.19, 7.18, 1.03, 0.15);
  part("lobby", cafe ? 0xb08464 : 0xb4b2ab, 0, 0.015, 0, 22, 0.03, 20);
  part("lobby", charcoal, 0, 2.55, -10, 22, 5.1, 0.4);
  solid(0, -10, 22, 0.4);
  for (const s of [-1, 1]) {
    part("lobby", cream, 11 * s, 2.55, 0, 0.4, 5.1, 20);
    solid(10.82 * s, 0, 0.76, 20);
    part("glass", 0x91bdc2, 6.5 * s, 2.55, 10, 9, 5.1, 0.09);
    solid(6.5 * s, 10, 9, 0.24);
    solid(8.9 * s, 10.4, 4.1, 0.65);
    for (let i = 0; i < 5; i++)
      part("lobby", charcoal, s * (2 + 2.25 * i), 2.55, 10, 0.13, 5.1, 0.22);
    for (const x of [2, 10.6]) {
      part("lobby", accent, x * s, 2.55, 10, 0.52, 5.1, 0.8);
      solid(x * s, 10, 0.52, 0.8);
    }
    for (let j = 0; j < 9; j++) {
      const x = s * (7 + j * 0.48);
      part("lobby", accent, x, 2.55, 10.4, 0.13, 5.1, 0.62, 0.32 * s);
    }
  }
  if (!near) {
    part("wall", 0x59747d, 0, 7, 0, 22, 4, 20);
    return;
  }
  storey(cafe, part);
  part("lobby", charcoal, 0, 4.5, 10, 22, 1.2, 0.23);
  part("lobby", brass, 0, 3.86, 10, 22, 0.1, 0.26);

  for (let i = -21; i <= 16; i++)
    part(
      "lobby",
      cafe ? 0xad7451 : 0xbdb6a0,
      i * 0.49,
      4.83,
      0,
      0.13,
      0.18,
      19.8,
    );
  for (const s of [-1, 1]) {
    // Low wainscot and framed relief panels on the side walls.
    part("lobby", cafe ? walnut : charcoal, 10.74 * s, 0.51, 0, 0.15, 1, 19.8);
    part("lobby", brass, 10.7 * s, 1.03, 0, 0.2, 0.045, 19.8);
    for (const z of [-6, 0, 6]) {
      part("lobby", charcoal, 10.71 * s, 2.63, z, 0.17, 2.42, 4.26);
      part("lobby", 0xe9dcc4, 10.6 * s, 2.63, z, 0.08, 2.3, 4.14);
      for (let j = -11; j <= 11; j++) {
        const t = j * 0.37 + z;
        part(
          "lobby",
          j % 4 === 0 ? brass : cafe ? 0x37594c : 0x286079,
          10.5 * s,
          2.62 + 0.34 * Math.cos(t),
          z + j * 0.16,
          0.14,
          0.92 + 0.36 * Math.sin(t * 2.5),
          0.12,
        );
      }
      part("light", lamp, 10.36 * s, 3.95, z, 0.1, 0.06, 3.8);
    }
    part("light", lamp, s * 2.2, 4.72, 0, 0.09, 0.07, 19.4);
    for (let i = 0; i < 23; i++)
      part(
        "lobby",
        cafe ? walnut : charcoal,
        s * (6 + i * 0.21),
        2.4,
        -9.6,
        0.12,
        4.8,
        0.33,
      );
  }
  part("lobby", brass, 0, 2.55, -9.55, 11.2, 3.89, 0.24);
  part(cafe ? "dusk" : "tide", 0xffffff, 0, 2.55, -9.4, 11, 3.67, 1);
  for (const x of [-5.5, 5.5])
    for (const z of [-4, 4]) {
      part("round", charcoal, x, 4.18, z, 0.045, 1.52, 0.045);
      part("round", accent, x, 3.42, z, 1.13, 0.22, 1.13);
      part("light", lamp, x, 3.29, z, 0.92, 0.05, 0.92);
      if (cafe) {
        part("round", walnut, x, 0.8, z, 1.7, 0.11, 1.7);
        part("round", charcoal, x, 0.4, z, 0.17, 0.8, 0.17);
        part("round", charcoal, x, 0.06, z, 0.82, 0.09, 0.82);
        solid(x, z, 1.7, 1.7);
        for (const s of [-1, 1]) {
          const a = x + s * 1.17;
          part("round", cream, x + 0.41 * s, 0.87, z, 0.25, 0.022, 0.25);
          part("round", cream, x + 0.41 * s, 0.94, z, 0.15, 0.14, 0.15);
          part("round", 0x472818, x + 0.41 * s, 1.012, z, 0.12, 0.006, 0.12);
          part("lobby", 0x28584e, a, 0.48, z, 0.65, 0.18, 0.72);
          part("lobby", 0x28584e, a + s * 0.31, 0.76, z, 0.12, 0.49, 0.72);
          for (const i of [-1, 1])
            for (const j of [-1, 1])
              part(
                "lobby",
                walnut,
                a + 0.24 * i,
                0.22,
                z + 0.28 * j,
                0.06,
                0.44,
                0.06,
              );
          solid(a, z, 0.75, 0.72);
        }
      } else {
        part("lobby", charcoal, x, 0.13, z, 1.7, 0.25, 1.7);
        part("lobby", cream, x, 0.56, z, 1.9, 0.75, 1.9);
        part("round", brass, x, 1.33, z, 0.09, 0.77, 0.09);
        part("light", lamp, x, 0.946, z, 1.47, 0.025, 1.47);
        part(
          "knot",
          x * z > 0 ? 0xb46632 : 0x247779,
          x,
          1.97,
          z,
          1,
          1,
          1,
          z * 0.2,
          x * 0.31,
        );
        solid(x, z, 1.9, 1.9);
      }
    }
  if (cafe) {
    part("lobby", walnut, 0, 0.56, -5, 7, 1.1, 1.35);
    part("lobby", cream, 0, 1.14, -5, 7.23, 0.12, 1.54);
    solid(0, -5, 7.23, 1.54);
    for (let i = -28; i <= 28; i++)
      part("lobby", 0xa86439, i * 0.12, 0.55, -4.3, 0.055, 1, 0.1);
    part("lobby", charcoal, -1.7, 1.52, -5, 1.5, 0.65, 0.76);
    part("lobby", brass, -1.7, 1.82, -5, 1.54, 0.09, 0.81);
    for (let j = 0; j < 7; j++)
      part("round", cream, -2.3 + j * 0.19, 1.94, -5, 0.15, 0.15, 0.15);
    for (let i = 0; i < 3; i++) {
      part("round", walnut, 1 + i * 0.72, 1.22, -5, 0.63, 0.07, 0.63);
      part("glass", cream, 1 + i * 0.72, 1.47, -5, 0.62, 0.45, 0.62);
      for (let j = 0; j < 4; j++)
        part(
          "round",
          0xc27229,
          1 + i * 0.72,
          1.3 + j * 0.075,
          -5,
          0.44,
          0.07,
          0.44,
        );
    }
  } else {
    for (const s of [-1, 1]) {
      part("lobby", charcoal, s * 2, 0.24, -5, 0.57, 0.48, 2.4);
      part("lobby", 0xa66c41, s * 2, 0.52, -5, 0.75, 0.14, 2.8);
      solid(s * 2, -5, 0.75, 2.8);
    }
  }
}
