import * as T from "three";
import { hash, noise } from "./geo";

// Linear packed relief. Red is height, green is roughness, blue is porosity.
// All octaves wrap at the edge of the same four metre tile.
export function relief(city: boolean) {
  const n = 256,
    pixels = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const grain = hash(x, y),
        vein = noise(x / 32, y / 32, 8),
        fine = noise(x / 4, y / 4, 64);
      const joint =
        city && (y % 32 === 0 || (x + 32 * Math.floor(y / 32)) % 64 === 0);
      pixels[i] = joint
        ? 16
        : Math.round(60 + grain * 45 + fine * 72 + vein * 55);
      pixels[i + 1] = joint ? 254 : Math.round(150 + fine * 46 + vein * 58);
      pixels[i + 2] = Math.round(255 * vein);
      pixels[i + 3] = 255;
    }
  const t = new T.DataTexture(pixels, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function roadSurface() {
  const material = new T.MeshStandardMaterial({ roughness: 0.86 });
  const damp = { value: 0 };
  material.onBeforeCompile = (s) => {
    s.uniforms.roadRain = damp;
    s.vertexShader =
      "varying vec3 paving;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vec2 pos=(instanceMatrix*vec4(position,1.)).xz;
paving=vec3(pos,length(instanceMatrix[0].xyz)>50.?position.z:position.x);`,
      );
    s.fragmentShader =
      `varying vec3 paving; uniform float roadRain;
float grit(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
` +
      s.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
vec2 q=paving.xy;
float pores=grit(floor(q*68.))-.5;
float nearRoad=1.-smoothstep(6.,33.,length(vViewPosition));
float lane=abs(paving.z);
float tracks=1.-smoothstep(.012,.06,abs(abs(lane-.236)-.058));
float roadPatch=sin(q.x*1.1+sin(q.y*2.))+cos(q.y*.85+sin(q.x*1.6));
float film=roadRain*smoothstep(-1.3,1.35,roadPatch+.35*tracks);
roughnessFactor=clamp(.89-.15*tracks-.62*film+.12*pores*nearRoad,.14,.99);
diffuseColor.rgb*=1.+.31*pores*nearRoad-.13*tracks-.27*film+.034*roadPatch;`,
      );
  };
  return { material, damp };
}
