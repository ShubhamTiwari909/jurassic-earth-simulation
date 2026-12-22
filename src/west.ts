import { venues, type Venue } from "./venues";
import { furnish } from "./furnish";
import { storey } from "./storey";
import * as T from "three";
import { towerLot, type Put, type Block } from "./architecture";

// Baked-in pools under the pendants and a honed stone floor. One material
// for all the rooms so the fittings don't need individual dynamic lights.
export function lobbyMaterial() {
  const m = new T.MeshStandardMaterial({ roughness: 0.53 });
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 lobby; varying float cafeRoom; varying float original;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 lobby=(instanceMatrix*vec4(position,1.)).xyz;
 vec2 origin=vec2(0.);
 cafeRoom=0.; original=0.;
 ${venues.map((v) => `if(all(lessThan(abs(lobby.xz-vec2(${v.x}.,${v.z}.)),vec2(16.)))){origin=vec2(${v.x}.,${v.z}.);cafeRoom=${v.warm ? 1 : 0}.; original=${v.key === "-33" || v.key === "-67" ? 1 : 0}.;}`).join("\n")}
 lobby.xz-=origin;`,
      );
    s.fragmentShader =
      "varying vec3 lobby; varying float cafeRoom; varying float original;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 p=abs(lobby.xz);
 // Vary the grain with each joinery panel. Fade before it aliases.
 float timber=smoothstep(.055,.14,diffuseColor.r-diffuseColor.b);
 float grain=sin(lobby.x*96.+sin(lobby.y*5.)+2.*sin(lobby.z*16.));
 diffuseColor.rgb*=1.+timber*(.074*grain+.055*sin(lobby.z*95.+grain))*(1.-smoothstep(4.,17.,length(vViewPosition)));
 vec2 base=p-vec2(5.5,4.);
 float beam=exp(-.29*dot(base,base));
 float wall=exp(-.75*(10.-p.y))*(.5+.5*cos(1.6*lobby.x));
 float light=.24+.72*beam+.52*wall;
 if(lobby.y<.035 || abs(lobby.y-5.1*round(lobby.y/5.1))<.001){
 vec2 uv=lobby.xz/1.2;
 vec2 edge=abs(fract(uv)-.5);
 vec2 seams=smoothstep(vec2(.49)-fwidth(uv)*.35,vec2(.5),edge);
 float speck=fract(sin(dot(floor(uv*310.),vec2(41.,29.)))*218.3);
 float contact=smoothstep(.56,1.67,length(base))*smoothstep(0.,1.1,min(11.-p.x,10.-p.y));
 if(original<.5){contact=smoothstep(0.,1.2,min(11.-p.x,10.-p.y));light+=.19;}else if(lobby.y>5.){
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

// One static mural per venue, shared across both floors.
export function panorama(venue: Venue) {
  const cafe = venue.warm;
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

  if (venue.use !== "cafe" && venue.use !== "art") {
    const cream = "#ffe6b6",
      gold = "#e79f56",
      ink = "#102d34",
      accent = "#" + venue.color.toString(16).padStart(6, "0");
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 1536, 512);
    ctx.save();
    ctx.translate(768, 256);
    function disc(x: number, y: number, r: number, color: string) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (venue.use === "music") {
      for (let i = -54; i <= 54; i++) {
        const h = 35 + 147 * Math.abs(Math.sin(i * 0.13) * Math.cos(i * 0.36));
        ctx.fillStyle = i % 4 ? cream : gold;
        ctx.fillRect(i * 14, -h, 6, 2 * h);
      }
      disc(0, 0, 219, ink);
      for (let i = 0; i < 12; i++) {
        ctx.strokeStyle = "#476067";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 100 + 9 * i, 0, Math.PI * 2);
        ctx.stroke();
      }
      disc(0, 0, 83, gold);
      disc(0, 0, 14, ink);
    } else if (venue.use === "design") {
      disc(340, -50, 157, gold);
      for (let i = -13; i <= 13; i++) {
        const h = 100 + 298 * Math.pow(Math.sin(i * 3.8 + 0.15), 4);
        ctx.fillStyle = ink;
        ctx.fillRect(i * 62, 255 - h, 72, h);
        ctx.lineWidth = 3;
        ctx.strokeStyle = cream;
        ctx.strokeRect(i * 62, 255 - h, 72, h);
        ctx.fillStyle = cream;
        for (let j = 0; j < 4; j++)
          ctx.fillRect(i * 62 + 9 + 13 * j, 271 - h, 3, h - 20);
      }
    } else if (venue.use === "books") {
      for (let s of [-1, 1]) {
        ctx.save();
        ctx.scale(s, 1);
        for (let j = 0; j < 11; j++) {
          ctx.beginPath();
          ctx.moveTo(0, 201 - j * 24);
          ctx.bezierCurveTo(
            212,
            -65 - j * 13,
            400,
            251 - j * 36,
            760,
            -11 - j * 22,
          );
          ctx.lineWidth = 13;
          ctx.strokeStyle = j % 3 ? cream : gold;
          ctx.stroke();
        }
        ctx.restore();
      }
      disc(0, -155, 63, gold);
    } else {
      disc(0, -38, 153, cream);
      for (let i = -17; i <= 17; i++) {
        const h = 120 + 240 * Math.abs(Math.sin(i * 0.38));
        ctx.fillStyle = i % 3 ? ink : gold;
        ctx.beginPath();
        if (venue.use === "hotel") {
          ctx.moveTo(i * 49 - 89, 256);
          ctx.lineTo(i * 49, 256 - h);
          ctx.lineTo(i * 49 + 89, 256);
        } else {
          ctx.ellipse(
            i * 49,
            246 - h / 2,
            48,
            h * 0.67,
            Math.sin(i * 0.45) * 0.7,
            0,
            2 * Math.PI,
          );
        }
        ctx.fill();
      }
    }
    ctx.restore();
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
export function publicTower(
  venue: Venue,
  near: boolean,
  put: Put,
  block: Block,
) {
  if ("floors" in venue) return;
  const { x: X, z: Z, warm: cafe } = venue;
  towerLot(
    {
      x: X,
      z: Z,
      w: 24,
      d: 22,
      h: venue.height,
      circular: false,
      hue: cafe ? 0.86 : 0.19,
    },
    near,
    put,
    block,
    true,
  );
  const part: Put = (kind, color, x, y, z, w, h, d, yaw, roll) =>
    put(kind, color, X + x, y, z + Z, w, h, d, yaw, roll);
  const solid = (x: number, z: number, w: number, d: number, h = 5.1) =>
    block(X + x, z + Z, w, d, h);
  const accent = cafe ? brass : cream;
  // A ribbed warm canopy and deep window reveals frame the public entrance.
  part("lobby", charcoal, 0, 4.14, 11, 12, 0.42, 4.5);
  block(X, Z + 11, 12, 4.5, 0.42, 3.93);
  part("light", lamp, 0, 3.92, 13, 11, 0.05, 0.08);
  part(venue.key, 0xffffff, 0, 4.5, 13.28, 7, 0.92, 1);
  part("lobby", venue.color, 0, 4.5, 13.19, 7.18, 1.03, 0.15);
  part("lobby", cafe ? 0xb08464 : 0xb4b2ab, 0, 0.015, 0, 22, 0.03, 20);
  part("lobby", charcoal, 0, 2.55, -10, 22, 5.1, 0.4);
  solid(0, -10, 22, 0.4);
  for (const s of [-1, 1]) {
    part(near ? "dressed" : "lobby", cream, 11 * s, 2.55, 0, 0.4, 5.1, 20);
    solid(10.82 * s, 0, 0.76, 20);
    part("glass", 0x91bdc2, 6.5 * s, 2.55, 10, 9, 5.1, 0.09);
    solid(6.5 * s, 10, 9, 0.24);
    solid(8.9 * s, 10.4, 4.1, 0.65);
    for (let i = 0; i < 5; i++)
      part("lobby", charcoal, s * (2 + 2.25 * i), 2.55, 10, 0.13, 5.1, 0.22);
    for (const x of [2, 10.6]) {
      part(near ? "pier" : "lobby", accent, x * s, 2.55, 10, 0.52, 5.1, 0.8);
      if (near)
        for (const y of [0.24, 3.65]) {
          part("dressed", cream, x * s, y, 10, 0.52, 0.39, 0.84);
          part("lobby", brass, x * s, y + 0.2, 10, 0.52, 0.048, 0.89);
        }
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
  storey(venue, part);
  // Paired fabric shades over the windows and recessed lights above the entry.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = side * (6.18 + i * 0.39),
        tone = i % 2 === 0 ? cream : venue.color;
      part("lobby", tone, x, 3.86, 11.35, 0.39, 0.12, 2.64);
      part("valance", tone, x, 3.665, 12.64, 0.39, 0.31, 0.07);
    }
    for (let j = 0; j < 3; j++) {
      const x = side * (0.84 + j * 1.93);
      part("round", brass, x, 3.9, 11.49, 0.31, 0.064, 0.31);
      part("light", lamp, x, 3.86, 11.49, 0.21, 0.024, 0.21);
    }
    // Brass kickplates and slender pulls on the fixed side panels.
    part("lobby", brass, side * 3.16, 0.19, 10.1, 1.74, 0.34, 0.054);
    part("round", accent, side * 2.42, 1.28, 10.18, 0.056, 0.82, 0.056);
    for (const y of [0.92, 1.64])
      part("lobby", charcoal, side * 2.42, y, 10.09, 0.065, 0.064, 0.18);
  }
  part("dressed", charcoal, 0, 4.5, 10, 22, 1.2, 0.23);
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
  part(venue.key + "Mural", 0xffffff, 0, 2.55, -9.4, 11, 3.67, 1);
  if (venue.use !== "cafe" && venue.use !== "art") {
    furnish(venue, 0, part, (x, y, z, w, h, d) => solid(x, z, w, d, y + h / 2));
    return;
  }
  for (const x of [-5.5, 5.5])
    for (const z of [-4, 4]) {
      part("round", charcoal, x, 4.18, z, 0.045, 1.52, 0.045);
      part("round", accent, x, 3.42, z, 1.13, 0.22, 1.13);
      part("light", lamp, x, 3.29, z, 0.92, 0.05, 0.92);
      if (cafe) {
        part("round", walnut, x, 0.8, z, 1.7, 0.11, 1.7);
        part("round", charcoal, x, 0.4, z, 0.17, 0.8, 0.17);
        part("round", charcoal, x, 0.06, z, 0.82, 0.09, 0.82);
        solid(x, z, 1.7, 1.7, 0.9);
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
          solid(a, z, 0.75, 0.72, 1);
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
        solid(x, z, 1.9, 1.9, 2.98);
      }
    }
  if (cafe) {
    part("lobby", walnut, 0, 0.56, -5, 7, 1.1, 1.35);
    part("lobby", cream, 0, 1.14, -5, 7.23, 0.12, 1.54);
    solid(0, -5, 7.23, 1.54, 1.2);
    for (const side of [-1, 1]) {
      const px = -1.7 + 0.37 * side;
      part("round", accent, px, 1.62, -4.59, 0.21, 0.136, 0.21);
      part("lobby", charcoal, px, 1.56, -4.47, 0.055, 0.052, 0.3);
      part("round", cream, px, 1.31, -4.51, 0.16, 0.174, 0.16);
      part("round", walnut, px, 1.397, -4.51, 0.132, 0.01, 0.132);
    }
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
      solid(s * 2, -5, 0.75, 2.8, 0.6);
    }
  }
}
