import * as T from "three";
import "./shade";

// `base` is the height of the ground below it, for places with hills.
export type Lamp = {
  x: number;
  y: number;
  z: number;
  power?: number;
  base?: number;
};
export type Beam = {
  x: number;
  z: number;
  yaw: number;
  w?: number;
  d: number;
  y?: number;
  tilt?: number;
};
const near = 6;
// Lamps and headlights after dark. Every one paints a pool of light on the
// ground. The closest also light walls, people and vehicles.
export function nightLights(scene: T.Scene) {
  const bulbs = Array.from({ length: near }, () => {
    const l = new T.PointLight(0xffd9a0, 0, 24, 1.7);
    scene.add(l);
    return l;
  });
  const heads = Array.from({ length: 2 }, () => {
    const l = new T.SpotLight(0xfff0d8, 0, 62, 0.5, 0.7, 1.25);
    scene.add(l, l.target);
    return l;
  });
  const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const paint = (code: string) =>
    new T.ShaderMaterial({
      uniforms: { power: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      vertexShader: `varying vec2 at;varying float far,own;
void main(){at=uv*2.-1.;own=instanceColor.r;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
far=length(p.xyz);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 at;varying float far,own;uniform float power;
void main(){float a=0.;${code}
#ifdef TONE_MAPPING
// Drawn straight to the canvas, light adds up brighter than through bloom.
a*=.6;
#endif
gl_FragColor=vec4(vec3(1.,.8,.52)*a*own*power*exp(-far*.006),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    });
  const pools = new T.InstancedMesh(
      flat,
      paint("float d=length(at);a=.34*pow(max(0.,1.-d),2.2);"),
      96,
    ),
    beams = new T.InstancedMesh(
      flat,
      paint(
        `float s=(1.+at.y)*.5,w=.12+.88*s;
a=.42*smoothstep(1.,.15,abs(at.x)/w)*smoothstep(0.,.1,s)*pow(max(0.,1.-s),1.4);`,
      ),
      32,
    );
  const o = new T.Object3D(),
    tint = new T.Color(1, 1, 1);
  for (let i = 0; i < 96; i++) pools.setColorAt(i, tint);
  for (let i = 0; i < 32; i++) beams.setColorAt(i, tint);
  for (const m of [pools, beams]) {
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = 1;
    scene.add(m);
  }
  let list: Lamp[] | undefined;
  return {
    update(
      dark: number,
      x: number,
      z: number,
      lamps: Lamp[],
      cars: Beam[],
      low: boolean,
    ) {
      for (const l of [...bulbs, ...heads]) {
        l.visible = !low;
        l.intensity = 0;
      }
      pools.visible = beams.visible = dark > 0.02;
      if (dark <= 0.02) return;
      pools.material.uniforms.power.value = dark * (low ? 2.5 : 2.4);
      beams.material.uniforms.power.value = dark * (low ? 2.3 : 2.6);
      if (lamps !== list) {
        list = lamps;
        pools.count = 0;
        for (const a of lamps.slice(0, 96)) {
          o.position.set(a.x, (a.base ?? 0) + 0.075, a.z);
          o.rotation.set(0, 0, 0);
          const r = 3.6 * (a.y - (a.base ?? 0));
          o.scale.set(r, 1, r);
          o.updateMatrix();
          pools.setColorAt(pools.count, tint.setScalar(a.power ?? 1));
          pools.setMatrixAt(pools.count++, o.matrix);
        }
        pools.instanceMatrix.needsUpdate = true;
        if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
      }
      beams.count = 0;
      for (const c of cars.slice(0, 32)) {
        const s = Math.sin(c.yaw),
          k = Math.cos(c.yaw),
          reach = c.d / 2 + 15;
        const rise = Math.tan(c.tilt ?? 0) * reach;
        o.position.set(
          c.x - s * reach,
          (c.y ?? 0) + rise + (c.y ? 0.22 : 0.085),
          c.z - k * reach,
        );
        o.rotation.set(c.tilt ?? 0, c.yaw, 0, "YXZ");
        o.scale.set(13, 1, 30);
        o.updateMatrix();
        beams.setMatrixAt(beams.count++, o.matrix);
      }
      beams.instanceMatrix.needsUpdate = true;
      if (low) return;
      const order = lamps
        .map((a) => ({ a, d: Math.hypot(a.x - x, a.z - z) }))
        .sort((a, b) => a.d - b.d);
      // Fade towards the first lamp left out, so none switches abruptly.
      const edge = Math.min(75, order[near]?.d ?? 75);
      bulbs.forEach((l, i) => {
        const q = order[i];
        if (!q || q.d >= edge) return;
        l.position.set(q.a.x, q.a.y - 0.1, q.a.z);
        l.intensity =
          25 * (q.a.power ?? 1) * dark * Math.min(1, (edge - q.d) / 9);
      });
      heads.forEach((l, i) => {
        const c = cars[i];
        if (!c) return;
        const s = Math.sin(c.yaw),
          k = Math.cos(c.yaw),
          r = c.d / 2 + 0.1,
          d = Math.hypot(c.x - x, c.z - z);
        const y = c.y ?? 0,
          up = Math.tan(c.tilt ?? 0);
        l.position.set(c.x - s * r, y + 0.85 + up * r, c.z - k * r);
        l.target.position.set(
          c.x - s * (r + 14),
          y + 0.1 + up * (r + 14),
          c.z - k * (r + 14),
        );
        l.target.updateMatrixWorld();
        l.intensity = 330 * dark * Math.min(1, Math.max(0, (60 - d) / 15));
      });
    },
    dispose() {
      for (const l of [...bulbs, ...heads]) {
        l.removeFromParent();
        l.dispose();
      }
      heads.forEach((l) => l.target.removeFromParent());
      for (const m of [pools, beams]) {
        m.removeFromParent();
        m.material.dispose();
        m.dispose();
      }
      flat.dispose();
    },
  };
}
