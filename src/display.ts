import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { mirror, mirrored } from "./mirror";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const screen = `varying vec2 at;
void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const shared = `varying vec2 at;
uniform sampler2D depth;
uniform vec4 lens;
float away(vec2 uv){
  float d=texture2D(depth,uv).r;
  return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
}`;
// Obscurance from the depth buffer alone, so every material takes part.
const occlusion = `${shared}
uniform vec2 texel,full;
vec3 place(vec2 uv){
  // Read exactly where the depth was measured, or flat ground gets stripes.
  uv=(floor(uv*full)+.5)/full;
  float z=away(uv);
  return vec3((uv*2.-1.)*lens.zw*z,-z);
}
void main(){
  vec3 p=place(at);
  if(-p.z>95.){gl_FragColor=vec4(1.);return;}
  vec3 l=p-place(at-vec2(texel.x,0.)),r=place(at+vec2(texel.x,0.))-p;
  vec3 b=p-place(at-vec2(0.,texel.y)),t=place(at+vec2(0.,texel.y))-p;
  vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
  const float R=1.1;
  float span=min(.16,R/(-p.z*lens.w*2.));
  float turn=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  float sum=0.;
  for(int i=0;i<12;i++){
    float f=(float(i)+.5)/12.,a=turn+float(i)*2.4;
    vec3 v=place(at+span*f*vec2(cos(a)*lens.w/lens.z,sin(a)))-p;
    float vv=dot(v,v),g=max(0.,R*R-vv);
    sum+=g*g*g*max(0.,(dot(v,n)-.015+.0016*p.z)/(vv+.02));
  }
  float open=max(0.,1.-sum*.52/(R*R*R*R*R*R));
  gl_FragColor=vec4(mix(open,1.,smoothstep(38.,95.,-p.z)));
}`;
const blend = `${shared}
uniform highp sampler2D picture;
uniform sampler2D shade;
uniform vec2 grain;uniform vec3 solar;
// Graphics cards leave some pixels without a valid value: a highlight that
// overflows the buffer, or a shader just past the edge of its shape. Bloom
// would spread one of them into black boxes, so mend them here. The test reads
// the bits because drivers may optimise comparisons with such values away.
bool sound(highp vec3 c){
  return all(notEqual(floatBitsToUint(c)&uvec3(0x7f800000u),uvec3(0x7f800000u)));
}
vec3 mended(){
  ivec2 p=ivec2(gl_FragCoord.xy),last=textureSize(picture,0)-1;
  highp vec3 c=texelFetch(picture,p,0).rgb;
  if(!sound(c)){
    float n=0.;
    highp vec3 sum=vec3(0.);
    for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){
      highp vec3 q=texelFetch(picture,clamp(p+ivec2(i,j),ivec2(0),last),0).rgb;
      if(sound(q)){sum+=min(q,vec3(32.));n++;}
    }
    c=n>0.?sum/n:vec3(0.);
  }
  // Already pure white on screen. More would only flare.
  return clamp(c,0.,32.);
}
void main(){
  vec3 c=mended();
  float z=away(at),sum=0.,weight=.0001;
  for(int i=0;i<4;i++)for(int j=0;j<4;j++){
    vec2 q=at+(vec2(i,j)-1.5)*grain;
    float w=max(.001,1.-abs(away(q)-z)*6./(1.+z*.2));
    sum+=w*texture2D(shade,q).r;weight+=w;
  }
  // Surfaces that shine keep their brightness.
  float open=mix(sum/weight,1.,smoothstep(1.,2.6,max(c.r,max(c.g,c.b))));
  vec3 lit=c*mix(vec3(.24,.245,.27),vec3(1.),open);
  // Sample the unobstructed sky towards the sun. Short rays stay behind nearby objects.
  if(solar.z>0.){
    vec2 delta=solar.xy-at;
    float scatter=0.;
    for(int i=1;i<=8;i++){
      vec2 ray=at+delta*(float(i)*.067);
      scatter+=smoothstep(.9997,1.,texture2D(depth,ray).r);
    }
    lit+=vec3(1.,.79,.53)*solar.z*scatter*.026*smoothstep(3.,32.,z)*(1.-smoothstep(.05,.73,length(delta)));
  }
  gl_FragColor=vec4(lit,1.);
}`;

export type Water = {
  level: number;
  power: number;
  materials: T.Material[];
};
// Draws a scene either straight to the canvas or through contact shading,
// bloom and tone mapping. Buffers follow the size of the canvas.
// Recover effects only after resolution has recovered fully.
export function display(
  renderer: T.WebGLRenderer,
  profile: () => ReturnType<typeof import("./quality").settings>,
) {
  const keep =
    new URLSearchParams(location.search).has("fixedQuality") ||
    new URLSearchParams(location.search).get("quality") === "high";
  let tired = false,
    cut = false;
  renderer.info.autoReset = false;
  const size = new T.Vector2(),
    current = new T.Vector2();
  let kit: ReturnType<typeof build> | undefined,
    pond: ReturnType<typeof mirror> | undefined;
  function build() {
    const picture = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      samples: 4,
      depthTexture: new T.DepthTexture(1, 1),
    });
    const shade = new T.WebGLRenderTarget(1, 1, {
      format: T.RedFormat,
      depthBuffer: false,
    });
    const mixed = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthBuffer: false,
    });
    const lens = { value: new T.Vector4() },
      depth = { value: picture.depthTexture },
      texel = { value: new T.Vector2() };
    const material = (fragmentShader: string, uniforms: object) =>
      new T.ShaderMaterial({
        vertexShader: screen,
        fragmentShader,
        uniforms: { lens, depth, ...uniforms },
        depthTest: false,
        depthWrite: false,
      });
    const solar = { value: new T.Vector3() };
    const first = new FullScreenQuad(
        material(occlusion, { texel, full: { value: current } }),
      ),
      second = new FullScreenQuad(
        material(blend, {
          picture: { value: picture.texture },
          shade: { value: shade.texture },
          grain: texel,
          solar,
        }),
      );
    const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.34, 0.62, 1.3);
    // Ease into the glow, or bright walls flicker as the light changes.
    (bloom.highPassUniforms as Record<string, T.IUniform>).smoothWidth.value =
      0.7;
    const output = new OutputPass();
    output.renderToScreen = true;
    return {
      picture,
      shade,
      mixed,
      lens: lens.value,
      solar: solar.value,
      texel: texel.value,
      first,
      second,
      bloom,
      output,
    };
  }
  function drop() {
    if (!kit) return;
    for (const t of [kit.picture, kit.shade, kit.mixed]) t.dispose();
    kit.picture.depthTexture!.dispose();
    for (const q of [kit.first, kit.second]) {
      (q.material as T.Material).dispose();
      q.dispose();
    }
    kit.bloom.dispose();
    kit.output.dispose();
    kit = undefined;
    current.set(0, 0);
  }
  return {
    render(
      scene: T.Scene,
      camera: T.PerspectiveCamera,
      low: boolean,
      scale: number,
      water?: Water,
      // A part of the canvas, in CSS pixels from the lower left corner.
      part?: { x: number; y: number; w: number; h: number },
    ) {
      renderer.setScissorTest(!!part);
      // The whole canvas again.
      if (cut && !part) {
        renderer.getSize(size);
        renderer.setViewport(0, 0, size.x, size.y);
      }
      cut = !!part;
      if (part) {
        renderer.setViewport(part.x, part.y, part.w, part.h);
        renderer.setScissor(part.x, part.y, part.w, part.h);
      }
      if (!keep) tired = scale <= 0.75 || (tired && scale < 1);
      const effects = profile().effects && !low && !tired;
      const volume = scene.userData.cloudVolume;
      if (volume) volume.value = false;
      renderer.info.reset();
      if (effects && water && water.power > 0) {
        pond ??= mirror();
        pond.render(renderer, scene, camera, water);
      } else mirrored.mirrorPower.value = 0;
      if (!effects) {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }
      if (volume) volume.value = profile().tier === "ultra";
      kit ??= build();
      renderer.getDrawingBufferSize(size);
      if (part) {
        const k = renderer.getPixelRatio();
        size.set(Math.floor(part.w * k), Math.floor(part.h * k));
      }
      const { x: w, y: h } = size;
      if (!current.equals(size)) {
        current.copy(size);
        const hw = Math.ceil(w / 2),
          hh = Math.ceil(h / 2);
        kit.picture.setSize(w, h);
        kit.mixed.setSize(w, h);
        kit.shade.setSize(hw, hh);
        kit.bloom.setSize(w, h);
        kit.output.setSize(w, h);
        kit.texel.set(1 / hw, 1 / hh);
      }
      const dir = scene.userData.sunDirection;
      const q = kit.solar;
      q.set(0, 0, 0);
      if (dir && profile().tier === "ultra") {
        camera.updateMatrixWorld();
        q.copy(dir).transformDirection(camera.matrixWorldInverse);
        if (q.z < -0.1) {
          q.applyMatrix4(camera.projectionMatrix)
            .multiplyScalar(0.5)
            .addScalar(0.5);
          q.z =
            q.x >= 0 && q.x <= 1 && q.y >= 0 && q.y <= 1
              ? scene.userData.sunStrength
              : 0;
        } else q.z = 0;
      }
      const tan = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
      kit.lens.set(camera.near, camera.far, tan * camera.aspect, tan);
      renderer.setRenderTarget(kit.picture);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(kit.shade);
      kit.first.render(renderer);
      renderer.setRenderTarget(kit.mixed);
      kit.second.render(renderer);
      kit.bloom.render(renderer, kit.mixed, kit.mixed, 0, false);
      kit.output.render(renderer, kit.mixed, kit.mixed, 0, false);
    },
    get effects() {
      return !!kit && !tired;
    },
    // Choosing a quality again gives the effects another chance.
    retry() {
      drop();
      pond?.dispose();
      pond = undefined;
      tired = false;
    },
    dispose() {
      drop();
      pond?.dispose();
    },
  };
}
