// The storm drawn: water in the low streets, rafts and crates below whoever
// waits, a falling sign, dark fuse boxes and the torch of the watchman.
import * as T from "three";
import { glow, mesher, satin } from "./bodywork";
import { mains } from "./mains";
import { calls, deepest, low, parts, type Storm } from "./storm";

const { PI, sin, min } = Math;
export function stormView(scene: T.Scene, simple: boolean) {
  const root = new T.Group();
  scene.add(root);
  // One plane for each flooded street. It fades out where the street rises.
  const uniforms = {
      time: { value: 0 },
      level: { value: 0 },
      dark: { value: 0 },
      flash: { value: 0 },
      haze: { value: new T.Color() },
      thick: { value: 0 },
    },
    sheet = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 at,side;varying vec3 eye;varying float far;
void main(){side=uv*2.-1.;vec4 p=modelMatrix*vec4(position,1.);at=p.xz;eye=cameraPosition-p.xyz;
vec4 v=viewMatrix*p;far=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 at,side;varying vec3 eye;varying float far;
uniform float time,level,dark,flash,thick;uniform vec3 haze;
float wave(vec2 p){return sin(p.x*1.7+time*1.3)*.5+sin(p.y*2.3-time*1.7+p.x*.6)*.35+sin((p.x+p.y)*4.1+time*2.6)*.15;}
float ring(vec2 p){vec2 c=floor(p),f=fract(p)-.5;float n=fract(sin(dot(c,vec2(12.98,78.23)))*4375.5),t=fract(time*1.4+n);
return smoothstep(.05,.0,abs(length(f+vec2(n-.5,fract(n*7.)-.5)*.4)-t*.34))*(1.-t);}
void main(){
vec2 edge=abs(side);
float d=min((1.-edge.y)*3.2,(1.-edge.x)*4.);
float body=smoothstep(.02,.5,d*level);
vec3 n=normalize(vec3(wave(at)-wave(at+vec2(.3,0.)),2.2,wave(at)-wave(at+vec2(0.,.3))));
float rim=pow(1.-max(0.,dot(n,normalize(eye))),3.);
vec3 mud=mix(vec3(.13,.12,.09),vec3(.028,.034,.042),dark);
vec3 sky=mix(vec3(.42,.47,.5),vec3(.07,.09,.13),dark)+flash*.5;
vec3 c=mix(mud,sky,.16+.75*rim)+ring(at*1.6)*sky*.6*level;
c+=smoothstep(.5,.0,abs(d*level-.24)*6.)*sky*.35;
c=mix(c,haze,1.-exp(-thick*thick*far*far));
gl_FragColor=vec4(c,body*.9);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
    water = low.map((q) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(26, 92, 1, 1).rotateX(-PI / 2),
        sheet,
      );
      m.position.set(q.x, 0, q.z);
      m.rotation.y = q.up ? 0 : PI / 2;
      m.renderOrder = 2;
      root.add(m);
      return m;
    });
  const paint = satin(),
    shine = glow();
  // Crates in the street, a raft at sea, a blanket on a roof.
  const props = calls.map((c) => {
    const m = mesher();
    if (c.by === "street") {
      m.box(-0.45, 0.28, 0, 0.8, 0.56, 1, 0xa8824f, 0.04);
      m.box(0.45, 0.28, 0.1, 0.8, 0.56, 0.9, 0x96713f, 0.04);
      m.box(0, 0.83, 0, 1, 0.54, 0.9, 0xb18d58, 0.04);
    } else if (c.by === "boat") {
      m.add(
        new T.TorusGeometry(1.15, 0.3, 12, 28).rotateX(PI / 2),
        0xf07a28,
        [0, 0.05, 0],
        [0, 0, 0],
        [1, 0.9, 1.3],
      );
      m.box(0, -0.05, 0, 1.9, 0.12, 2.6, 0x32414a);
    } else m.box(0, 0.03, 0, 2.6, 0.05, 1.8, 0xf07a28);
    const q = m.finish(paint);
    q.castShadow = true;
    q.position.set(c.x, c.by === "air" ? c.y : 0, c.z);
    root.add(q);
    return q;
  });
  // Fuse boxes stand there every day.
  const box = mesher(),
    lamp = mesher();
  for (const { box: q } of parts) {
    box.box(q.x, 0.75, q.z, 0.9, 1.5, 0.5, 0x5d7a68, 0.04);
    box.box(q.x, 1.54, q.z, 1, 0.08, 0.6, 0x445a4d);
    box.box(q.x, 0.8, q.z + 0.26, 0.7, 1.1, 0.03, 0x6d8c79);
    box.box(q.x + 0.24, 0.8, q.z + 0.29, 0.05, 0.2, 0.05, 0xd8d4c4);
    lamp.add(new T.ConeGeometry(0.14, 0.24, 3), 0xffd23a, [
      q.x - 0.1,
      1.05,
      q.z + 0.29,
    ]);
  }
  const boxes = box.finish(paint);
  boxes.castShadow = true;
  scene.add(boxes, lamp.finish(shine));
  const lamps = scene.children.at(-1)!;
  // The sign that falls, and the ring that says where.
  const plate = mesher();
  plate.box(0, 0, 0, 1.9, 0.9, 0.09, 0xb23b30, 0.03);
  plate.box(0, 0.2, 0.06, 1.4, 0.12, 0.02, 0xf4efe0);
  plate.box(0, -0.12, 0.06, 1, 0.12, 0.02, 0xf4efe0);
  for (const s of [-0.7, 0.7])
    plate.rod([s, 0.4, 0], [s, 0.85, 0], 0.025, 0x59646a);
  const sign = plate.finish(paint);
  sign.castShadow = true;
  const spot = new T.Mesh(
    new T.RingGeometry(1.35, 1.6, 40).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      color: 0xff6a3a,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );
  root.add(sign, spot);
  // A torch: a pale cone and its patch on the ground.
  const ray = new T.Mesh(
    new T.ConeGeometry(1.5, 7, 24, 1, true)
      .rotateX(PI / 2)
      .translate(0, 0, -3.5),
    new T.MeshBasicMaterial({
      color: 0xfff1c8,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  );
  root.add(ray);
  const seen = [1, 1, 1, 1];
  let last = 0;
  return {
    update(storm: Storm, t: number, dim: number, flash: number, calm: boolean) {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      // Lights go out at once and come back with a flicker, or without one for
      // whoever wants little movement.
      parts.forEach((_, i) => {
        const to = storm.stage !== "on" || storm.lit(i) ? 1 : 0;
        seen[i] = to
          ? min(1, seen[i] + dt * 1.6)
          : Math.max(0, seen[i] - dt * 6);
      });
      const show = (i: number) =>
        !calm && seen[i] > 0.05 && seen[i] < 0.95 && sin(t * 41 + i) > 0.2
          ? seen[i] * 0.3
          : seen[i];
      mains.value.set(show(0), show(1), show(2), show(3));
      lamps.visible = storm.mask > 0;
      root.visible = storm.stage !== "none";
      if (!root.visible) return;
      shine.color.setScalar(0.9 + (scene.userData.glow ?? 0) * 0.6);
      const f = storm.flood,
        fog = scene.fog as T.FogExp2 | null;
      uniforms.time.value = calm ? t * 0.3 : t;
      uniforms.level.value = f;
      uniforms.dark.value = dim;
      uniforms.flash.value = flash;
      if (fog) {
        uniforms.haze.value.copy(fog.color);
        uniforms.thick.value = fog.density;
      }
      for (const q of water) {
        q.visible = f > 0.01;
        q.position.y = 0.03 + f * (deepest - 0.03);
      }
      const left = new Set(storm.waiting().map((q) => q.i));
      props.forEach((q, i) => {
        q.visible = left.has(i);
        if (calls[i].by === "boat") {
          q.position.y = calls[i].y + 0.05 * sin(t * 1.4 + i);
          q.rotation.z = calm ? 0 : 0.06 * sin(t * 1.1 + i);
        }
      });
      const s = storm.sign;
      sign.visible = !!s;
      spot.visible = !!s && !s.done;
      if (s) {
        // It shakes for a second and then drops.
        const k = Math.max(0, (s.age - 1.05) / 0.65);
        sign.position.set(
          s.at.x,
          s.done ? 0.12 : 7.2 * (1 - min(1, k) ** 2) + 0.12,
          s.at.z,
        );
        sign.rotation.set(
          s.done ? -PI / 2 : -min(1, k) * 1.3,
          s.yaw,
          k || calm ? 0 : 0.09 * sin(s.age * 26),
          "YXZ",
        );
        spot.position.set(s.at.x, 0.05, s.at.z);
      }
      const w = storm.watchman;
      ray.visible = !!w && w.state !== "down" && !simple;
      if (w) {
        ray.position.set(w.x, w.y + 1.2, w.z);
        ray.rotation.set(-0.13, w.yaw, 0, "YXZ");
      }
    },
    dispose() {
      mains.value.set(1, 1, 1, 1);
      for (const r of [root, boxes, lamps])
        r.traverse((q) => {
          if (!(q instanceof T.Mesh)) return;
          q.geometry.dispose();
          (q.material as T.Material).dispose();
        });
    },
  };
}
