import { snapShadow } from "./shade";
import { frost } from "./geo";
import { celestial, skyObjects } from "./celestial";
import { radiance } from "./lighting";
import { forecast } from "./weather";
import { destinations } from "./downtown";
import { places, front } from "./places";
import { venues, floorCount } from "./venues";
import * as T from "three";
import { distantShadow } from "./shade";
import type { Id } from "./types";
import { ventDistance, hash, height, noise, ramp } from "./geo";

// A seamless cloud field. Generate once per sky, with mipmaps down to the horizon.
export function clouds() {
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
uniform float time, day, storm, moonlight;
uniform sampler2D field;
uniform bool volume;
// Sample a 3D density field inside the cloud layer. The envelope tapers at both boundaries.
float density(vec2 q,float h){
 float base=textureLod(field,q,0.).r;
 float billow=textureLod(field,q*3.1+vec2(h*.13,-h*.09)+time*.001,0.).r;
 float edge=4.*h*(1.-h);
 return smoothstep(.50,.69,base*.73+billow*.27+.21*storm-.19*(1.-edge))*edge;
}
${celestial}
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
  c+=(1.-day)*vec3(.68,.82,1.)*(spark*.7+.24*pow(moon,360.)+moonlight*smoothstep(.99981,.99986,moon));
  ${skyObjects}
  // Parallax from the observer beneath a drifting cloud deck.
  vec2 uv=.24*d.xz/(elevation+.06)+cameraPosition.xz*.00045+vec2(time*.0012,0.);
  float vapor=texture2D(field,uv).r*.78+texture2D(field,uv*2.41+time*.0009).r*.22;
  float shade=texture2D(field,uv+sunDir.xz*.016).r;
  vec3 cloud=mix(haze*.77,vec3(.99,1.,1.08)*day+.025,clamp(.54+4.*(vapor-shade),0.,1.));
  cloud+=radiance*pow(shine,14.)*.81;
  // Low, darker rain clouds move across the prevailing wind.
  float scud=texture2D(field,uv*1.53+vec2(-time*.003,time*.001)).r;
  // Erode the sunlit edge with higher frequency cloud detail.
  float wisps=texture2D(field,uv*6.5+vec2(time*.0017,0.)).r;
  float backlight=smoothstep(.4,.61,vapor)*(1.-smoothstep(.61,.76,vapor));
  cloud+=radiance*pow(shine,7.)*backlight*(.45+.35*wisps)*(1.-storm);
  float thickness=(wisps-.5)*.105+vapor+storm*(.13+.34*scud);
  cloud=mix(cloud,haze*(1.05-.64*scud),storm);
  float horizon=smoothstep(.015,.19,elevation);
  if(volume && elevation>.015){
    vec3 scatter=vec3(0.);
    float transmission=1.;
    float path=1./(elevation+.2);
    for(int i=0;i<10;i++){
      float h=(float(i)+.5)*.1;
      vec2 q=uv+d.xz*(h-.5)*.074*path;
      float rho=density(q,h);
      if(rho<.002)continue;
      float blocked=density(q+.024*sunDir.xz,min(1.,h+.24*max(sunDir.y,0.)));
      float opacity=1.-exp(-rho*.68*path);
      vec3 lit=cloud*(.64+.43*h)+radiance*(.24+.48*pow(shine,6.))*exp(-blocked*2.4);
      scatter+=transmission*opacity*lit;
      transmission*=1.-opacity;
      if(transmission<.018)break;
    }
    c=mix(c,c*transmission+scatter,horizon);
  }else c=mix(c,cloud,smoothstep(.49,.68,thickness)*horizon);
  // Thin high clouds catch light long after the sun reaches the horizon.
  float cirrus=smoothstep(.56,.77,texture2D(field,uv*vec2(1.6,5.)+time*.002).r);
  c+=cirrus*horizon*radiance*.23*(1.-smoothstep(.5,.65,thickness));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Streaks share a single draw call. Wrap their centers around the visitor,
// fading near the boundary so nearby rain stays fixed in world space.
export function rainfall(
  city: boolean,
  time: { value: number },
  day: { value: number },
) {
  const geometry = new T.BufferGeometry();
  const drops = new Float32Array(3200 * 6);
  for (let i = 0; i < drops.length; i += 6)
    for (let j = 0; j < 3; j++)
      drops[i + j] = drops[i + j + 3] = hash(i, j) * 28;
  geometry.setAttribute("position", new T.BufferAttribute(drops, 3));
  const material = new T.ShaderMaterial({
    uniforms: { time, day, gustPower: { value: 0 }, rain: { value: 0 } },
    defines: city ? { CITY: 1 } : {},
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time,rain,gustPower;
      varying float alpha;
      void main(){
        float tail=float(gl_VertexID % 2);
        float gust=(.7+gustPower*2.8)*sin(.43*time+position.z*.1);
        vec3 velocity=vec3(1.5,-7.-position.z*.11,.54);
        vec3 center=position+time*velocity+vec3(gust,0.,0.);
        vec3 offset=mod(center-cameraPosition+14.,28.)-14.;
        alpha=rain*(.24-.17*tail)*(1.-smoothstep(6.,14.,length(offset)))*smoothstep(.5,2.,length(offset));
        #ifdef CITY
          // Exclude the interior of the glasshouse.
          vec3 world=cameraPosition+offset;
          if(abs(world.z)<22. && length(vec2(world.x,max(0.,world.y-3.)))<15.) alpha=0.;
          ${venues.map((v) => `if(all(lessThan(abs(world.xz-vec2(${v.x}.,${v.z}.)),vec2(11.,10.))) && world.y<${(floorCount(v) * 5.1).toFixed(1)}) alpha=0.;`).join("\n")}
          ${Object.values(destinations)
            .map(
              ([x, z]) =>
                `if(all(lessThan(abs(world.xz-vec2(${x}.,${z - 17}.)),vec2(11.,10.5)))&&world.y<4.7)alpha=0.;`,
            )
            .join("\n")}
          ${places
            .map(
              (p) =>
                // The brackets keep “x--50.” out of the shader.
                `if(abs(world.x-(${p.x.toFixed(1)}))<${p.half.toFixed(1)}&&abs(world.z-(${(p.z + (front - p.back) / 2).toFixed(1)}))<${((front + p.back) / 2).toFixed(1)}&&world.y<${p.tall.toFixed(1)})alpha=0.;`,
            )
            .join("\n")}
          if(abs(world.x-33.)<13. && abs(world.z+33.)<11. && world.y<8.) alpha=0.;
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+offset-tail*(velocity+vec3(4.*gustPower,0.,0.))*.021,1.);
      }`,
    fragmentShader: `
      varying float alpha;
      uniform float day;
      void main(){
        gl_FragColor=vec4(vec3(.63,.79,.95)*(.24+.76*day),alpha);
        #include <colorspace_fragment>
      }`,
  });
  const shower = new T.LineSegments(geometry, material);
  shower.frustumCulled = false;
  shower.visible = false;
  return shower;
}

// Other modes bring their own clock, weather and haze.
export type Mood = {
  weather: ReturnType<typeof forecast>;
  clock: number;
  // Night of the blood moon, 0 to 1.
  blood: number;
};
export function sky(
  scene: T.Scene,
  id: Id,
  arena?: { haze: number; fog: number },
) {
  const forest = id === "earth";
  let probe: T.DataTexture | undefined;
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
  shadow.normalBias = 0.023;
  shadow.radius = 2;

  const texture = clouds();
  const u = {
    volume: { value: false },
    field: { value: texture },
    sunDir: { value: new T.Vector3() },
    time: { value: 0 },
    day: { value: 1 },
    storm: { value: 0 },
    moonlight: { value: arena ? 0 : 1 },
    haze: { value: fog.color },
    zenith: { value: new T.Color() },
    radiance: { value: new T.Color() },
  };
  const dome = new T.Mesh(
    new T.SphereGeometry(2000, 32, 16),
    new T.ShaderMaterial({
      uniforms: u,
      defines: forest || arena ? {} : { CITY: 1 },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*ray,1.)).xyww;
      }`,
      fragmentShader: skyFragment,
    }),
  );
  scene.userData.cloudVolume = u.volume;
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
      uniforms: { time: u.time, day: u.day, snow: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float time,snow;
      varying float alpha;
      void main(){
        vec3 world=position+vec3(time*.29,.33*sin(time+position.y)-time*(.07+snow),.47*cos(time*.46+position.x));
        vec3 offset=mod(world-cameraPosition+12.,24.)-12.;
        vec4 mv=viewMatrix*vec4(cameraPosition+offset,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((10.+snow*20.)/max(.1,-mv.z),1.,6.);
        alpha=.58*(1.-smoothstep(3.,11.,length(offset)))*smoothstep(.3,1.,-mv.z);
      }`,
      fragmentShader: `
      varying float alpha;
      uniform float day,snow;
      void main(){
        gl_FragColor=vec4(mix(mix(vec3(.62,1.,.68),vec3(1.,.91,.59),day),vec3(1.),snow),alpha*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));
        #include <colorspace_fragment>
      }`,
    }),
  );
  particles.frustumCulled = false;
  const shower = rainfall(!forest && !arena, u.time, u.day);
  shower.name = "rain";
  scene.add(dome, hemi, sun, sun.target, particles, shower);
  // Added after the sun: the shader expects the wide map second.
  const wide = distantShadow(scene);
  const overcast = new T.Color(0x99aabb);
  const stormSky = new T.Color(0x687c96);
  const twilight = new T.Color(0xe5b69a);
  const skylight = hemi.color.clone();

  const noon = new T.Color(0xfff1d6),
    sunset = new T.Color(0xff9555),
    night = new T.Color(0xb5d3ff),
    nightHaze = new T.Color(0x435e80);
  const haze = new T.Color(arena?.haze ?? (forest ? 0xc7dfdb : 0xc3def2));
  const blood = new T.Color(0x7c1420),
    clot = new T.Color(0x2c0710);
  const dusk = new T.Color(0xf3a889);
  const blue = new T.Color(forest ? 0x438cc4 : 0x307bbe);
  let weather = forecast(id, 0, 0, 0);
  function update(
    seconds: number,
    x: number,
    z: number,
    low = false,
    reduced = false,
    mood?: Mood,
  ) {
    const phase = Math.PI * (seconds / 600 + 1 / 6);
    const dir = u.sunDir.value.set(
      Math.cos(phase) * 0.6,
      Math.sin(phase),
      -Math.cos(phase) * 0.8,
    );
    const day = ramp(-0.22, 0.22, dir.y);
    const warmth = ramp(0.35, 0.02, dir.y);
    // One shower window per half-day, with seeded shifts in timing and
    // strength. Absolute world time makes the weather resume after a save.
    weather = mood?.weather ?? forecast(id, seconds, x, z);
    const { rain, storm, gust, mist } = weather;
    const flash = reduced ? 0 : weather.flash;
    shower.material.uniforms.gustPower.value = gust;
    const snow = forest ? frost(x, z) : 0;
    particles.material.uniforms.snow.value = snow;
    shower.visible = rain > 0.001 && snow < 0.5;
    shower.material.uniforms.rain.value = rain;
    particles.visible = storm < 0.8 || snow > 0.4;
    u.storm.value = storm;
    u.day.value = day;
    u.time.value = mood?.clock ?? seconds;
    fog.color
      .copy(haze)
      .lerp(skylight, snow * 0.65)
      .lerp(dusk, warmth)
      .lerp(overcast, storm)
      .multiplyScalar(day)
      .addScalar(0.014)
      .lerp(nightHaze, 1 - day);
    const valleyMist = forest
      ? ramp(24, 0, height(id, x, z)) * ramp(0.55, 0.06, Math.abs(dir.y))
      : 0;
    fog.density =
      (forest ? 0.004 : 0.0026) *
      (1 + storm * 0.85 + rain * 0.95 + valleyMist * 0.7);
    u.zenith.value
      .set(0x12284a)
      .lerp(blue, day)
      .lerp(stormSky, storm * day);
    sun.color.copy(noon).lerp(sunset, warmth);
    u.radiance.value.copy(sun.color).multiplyScalar(day);
    sun.color.lerp(night, 1 - day);
    // Fade the direct beam while the light source crosses the horizon.
    const beam = ramp(0, 0.12, Math.abs(dir.y)) * (1 - 0.94 * storm);
    sun.intensity =
      (0.35 + 0.55 * (1 - day) + 3.05 * ramp(-0.04, 0.55, dir.y)) * beam;
    u.radiance.value.multiplyScalar(1 - storm * 0.96);
    hemi.color
      .copy(skylight)
      .lerp(twilight, warmth * 0.54)
      .lerp(night, 1 - day)
      .lerp(overcast, storm * 0.38);
    scene.environment = low ? null : (probe ??= radiance(!forest));
    scene.environmentIntensity =
      0.065 + 0.16 * (1 - day) + day * (0.42 - 0.21 * storm);
    hemi.intensity =
      0.43 +
      ((low ? 1.12 : 0.89) + (forest ? 0.31 : 0)) * (1 - day) +
      (low ? 1.45 : 1.16) * day;
    fog.density *= 1 + 0.19 * warmth + mist * 1.6;
    if (forest) fog.density *= 1 - 0.93 * ramp(3100, 2150, ventDistance(x, z));
    fog.color.addScalar(0.21 * flash);
    u.zenith.value.addScalar(0.45 * flash);
    hemi.intensity += flash * 1.7;
    hemi.groundColor
      .set(forest ? 0x8c8864 : 0xb6a193)
      .lerp(night, 0.66 * (1 - day));

    if (arena) fog.density = arena.fog + mist * 0.003 + rain * 0.005;
    if (mood?.blood) {
      fog.color.lerp(blood, mood.blood * 0.9);
      u.zenith.value.lerp(clot, mood.blood * 0.9);
      sun.color.lerp(blood, mood.blood * 0.6);
      hemi.color.lerp(blood, mood.blood * 0.5);
    }
    // Keep nearby terrain inside the shadow volume in the highlands.
    const unit = 70 / shadow.mapSize.x;
    snapShadow(
      sun.target.position.set(
        x,
        // A mode with hills of its own says how high they are.
        height(id, x, z) + (scene.userData.floor ?? 0),
        z,
      ),
      dir,
      unit,
    );
    scene.userData.sunDirection = dir;
    scene.userData.sunStrength = beam * day * (1 - storm);
    shadow.normalBias = 0.018 + 0.024 * (1 - Math.abs(dir.y));
    sun.position
      .copy(sun.target.position)
      .addScaledVector(dir, dir.y < 0 ? -130 : 130);
    wide.update(sun.target.position, dir, low);
  }
  return {
    update,
    // Closes out daylight underground. 1 is fully dark.
    dim(k: number) {
      sun.intensity *= 1 - k;
      hemi.intensity += (0.13 - hemi.intensity) * k;
      scene.environmentIntensity *= 1 - 0.92 * k;
      fog.color.multiplyScalar(1 - 0.97 * k);
      fog.density += (0.02 - fog.density) * k;
      if (k > 0.5) shower.visible = particles.visible = false;
    },
    // Direction towards the sun, below the horizon at night.
    sun: u.sunDir.value,
    get day() {
      return u.day.value;
    },
    get weather() {
      return weather;
    },
    get rain() {
      return shower.material.uniforms.rain.value as number;
    },
    dispose() {
      delete scene.userData.cloudVolume;
      scene.remove(dome, hemi, sun, sun.target, particles, shower);
      shower.material.dispose();
      shower.geometry.dispose();
      if (scene.fog === fog) scene.fog = null;
      scene.environment = null;
      probe?.dispose();
      texture.dispose();
      dome.geometry.dispose();
      dome.material.dispose();
      particles.geometry.dispose();
      particles.material.dispose();
      sun.dispose();
      wide.dispose();
      hemi.dispose();
    },
  };
}
