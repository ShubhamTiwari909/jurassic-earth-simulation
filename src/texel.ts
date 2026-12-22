import * as T from "three";
// Generate one shared mip chain per surface, including in the standalone build.
export function surface(
  name: string,
  w: number,
  h: number,
  paint: (u: number, v: number, grain: number) => number[],
  linear = false,
) {
  const data = new Uint8Array(w * h * 4);
  let seed = 71237;
  for (let i = 0; i < w * h; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const [r, g, b, a = 255] = paint(
      ((i % w) + 0.5) / w,
      (Math.floor(i / w) + 0.5) / h,
      seed / 4294967296,
    );
    const j = i * 4;
    data[j] = T.MathUtils.clamp(r, 0, 255);
    data[j + 1] = T.MathUtils.clamp(g, 0, 255);
    data[j + 2] = T.MathUtils.clamp(b, 0, 255);
    data[j + 3] = a;
  }
  const t = new T.DataTexture(data, w, h);
  t.name = name;
  if (!linear) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
