import * as T from "three";
import type { Id } from "./types";
import { hash, height, noise, ramp } from "./geo";

// A seamless cloud field. Generate once per sky, with mipmaps down to the horizon.
function clouds() {
  const n = 256;
  const field = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let value = 0;
      for (let period = 8; period <= 256; period *= 2) {
        value +=
          noise((i * period) / n, (j * period) / n, period) * (4 / period);
      }
      field[i + j * n] = Math.round(255 * value);
    }
  const texture = new T.DataTexture(field, n, n, T.RedFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const skyFragment = `
varying vec3 ray;
uniform vec3 sunDir, haze, zenith, radiance;
uniform float time, day;
uniform sampler2D field;
void main() {
  vec3 d=normalize(ray);
  float elevation=max(0.,d.y);
  vec3 c=mix(haze,zenith,1.-exp(-elevation*4.));
  float shine=max(0.,dot(d,sunDir));
  c+=radiance*(.33*pow(shine,8.)+1.35*pow(shine,210.)+10.*smoothstep(.99989,.99994,shine));
  // A faint star field and a moon following the opposite arc.
  vec2 p=d.xz/(1.+elevation);
  vec2 star=p*490.;
  float seed=fract(sin(dot(floor(star),vec2(5.72,66.41)))*1593.321);
  float spark=step(.997,seed)*(1.-smoothstep(.02,.24,length(fract(star)-.5)));
  float moon=max(0.,dot(d,-sunDir));
  c+=(1.-day)*vec3(.68,.82,1.)*(spark*.7+.24*pow(moon,360.)+smoothstep(.99981,.99986,moon));
  vec2 uv=.24*d.xz/(elevation+.06)+vec2(time*.0012,0.);
  float vapor=texture2D(field,uv).r*.78+texture2D(field,uv*2.41+time*.0009).r*.22;
  float shade=texture2D(field,uv+sunDir.xz*.016).r;
  vec3 cloud=mix(haze*.77,vec3(.99,1.,1.08)*day+.025,clamp(.54+4.*(vapor-shade),0.,1.));
  cloud+=radiance*pow(shine,14.)*.81;
  c=mix(c,cloud,smoothstep(.49,.68,vapor)*smoothstep(.03,.21,elevation));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function sky(scene: T.Scene, id: Id) {
  const forest = id === "earth";
  const fog = new T.FogExp2(0xb9d8da, forest ? 0.004 : 0.0026);
  scene.fog = fog;
  const hemi = new T.HemisphereLight(0xd5ebff, forest ? 0x8c8864 : 0xacb6c4);
  const sun = new T.DirectionalLight();
  sun.castShadow = true;
  const shadow = sun.shadow;
  shadow.mapSize.set(1536, 1536);
  Object.assign(shadow.camera, {
    left: -35,
    right: 35,
    top: 35,
    bottom: -35,
    near: 1,
    far: 250,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.00018;
  shadow.normalBias = 0.038;

  const texture = clouds();
  const u = {
    field: { value: texture },
    sunDir: { value: new T.Vector3() },
    time: { value: 0 },
    day: { value: 1 },
    haze: { value: fog.color },
    zenith: { value: new T.Color() },
    radiance: { value: new T.Color() },
  };
  const dome = new T.Mesh(
    new T.SphereGeometry(2000, 32, 16),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
      }`,
      fragmentShader: skyFragment,
    }),
  );
  dome.frustumCulled = false;
  // Draw after opaque surfaces so occluded fragments skip the sky shader.
  dome.renderOrder = 999;

  const pollen = new T.BufferGeometry();
  const coordinates = new Float32Array((forest ? 410 : 120) * 3);
  for (let i = 0; i < coordinates.length; i++)
    coordinates[i] = hash(i, 51) * 24 - 12;
  pollen.setAttribute("position", new T.BufferAttribute(coordinates, 3));
  const particles = new T.Points(
    pollen,
    new T.ShaderMaterial({
      uniforms: { time: u.time, day: u.day },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float time;
      varying float alpha;
      void main(){
        vec3 world=position+vec3(time*.29,.33*sin(time+position.y)-time*.07,.47*cos(time*.46+position.x));
        vec3 offset=mod(world-cameraPosition+12.,24.)-12.;
        vec4 mv=viewMatrix*vec4(cameraPosition+offset,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(10./max(.1,-mv.z),1.,6.);
        alpha=.58*(1.-smoothstep(3.,11.,length(offset)))*smoothstep(.3,1.,-mv.z);
      }`,
      fragmentShader: `
      varying float alpha;
      uniform float day;
      void main(){
        gl_FragColor=vec4(mix(vec3(.62,1.,.68),vec3(1.,.91,.59),day),alpha*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));
        #include <colorspace_fragment>
      }`,
    }),
  );
  particles.frustumCulled = false;
  scene.add(dome, hemi, sun, sun.target, particles);

  const noon = new T.Color(0xfff1d6),
    sunset = new T.Color(0xff9555),
    night = new T.Color(0x95bcff);
  const haze = new T.Color(forest ? 0xc7dfdb : 0xc3def2);
  const dusk = new T.Color(0xf3a889);
  const blue = new T.Color(forest ? 0x438cc4 : 0x307bbe);
  function update(seconds: number, x: number, z: number) {
    const phase = Math.PI * (seconds / 600 + 1 / 6);
    const dir = u.sunDir.value.set(
      Math.cos(phase) * 0.6,
      Math.sin(phase),
      -Math.cos(phase) * 0.8,
    );
    const day = ramp(-0.22, 0.22, dir.y);
    const warmth = ramp(0.35, 0.02, dir.y);
    u.day.value = day;
    u.time.value = seconds;
    fog.color
      .copy(haze)
      .lerp(dusk, warmth)
      .multiplyScalar(day)
      .addScalar(0.014);
    u.zenith.value.set(0x07162f).lerp(blue, day);
    sun.color.copy(noon).lerp(sunset, warmth);
    u.radiance.value.copy(sun.color).multiplyScalar(day);
    sun.color.lerp(night, 1 - day);
    sun.intensity = 0.35 + 3.05 * ramp(-0.04, 0.55, dir.y);
    hemi.intensity = 0.43 + 1.45 * day;
    // Keep nearby terrain inside the shadow volume in the highlands.
    sun.target.position.set(x, height(id, x, z), z);
    sun.position
      .copy(sun.target.position)
      .addScaledVector(dir, dir.y < 0 ? -130 : 130);
  }
  return {
    update,
    dispose() {
      scene.remove(dome, hemi, sun, sun.target, particles);
      if (scene.fog === fog) scene.fog = null;
      texture.dispose();
      dome.geometry.dispose();
      dome.material.dispose();
      particles.geometry.dispose();
      particles.material.dispose();
      sun.dispose();
      hemi.dispose();
    },
  };
}
