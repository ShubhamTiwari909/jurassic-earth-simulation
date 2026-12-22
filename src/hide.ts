import * as T from "three";
import { hash } from "./geo";

const ease = (v: number) => {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
};
let shared: T.DataTexture | undefined;
function scutes() {
  // Tileable cellular hide, with the grooves between neighboring scutes
  // carrying both the occlusion and the bump signal.
  const width = 256,
    cells = 32;
  const bytes = new Uint8Array(width * width * 4);
  for (let i = 0; i < width * width; i++) {
    const x = ((i % width) * cells) / width,
      y = (Math.floor(i / width) * cells) / width;
    let first = 10,
      second = 10,
      tone = 0;
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const a = Math.floor(x) + j,
          b = Math.floor(y) + k;
        const u = (a + cells) % cells,
          v = (b + cells) % cells;
        const dx = x - a - 0.18 - 0.64 * hash(u, v),
          dy = y - b - 0.18 - 0.64 * hash(v, u + 101);
        const d = dx * dx + dy * dy;
        if (d < first) {
          second = first;
          first = d;
          tone = hash(u + 427, v);
        } else second = Math.min(d, second);
      }
    const n = 145 + tone * 38 + 62 * ease((second - first) * 6);
    const pore = hash(i % width, Math.floor(i / width));
    const ridge = ease((second - first) * 9);
    const fleck =
      11 * (pore - 0.5) + 5 * Math.cos(x * 6.283) * Math.sin(y * 6.283);
    bytes.set(
      [
        Math.min(255, n + fleck),
        Math.min(255, n - 9 + ridge * 7 + fleck),
        n - 14 + fleck,
        255,
      ],
      i * 4,
    );
  }
  const map = new T.DataTexture(bytes, width, width);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.needsUpdate = true;
  return map;
}
// Every animal shares one hide texture. Colours come from the vertices.
export function skinMaterial() {
  const map = (shared ??= scutes());
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.012,
    vertexColors: true,
    roughnessMap: map,
    roughness: 0.94,
  });
}
