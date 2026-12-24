import { relief } from "./surfaces";
import { cityBounds } from "./metro";
import * as T from "three";
import type { Id, World } from "./types";
import { activity } from "./eruption";
import { lava } from "./volcano";
import {
  frost,
  lake,
  earthBounds,
  trailDistance,
  ventDistance,
  hash,
  noise,
  height,
  ramp,
  river,
} from "./geo";

// A tileable albedo/bump map baked once per biome. Procedural aggregate
// catches grazing sunlight on paving stones and the leaf litter.
const textures: Partial<Record<Id, Uint8Array>> = {};
function surface(id: Id) {
  const size = 512;
  if (!textures[id]) {
    const data = new Uint8Array(size * size * 4);
    for (let z = 0; z < size; z++)
      for (let x = 0; x < size; x++) {
        const grain = hash(x, z);
        const patches =
          noise(x / 64, z / 64, 8) * 0.4 +
          noise(x / 16, z / 16, 32) * 0.32 +
          noise(x / 4, z / 4, 128) * 0.28;
        let light = 78 + grain * 83 + patches * 84;
        if (id === "city") {
          const tileX = (x + 64 * Math.floor(z / 64)) % 128;
          const edge = Math.min(tileX, 127 - tileX, z % 64, 63 - (z % 64));
          light =
            edge === 0
              ? 110
              : edge === 1
                ? 246
                : 183 +
                  grain * 8 +
                  patches * 20 +
                  hash((x + 64 * Math.floor(z / 64)) >> 7, z >> 6) * 11;
        }
        const i = 4 * (x + z * size);
        data[i] = data[i + 1] = data[i + 2] = light;
        data[i + 3] = 255;
      }
    if (id === "earth") {
      // Windblown fragments with a dark edge and a thin central vein.
      for (let n = 0; n < 690; n++) {
        const angle = hash(n, 13) * Math.PI * 2;
        const c = Math.cos(angle),
          s = Math.sin(angle);
        const cx = hash(n, 19) * size,
          cz = hash(n, 20) * size;
        const length = 5 + hash(n, 21) * 17;
        const breadth = 0.6 + hash(n, 22) * 2;
        const luma = 110 + hash(n, 23) * 139;
        for (let j = 0; j < length; j += 0.65) {
          const t = j / length;
          const half = Math.sin(t * Math.PI) * breadth;
          for (let k = -half; k <= half; k += 0.7) {
            const offset = k + t * t * 2;
            const x = Math.floor(cx + j * c - offset * s) & (size - 1);
            const z = Math.floor(cz + j * s + offset * c) & (size - 1);
            const i = 4 * (x + z * size);
            const shade = Math.abs(k) < 0.39 ? 1 : k < 0 ? 0.82 : 0.58;
            data[i] = luma * shade;
            data[i + 1] = luma * shade * 0.74;
            data[i + 2] = luma * shade * 0.48;
          }
        }
      }
    }
    textures[id] = data;
  }
  const tex = new T.DataTexture(textures[id], size, size);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const mud = new T.Color(0x83634c),
  gravel = new T.Color(0xc6a477),
  grass = new T.Color(0x8c9942),
  moss = new T.Color(0x46592a),
  rock = new T.Color(0x948373),
  path = new T.Color(0xb4996e);

export function ground(id: Id): World & {
  group: T.Group;
  wet: (amount: number) => void;
  // Leaves out part of the city's flat ground, by a condition on `at`.
  cut?: (where: string) => void;
} {
  const city = id === "city";
  const map = surface(id),
    detail = relief(city);
  const material = new T.MeshStandardMaterial({
    map,
    bumpMap: city ? null : detail,
    roughnessMap: detail,
    bumpScale: city ? 0.006 : 0.014,
    vertexColors: !city,
    color: city ? 0xdedcce : 0xffffff,
    roughness: city ? 0.53 : 0.96,
  });
  const clock = { value: 0 },
    basalt = new T.Color(0x504445);
  const surge = city ? undefined : lava(material, clock);
  if (!city) {
    const base = material.onBeforeCompile;
    material.onBeforeCompile = (s, renderer) => {
      base.call(material, s, renderer);
      s.fragmentShader = s.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
 vec2 groundXZ=vMapUv*4.;
 float frozen=1.-smoothstep(.88,1.05,length((groundXZ-vec2(1850.,-695.))/vec2(42.,31.)));
 float steep=1.-smoothstep(.52,.91,abs((vec4(normalize(vNormal),0.)*viewMatrix).y));
 float porous=texture2D(roughnessMap,vMapUv*.23).b;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.18,.15)*(.55+porous),steep*.64);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.39,.61)*(.8+.3*porous),frozen*.78);
 if(frozen>.0){
 vec2 slab=groundXZ+vec2(.5*porous,.12*sin(groundXZ.x*3.));
 float crack=min(abs(sin(dot(slab,vec2(.71,.28)))),abs(sin(dot(slab,vec2(-.23,1.17))+.87*sin(slab.x))));
 float line=1.-smoothstep(.002,.022+fwidth(crack),crack);
 diffuseColor.rgb+=vec3(.35,.48,.52)*line*frozen*(1.-smoothstep(8.,36.,length(vViewPosition)));
 }
 roughnessFactor=mix(roughnessFactor,.13+.08*porous,frozen);`,
      );
    };
  }
  function patch(
    cx: number,
    cz: number,
    width: number,
    count: number,
    distant = false,
  ) {
    const geo = new T.PlaneGeometry(
      width,
      distant && !city ? earthBounds.z * 2 : width,
      count,
      distant && !city ? 160 : count,
    );
    geo.rotateX(-Math.PI / 2);
    const { position, uv } = geo.attributes;
    const tint = new T.Color(),
      snow = new T.Color(),
      ice = new T.Color(0x53b9e3);
    const colors = new T.BufferAttribute(
      new Float32Array(position.count * 3),
      3,
    );
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) + cx,
        z = position.getZ(i) + cz;
      const scale = city ? 8 : 4;
      uv.setXY(i, x / scale, z / scale);
      if (city) continue;
      let y = height(id, x, z);
      // Pin odd high-resolution border vertices to the adjacent coarse edge.
      if (count === 80) {
        const j = i % 81,
          k = Math.floor(i / 81);
        if ((j === 0 || j === 80) && k % 2)
          y = (height(id, x, z - 1.25) + height(id, x, z + 1.25)) * 0.5;
        if ((k === 0 || k === 80) && j % 2)
          y = (height(id, x - 1.25, z) + height(id, x + 1.25, z)) * 0.5;
      }
      position.setY(i, y);
      const fleck = noise(x / 3, z / 3),
        cover = noise(x / 12, z / 12);
      const trail = Math.abs(x - 1.6 * Math.sin(z * 0.14));
      tint
        .copy(moss)
        .lerp(grass, 0.65 * cover + 0.35 * fleck)
        .lerp(rock, ramp(28, 76, y + 16 * cover))
        .lerp(mud, ramp(0.5, 0.83, fleck))
        .lerp(
          path,
          ramp(30, 0, Math.max(0, Math.abs(z + 15) - 20)) *
            ramp(2.3, 0.55, trail + 0.7 * fleck),
        )
        .lerp(gravel, ramp(11, 7, Math.abs(x - river(z)) + 2 * fleck))
        .lerp(mud, ramp(0.6, 0, y))
        .lerp(basalt, ramp(1580, 1150, ventDistance(x, z) + 120 * cover))
        .lerp(path, ramp(3.4, 1.15, trailDistance(x, z)))
        .multiplyScalar(0.68 + 0.48 * fleck + 0.41 * cover);
      const cold = frost(x, z);
      if (cold) {
        snow
          .setRGB(0.75, 0.94, 1.15)
          .multiplyScalar(0.92 + 0.26 * fleck + 0.2 * cover);
        snow.lerp(
          ice,
          ramp(1.12, 0.89, lake(x, z) + 0.08 * cover) * (0.82 + 0.16 * fleck),
        );
        tint.lerp(snow, cold);
      }
      colors.setXYZ(i, tint.r, tint.g, tint.b);
    }
    if (!city) {
      geo.setAttribute("color", colors);
      geo.computeVertexNormals();
    }
    const mesh = new T.Mesh(geo, material);
    mesh.position.set(cx, distant && !city ? -22 : 0, cz);
    mesh.receiveShadow = city || !distant;
    return mesh;
  }
  const group = new T.Group();
  const horizon = patch(
    0,
    0,
    city ? cityBounds.x * 2 : earthBounds.x * 2,
    city ? 159 : 400,
    true,
  );
  // Subdivide the city plane to keep rasterization precise near the camera. Avoid overlaps,
  // seams and a draw call for every lot.
  if (city) {
    horizon.scale.z = cityBounds.z / cityBounds.x;
    const { uv } = horizon.geometry.attributes;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * horizon.scale.z);
  }
  group.add(horizon);
  const spare = new Map<string, ReturnType<typeof patch>>();
  return {
    group,
    cut(where) {
      material.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <map_fragment>",
          `vec2 at=vMapUv*8.;if(${where})discard;
#include <map_fragment>`,
        );
      };
      material.needsUpdate = true;
    },
    wet(amount) {
      if (!city) {
        material.roughness = 0.98 - 0.32 * amount;
        material.color.setScalar(1 - 0.17 * amount);
      }
      if (city) {
        material.roughness = 0.62 - 0.43 * amount;
        material.color.set(0xdedcce).multiplyScalar(1 - 0.35 * amount);
      }
    },
    tile(x, z, near) {
      const group = new T.Group();
      if (city) return { group, blocks: [], dispose() {} };
      const key = [x, z, near].join();
      const mesh = spare.get(key) ?? patch(x, z, 100, near ? 80 : 40);
      spare.delete(key);
      group.add(mesh);
      return {
        group,
        blocks: [],
        dispose() {
          group.remove(mesh);
          spare.set(key, mesh);
          if (spare.size > 12) {
            const oldest = spare.keys().next().value!;
            spare.get(oldest)!.geometry.dispose();
            spare.delete(oldest);
          }
        },
      };
    },
    update(t) {
      clock.value = t;
      if (surge) surge.value = activity(t).surge;
    },
    dispose() {
      spare.forEach((m) => m.geometry.dispose());
      spare.clear();
      horizon.geometry.dispose();
      material.dispose();
      map.dispose();
      detail.dispose();
    },
  };
}
