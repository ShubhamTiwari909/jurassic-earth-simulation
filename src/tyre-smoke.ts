import * as T from "three";
import { models } from "./driving";

// One bounded batch per active driving scene. Each plume stays in world space.
export function tyreSmoke(scene: T.Scene) {
  const count = 128;
  const geo = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry();
  geo.setIndex(quad.index);
  geo.setAttribute("position", quad.attributes.position);
  const births = new T.InstancedBufferAttribute(
    new Float32Array(count * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  const intensity = new T.InstancedBufferAttribute(
    new Float32Array(count),
    1,
  ).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("birth", births);
  geo.setAttribute("strength", intensity);
  geo.instanceCount = count;
  const clock = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    depthWrite: false,
    vertexShader: `
 uniform float clock;
 attribute vec4 birth;
 attribute float strength;
 varying vec2 st;
 varying float alpha;
 void main(){
 float age=clamp(clock-birth.w,0.,1.);
 float seed=float(gl_InstanceID)*12.76;
 vec3 center=birth.xyz+vec3(sin(seed)*.61,.84+.36*cos(seed),cos(seed)*.41)*age;
 vec4 eye=modelViewMatrix*vec4(center,1.);
 eye.xy+=position.xy*(.85+age*2.65+sin(seed)*.12);
 st=position.xy*2.;
 alpha=strength*.285*(1.-age)*(1.-age)*smoothstep(.2,1.5,-eye.z);
 gl_Position=projectionMatrix*eye;
 }`,
    fragmentShader: `
 varying vec2 st;
 varying float alpha;
 void main(){
 vec2 q=st+vec2(.08*sin(9.*st.y+st.x*4.),.06*cos(st.x*10.));
 float r=length(q)+.052*sin(st.x*17.+st.y*5.)*cos(st.y*11.);
 gl_FragColor=vec4(.79,.83,.84,alpha*(1.-smoothstep(.12,1.,r)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let next = 0,
    last = -2,
    slot = 0;
  return {
    step(
      dt: number,
      p: { x: number; z: number; yaw: number },
      index?: number,
      skid = 0,
    ) {
      const time = (clock.value += dt);
      if (index !== undefined && index !== 4 && skid > 0.04 && time >= next) {
        const s = Math.sin(p.yaw),
          c = Math.cos(p.yaw),
          back = models[index].base / 2;
        for (const side of index === 2 || index === 3 ? [0] : [-1, 1]) {
          const offset = side * models[index].w * 0.46;
          births.setXYZW(
            slot,
            p.x + s * back + c * offset,
            0.19,
            p.z + c * back - s * offset,
            time,
          );
          intensity.setX(slot, skid);
          slot = (slot + 1) % count;
        }
        births.needsUpdate = intensity.needsUpdate = true;
        last = time;
        next = time + 0.015;
      }
      mesh.visible = time - last < 1;
    },
    get visible() {
      return mesh.visible;
    },
    dispose() {
      mesh.removeFromParent();
      geo.dispose();
      material.dispose();
    },
  };
}
