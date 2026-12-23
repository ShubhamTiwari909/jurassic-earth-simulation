// The portal, the T. rex and the raptor of a rift.
import * as T from "three";
import { tyrannosaur } from "./rex";
import { raptor } from "./jungle";
import type { rift } from "./rift";

type Beasts = ReturnType<typeof rift>;
export function riftView(scene: T.Scene, wild: Beasts) {
  // Built when first needed.
  let rex: ReturnType<typeof tyrannosaur> | undefined,
    mount: ReturnType<typeof raptor> | undefined;
  const cradle = new T.Group();
  scene.add(cradle);
  const swirl = { uTime: { value: 0 }, uOpen: { value: 0 } };
  const gate = new T.Mesh(
    new T.PlaneGeometry(9, 9),
    new T.ShaderMaterial({
      uniforms: swirl,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.NormalBlending,
      vertexShader:
        "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform float uTime,uOpen;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 q=v*vec2(1.35,1.);float r=length(q)/max(uOpen,.001),a=atan(q.y,q.x);
float w=n(vec2(a*1.6+r*5.-uTime*2.,r*4.+uTime))*.6+n(vec2(a*4.-uTime,r*9.-uTime*3.))*.4;
float edge=smoothstep(1.,.86+.1*w,r),rim=smoothstep(.6,.95,r)*edge;
vec3 c=mix(vec3(0.,.05,.03),vec3(.05,.55,.25),w*w*1.3)+vec3(.25,1.,.35)*rim*(.5+.9*w);
gl_FragColor=vec4(c,edge*(.86+.14*w));}`,
    }),
  );
  gate.visible = false;
  scene.add(gate);
  const light = new T.PointLight(0x7dff9a, 0, 26, 1.6);
  scene.add(light);
  let clock = 0,
    step = 0,
    gape = 0,
    lunge = 0,
    turn = 0,
    last = 0,
    open = 0,
    trot = 0,
    // A push on the camera from heavy steps nearby.
    shake = 0,
    foot = 0;
  return {
    get shake() {
      return shake;
    },
    update(
      dt: number,
      p: { x: number; y: number; z: number },
      portal: { x: number; z: number } | undefined,
      low: boolean,
      thud: (near: number) => void,
    ) {
      clock += dt;
      shake = Math.max(0, shake - dt * 0.6);
      const { rex: a, fallen, raptor: b } = wild.state;
      open += ((portal ? 1 : 0) - open) * Math.min(1, dt * 1.8);
      gate.visible = open > 0.02;
      light.intensity = gate.visible && !low ? 90 * open : 0;
      if (gate.visible) {
        if (portal) gate.position.set(portal.x, 3.6, portal.z);
        light.position.copy(gate.position);
        gate.rotation.y = Math.atan2(
          p.x - gate.position.x,
          p.z - gate.position.z,
        );
        swirl.uTime.value = clock;
        swirl.uOpen.value = open;
      }
      const lying = a ? undefined : fallen,
        shown = a ?? lying;
      cradle.visible = !!shown;
      if (shown) {
        rex ??= (() => {
          const made = tyrannosaur();
          cradle.add(made.root);
          return made;
        })();
        cradle.position.set(shown.x, 0, shown.z);
        cradle.rotation.y = shown.yaw;
        const pace = a?.pace ?? 0;
        if (dt) {
          const off = Math.atan2(
            Math.sin(shown.yaw - last),
            Math.cos(shown.yaw - last),
          );
          turn +=
            (Math.max(-1, Math.min(1, off / dt / 2)) - turn) *
            Math.min(1, dt * 4);
        }
        last = shown.yaw;
        step += (pace * dt) / 4.4;
        // Each half stride lands a foot.
        if (Math.floor(step * 2) !== foot) {
          foot = Math.floor(step * 2);
          const d = Math.hypot(shown.x - p.x, shown.z - p.z);
          if (d < 45 && pace > 0.8) {
            shake = Math.max(shake, 0.32 * (1 - d / 45) ** 2);
            thud(1 - d / 45);
          }
        }
        const wide = !a ? 0.35 : a.roar > 0 ? 1 : a.bite > 0.75 ? 0.9 : 0.12,
          dive = a && a.bite > 0.8 && a.roar <= 0 ? 1 : 0;
        gape += (wide - gape) * Math.min(1, dt * 9);
        lunge += (dive - lunge) * Math.min(1, dt * 8);
        const fall = lying ? Math.min(1, lying.age / 1.3) : 0;
        rex.pose({
          time: lying ? 0 : clock,
          step,
          pace,
          gape,
          lunge,
          fall: fall * fall,
          turn,
        });
        // The body sinks before it is taken away.
        if (lying) cradle.position.y = -Math.max(0, lying.age - 20) * 0.5;
      }
      if (b) {
        if (!mount) {
          mount = raptor(3, false);
          // A saddle and reins.
          const leather = new T.MeshStandardMaterial({
              color: 0x4c2c1a,
              roughness: 0.8,
            }),
            seat = new T.Mesh(
              new T.TorusGeometry(0.2, 0.07, 6, 14, Math.PI),
              leather,
            );
          seat.name = "saddle";
          seat.position.set(0, 1.12, -0.35);
          seat.scale.set(1, 1, 3.4);
          mount.root.add(seat);
          scene.add(mount.root);
        }
        mount.root.visible = true;
        // The rider looks over its head, which stays low while it runs.
        const ahead = b.riding ? 0.35 : 0;
        mount.root.position.set(
          b.x + Math.sin(b.yaw) * ahead,
          b.y - (b.riding ? 0.52 : 0),
          b.z + Math.cos(b.yaw) * ahead,
        );
        mount.root.rotation.y = b.yaw;
        trot += dt * (b.pace > 0.4 ? 2 + b.pace * 0.75 : 0);
        mount.animate(trot, b.pace <= 0.4);
      } else if (mount) mount.root.visible = false;
    },
    dispose() {
      rex?.dispose();
    },
  };
}
