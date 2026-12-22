import { activity } from "./eruption";
import { clouds } from "./sky";
import * as T from "three";
import { hash, ramp, caldera } from "./geo";

// The same surface used for walking carries the molten channels, even across tile seams.
export function lava(
  material: T.MeshStandardMaterial,
  time: { value: number },
) {
  const surge = { value: 0 };
  material.onBeforeCompile = (s) => {
    s.uniforms.lavaTime = time;
    s.uniforms.surge = surge;
    s.vertexShader =
      "varying vec2 vent;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 vent=((modelMatrix*vec4(position,1.)).xz-vec2(${caldera.x}.0,${caldera.z}.0))/${caldera.scale}.0;`,
      );
    s.fragmentShader =
      `varying vec2 vent;uniform float lavaTime,surge;
 float ember(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec4 h=fract(sin(vec4(dot(i,vec2(41.3,89.1)),dot(i+vec2(1.,0.),vec2(41.3,89.1)),
 dot(i+vec2(0.,1.),vec2(41.3,89.1)),dot(i+1.,vec2(41.3,89.1))))*4375.5);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
` +
      s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
 float radius=length(vent);
 if(radius<148.){
 float angle=atan(vent.x,vent.y+.0001);
 float phase=angle*5.+.43*sin(.14*radius+angle*3.)+.21*sin(radius*.41);
 float edge=abs(sin(phase))*radius*.2;
 float pulse=.5+.5*sin(.62*radius-lavaTime*3.+sin(radius*1.5)+angle*4.);
 float extent=86.+32.*cos(angle*3.)+7.*sin(angle*8.)+22.*surge;
 float stream=(1.-smoothstep(extent-16.,extent,radius));
 float core=(1.-smoothstep(.45+1.4*surge,2.4+1.4*surge,edge))*stream;
 float melt=max(core,1.-smoothstep(10.,14.,radius));
 float heat=exp(-edge*.24)*stream;
 // Cooled crust hides most of the glow. It escapes along the cracks.
 float skin=ember(vent*2.6)*.6+ember(vent*7.1+3.)*.4;
 heat*=.1+1.5*(1.-smoothstep(.015,.15,abs(skin-.5)));
 float dry=max(1.-smoothstep(.75,1.2,abs(radius-14.)),step(14.,vent.x)*(1.-smoothstep(.7,1.2,abs(vent.y))));
 totalEmissiveRadiance+=(1.-dry)*(heat*(1.+surge)*vec3(.55,.028,.002)+melt*vec3(3.8,.18+.79*pulse,.016+.07*pulse));
 }`,
      );
  };
  return surge;
}

export function eruption(scene: T.Scene) {
  const plume = new T.Group();
  plume.position.set(caldera.x, caldera.rim - 62, caldera.z);
  plume.scale.setScalar(caldera.scale);
  scene.add(plume);
  const ashCount = 46,
    count = 150;
  const coords = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const shape = new T.BufferAttribute(new Float32Array(count * 2), 2);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", coords);
  geometry.setAttribute("shape", shape);
  const field = clouds(),
    scale = { value: 340 };
  const material = new T.ShaderMaterial({
    uniforms: { field: { value: field }, scale },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float scale;attribute vec2 shape;varying vec2 info;
 void main(){info=shape;vec4 q=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*q;gl_PointSize=clamp(scale*shape.x/max(1.,-q.z),1.,190.);}`,
    fragmentShader: `uniform sampler2D field;varying vec2 info;
 void main(){
 vec2 xy=gl_PointCoord*2.-1.;float r=length(xy);
 float a=1.-smoothstep(.13,1.,r);
 if(info.y<0.)gl_FragColor=vec4(4.,1.45-r,.13,a*-info.y);
 else{
 vec2 uv=xy*.23+vec2(1.4,-2.1)*info.y;
 float grit=texture2D(field,uv).r*.72+texture2D(field,uv*3.7).r*.28;
 a=(1.-smoothstep(.3,1.,r+.78*(.51-grit)))*smoothstep(.18,.5,grit);
 vec3 smoke=mix(vec3(.072,.061,.063),vec3(.16,.145,.15),info.y-.2*xy.y);
 smoke*=.3+1.6*grit;
 smoke+=vec3(.92,.11,.01)*exp(-info.y*18.);
 gl_FragColor=vec4(smoke,a*.55*(1.-smoothstep(.56,1.,info.y)));
 }
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const cloud = new T.Points(geometry, material);
  cloud.frustumCulled = false;
  const viewport = new T.Vector2();
  cloud.onBeforeRender = (renderer, scene, camera) => {
    scale.value =
      0.5 *
      caldera.scale *
      renderer.getDrawingBufferSize(viewport).y *
      camera.projectionMatrix.elements[5];
  };
  plume.add(cloud);
  return {
    update(t: number, x: number, z: number) {
      const distance = Math.hypot(x - caldera.x, z - caldera.z);
      plume.visible = distance < 3000;
      if (!plume.visible) return;
      const fade = ramp(3000, 2090, distance);

      for (let i = 0; i < count; i++) {
        const angle = hash(i, 1) * Math.PI * 2;
        if (i < ashCount) {
          const u = (i / ashCount + t / 12) % 1,
            r = (5 + 16 * u) * hash(i, 3),
            power = activity(t - u * 12).power;
          coords.setXYZ(
            i,
            Math.cos(angle) * r + u * u * 39 + 3 * Math.sin(9 * u + t * 0.3),
            u * 114 * (1 + 0.34 * power),
            Math.sin(angle) * r,
          );
          shape.setXY(i, (15 + u * 38) * (1 + power * 0.9) * fade, u);
        } else {
          const age = (t + hash(i, 2) * 8) % 8;
          const burst = activity(t - age).power;
          const vy = 8 + hash(i, 5) * 6 + burst * (16 + 9 * hash(i, 7)),
            r = age * (1 + hash(i, 6) * (2 + 7 * burst));
          const h = vy * age - 4.905 * age * age;
          coords.setXYZ(i, r * Math.cos(angle), h, r * Math.sin(angle));
          shape.setXY(
            i,
            (1.1 + 2 * hash(i, 9)) * fade * (0.6 + burst),
            -Math.max(0.0001, ramp(-8, 4, h)),
          );
        }
      }
      coords.needsUpdate = shape.needsUpdate = true;
    },
    dispose() {
      plume.removeFromParent();
      geometry.dispose();
      field.dispose();
      material.dispose();
    },
  };
}
