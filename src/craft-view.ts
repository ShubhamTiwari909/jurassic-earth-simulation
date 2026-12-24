// What planes and boats leave behind: wakes on the water, and the rope under
// the transport helicopter.
import * as T from "three";
import { crafts } from "./craft";
import type { Car } from "./heat";
import { sea } from "./hoods";

const { min, max, abs } = Math;
// A widening strip of foam, brightest at its edges and close to the boat.
function foam(clock: { value: number }) {
  return new T.ShaderMaterial({
    uniforms: { t: clock, power: { value: 0 }, light: { value: 1 } },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexShader: `varying vec2 at;void main(){at=uv;vec3 p=position;
p.x*=.35+1.3*(1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 at;uniform float t,power,light;
float grain(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float wave(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);}
void main(){float side=abs(at.x-.5)*2.,old=1.-at.y;
float n=wave(vec2(at.x*9.,at.y*22.+t*9.))*.6+wave(vec2(at.x*23.,at.y*60.+t*17.))*.4;
float edge=smoothstep(.55,.9,side)*smoothstep(1.,.93,side),churn=smoothstep(.5,.0,side)*smoothstep(.7,.0,old);
float a=(edge*.8+churn)*smoothstep(.28,.75,n+.25*(1.-old))*smoothstep(1.,.25,old)*power;
gl_FragColor=vec4(vec3(.9,.96,.95)*light,a);
#include <colorspace_fragment>
}`,
  });
}
export function trails(scene: T.Scene) {
  const clock = { value: 0 },
    shape = new T.PlaneGeometry(1, 1, 1, 8).rotateX(-Math.PI / 2),
    wakes = Array.from({ length: 6 }, () => {
      const m = new T.Mesh(shape, foam(clock));
      m.visible = false;
      m.frustumCulled = false;
      scene.add(m);
      return m;
    }),
    rope = new T.Mesh(
      new T.CylinderGeometry(0.035, 0.035, 1, 6).translate(0, -0.5, 0),
      new T.MeshStandardMaterial({ color: 0x24282a, roughness: 0.8 }),
    ),
    down = new T.Vector3(0, -1, 0),
    way = new T.Vector3();
  rope.visible = false;
  scene.add(rope);
  return {
    draw(cars: Car[], t: number, dark: number) {
      clock.value = t;
      const boats = cars.filter(
        (c) => c.kind === "boat" && !c.dead && !c.hung && abs(c.v.speed) > 2,
      );
      wakes.forEach((m, i) => {
        const c = boats[i];
        m.visible = !!c;
        if (!c) return;
        const { w, d } = crafts[c.craft!],
          v = Math.hypot(c.vx, c.vz),
          long = 5 + v * 0.95,
          // The wake follows the way of the boat, not its bow.
          yaw = v > 1 ? Math.atan2(-c.vx, -c.vz) : c.yaw;
        m.position.set(
          c.x + Math.sin(yaw) * (long / 2 + d * 0.18),
          sea + 0.1,
          c.z + Math.cos(yaw) * (long / 2 + d * 0.18),
        );
        m.rotation.y = yaw;
        m.scale.set(w * 2.1, 1, long);
        m.material.uniforms.power.value = min(1, max(0, (v - 1.5) / 12));
        m.material.uniforms.light.value = 1 - 0.72 * dark;
      });
      const c = cars.find((c) => c.load);
      rope.visible = !!c;
      if (!c) return;
      const q = c.load!;
      rope.position.set(c.x, c.y + 0.6, c.z);
      way.set(q.x - c.x, q.y + 1.4 - c.y - 0.6, q.z - c.z);
      rope.scale.set(1, way.length(), 1);
      rope.quaternion.setFromUnitVectors(down, way.normalize());
    },
    dispose() {
      shape.dispose();
      for (const m of wakes) m.material.dispose();
      rope.geometry.dispose();
      rope.material.dispose();
    },
  };
}
