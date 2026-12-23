import * as T from "three";
import type { Impact } from "./outbreak";

export type Surface = "road" | "stone" | "metal" | "wood";
export function surfaceOf(hit: Impact): Surface {
  const b = hit.block;
  if (!b) return "road";
  // Wrecks and warehouse shelves have fixed sizes.
  if (b.w === 2 || b.w === 2.5 || b.h === 6) return "metal";
  if (b.look !== undefined) {
    const r = (b.look >> 16) & 255,
      blue = b.look & 255;
    if (r - blue > 45) return "wood";
    if (Math.min(b.w, b.d) < 0.2) return "metal";
  }
  return "stone";
}
// The side of the block a shot came in through.
export function faceOf(hit: Impact): [number, number, number] {
  const b = hit.block;
  if (!b || b.ramp) return [0, 1, 0];
  const sides: [number, [number, number, number]][] = [
    [Math.abs(hit.x - (b.x + b.w / 2)), [1, 0, 0]],
    [Math.abs(hit.x - (b.x - b.w / 2)), [-1, 0, 0]],
    [Math.abs(hit.z - (b.z + b.d / 2)), [0, 0, 1]],
    [Math.abs(hit.z - (b.z - b.d / 2)), [0, 0, -1]],
    [Math.abs(hit.y - b.h), [0, 1, 0]],
    [Math.abs(hit.y - (b.lo ?? 0)), [0, -1, 0]],
  ];
  // Only faces turned towards the shot count.
  return sides
    .filter(([, [x, y, z]]) => x * hit.dx + y * hit.dy + z * hit.dz < 0)
    .reduce((a, c) => (c[0] < a[0] ? c : a), [Infinity, [0, 1, 0]] as const)[1];
}
const specks = 220,
  holes = 90,
  cases = 36;
// Dust, sparks and smoke, holes left by shots, and empty cases.
export function debris(scene: T.Scene) {
  const at = new Float32Array(specks * 3),
    look = new Float32Array(specks * 4),
    size = new Float32Array(specks);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(at, 3));
  geometry.setAttribute("look", new T.BufferAttribute(look, 4));
  geometry.setAttribute("size", new T.BufferAttribute(size, 1));
  const points = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms: { tall: { value: 700 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 look;attribute float size;varying vec4 vLook;uniform float tall;
void main(){vLook=look;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(260.,size*tall/max(.1,-p.z));}`,
      fragmentShader: `varying vec4 vLook;void main(){float d=length(gl_PointCoord-.5)*2.;
float a=vLook.a*(1.-smoothstep(.35,1.,d));if(a<.01)discard;gl_FragColor=vec4(vLook.rgb,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  points.frustumCulled = false;
  scene.add(points);
  type Speck = {
    v: T.Vector3;
    age: number;
    life: number;
    size: number;
    grow: number;
    fall: number;
    alpha: number;
  };
  const list: Speck[] = Array.from({ length: specks }, () => ({
    v: new T.Vector3(),
    age: 1,
    life: 0,
    size: 0,
    grow: 0,
    fall: 0,
    alpha: 0,
  }));
  let next = 0;
  const c = new T.Color();
  function speck(
    x: number,
    y: number,
    z: number,
    v: [number, number, number],
    o: Omit<Speck, "v" | "age"> & { color: number; bright?: number },
  ) {
    const i = next++ % specks,
      s = list[i];
    Object.assign(s, o, { age: 0 });
    s.v.set(...v);
    at.set([x, y, z], i * 3);
    c.setHex(o.color).multiplyScalar(o.bright ?? 1);
    look.set([c.r, c.g, c.b, 0], i * 4);
  }
  const mark = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: hole(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    }),
    holes,
  );
  mark.count = 0;
  mark.frustumCulled = false;
  scene.add(mark);
  let marks = 0;
  const shell = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 7),
    new T.MeshStandardMaterial({ metalness: 0.55, roughness: 0.35 }),
    cases,
  );
  shell.frustumCulled = false;
  shell.count = cases;
  scene.add(shell);
  const empties = Array.from({ length: cases }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    r: new T.Euler(),
    age: 99,
    wide: 0,
    long: 0,
    rest: false,
  }));
  let thrown = 0;
  const o = new T.Object3D(),
    n = new T.Vector3(),
    front = new T.Vector3(0, 0, 1);
  const jitter = (s: number) => (Math.random() - 0.5) * s;
  return {
    hit(hit: Impact, big = false, light = 1) {
      const kind = surfaceOf(hit),
        face = faceOf(hit);
      n.set(...face);
      o.position.set(hit.x, hit.y, hit.z).addScaledVector(n, 0.006);
      o.quaternion.setFromUnitVectors(front, n);
      o.rotateZ(Math.random() * 6);
      o.scale.setScalar((big ? 0.16 : 0.1) * (kind === "metal" ? 0.7 : 1));
      o.updateMatrix();
      const i = marks++ % holes;
      mark.setMatrixAt(i, o.matrix);
      mark.setColorAt(
        i,
        c.setHex(
          { road: 0x8d8a86, stone: 0xffffff, metal: 0x9aa4ad, wood: 0xa88560 }[
            kind
          ],
        ),
      );
      mark.count = Math.min(marks, holes);
      mark.instanceMatrix.needsUpdate = true;
      mark.instanceColor!.needsUpdate = true;
      const dust = {
        road: 0x57534d,
        stone: 0xa89f92,
        metal: 0x6f6f6f,
        wood: 0x8a6743,
      }[kind];
      const away = (k: number, s: number): [number, number, number] => [
        n.x * k + jitter(s),
        n.y * k + jitter(s) + 0.3,
        n.z * k + jitter(s),
      ];
      for (let k = 0; k < (kind === "metal" ? 1 : 3); k++)
        speck(hit.x, hit.y, hit.z, away(0.8 + k * 0.4, 0.5), {
          color: dust,
          bright: light,
          life: 0.5 + Math.random() * 0.4,
          size: 0.1,
          grow: 0.55,
          fall: 0.4,
          alpha: 0.42,
        });
      for (let k = 0; k < (kind === "metal" ? 7 : 3); k++)
        speck(hit.x, hit.y, hit.z, away(2.4, 3.4), {
          color: kind === "metal" ? 0xffc45c : dust,
          bright: kind === "metal" ? 2.4 : light * 0.7,
          life: 0.18 + Math.random() * 0.25,
          size: kind === "metal" ? 0.022 : 0.03,
          grow: 0,
          fall: 9,
          alpha: 1,
        });
      return kind;
    },
    // Sparks off a car or a post, without a hole that would hang in the air.
    spark(x: number, y: number, z: number, dx = 0, dy = 0, dz = 0) {
      for (let k = 0; k < 7; k++)
        speck(
          x,
          y,
          z,
          [jitter(3.6) - dx * 2, 1.2 + jitter(2.6) - dy, jitter(3.6) - dz * 2],
          {
            color: 0xffc45c,
            bright: 2.4,
            life: 0.18 + Math.random() * 0.25,
            size: 0.026,
            grow: 0,
            fall: 9,
            alpha: 1,
          },
        );
    },
    // One lick of fire and the smoke above it.
    burn(x: number, y: number, z: number, big: number, light: number) {
      speck(
        x + jitter(big),
        y,
        z + jitter(big),
        [jitter(0.5), 1.8 * big, jitter(0.5)],
        {
          color: Math.random() < 0.5 ? 0xff7a1c : 0xffb53a,
          bright: 2.1,
          life: 0.35 + Math.random() * 0.3,
          size: 0.45 * big,
          grow: 0.5 * big,
          fall: -1.5,
          alpha: 0.7,
        },
      );
      speck(
        x + jitter(big),
        y + big * 0.6,
        z + jitter(big),
        [jitter(0.6), 2.4 * big, jitter(0.6)],
        {
          color: 0x24211f,
          bright: 0.5 + light * 0.5,
          life: 1.4 + Math.random(),
          size: 0.5 * big,
          grow: 1.9 * big,
          fall: -0.8,
          alpha: 0.4,
        },
      );
    },
    puff(p: T.Vector3, v: T.Vector3, big: number, light: number) {
      speck(p.x, p.y, p.z, [v.x + jitter(0.3), v.y + 0.35, v.z + jitter(0.3)], {
        color: 0xb9b6b0,
        bright: light,
        life: 0.55 + big * 0.5,
        size: 0.04 + big * 0.06,
        grow: 0.35 + big * 0.5,
        fall: -0.2,
        alpha: 0.2 + big * 0.12,
      });
    },
    eject(p: T.Vector3, v: T.Vector3, gun: number) {
      const e = empties[thrown % cases];
      e.p.copy(p);
      e.v.copy(v);
      e.r.set(jitter(6), jitter(6), jitter(6));
      e.age = 0;
      e.rest = false;
      [e.wide, e.long] =
        gun === 2
          ? [0.02, 0.06]
          : gun === 3 || gun === 5
            ? [0.012, 0.055]
            : [0.01, gun === 1 ? 0.044 : 0.022];
      shell.setColorAt(
        thrown % cases,
        c.setHex(gun === 2 ? 0xa8281c : 0xc79a45),
      );
      shell.instanceColor!.needsUpdate = true;
      thrown++;
    },
    tick(
      dt: number,
      floor: (x: number, z: number, y: number) => number,
      tall: number,
    ) {
      points.material.uniforms.tall.value = tall;
      list.forEach((s, i) => {
        s.age += dt;
        if (s.age >= s.life) {
          look[i * 4 + 3] = 0;
          size[i] = 0;
          return;
        }
        s.v.y -= s.fall * dt;
        s.v.multiplyScalar(1 - Math.min(0.9, dt * (s.grow ? 3 : 0.6)));
        at[i * 3] += s.v.x * dt;
        at[i * 3 + 1] += s.v.y * dt;
        at[i * 3 + 2] += s.v.z * dt;
        const u = s.age / s.life;
        size[i] = s.size + s.grow * Math.sqrt(u);
        look[i * 4 + 3] = s.alpha * (1 - u);
      });
      for (const a of Object.values(geometry.attributes)) a.needsUpdate = true;
      empties.forEach((e, i) => {
        e.age += dt;
        o.scale.set(e.wide, e.long, e.wide);
        if (e.age > 9) o.scale.setScalar(0);
        else if (!e.rest) {
          e.v.y -= 9.8 * dt;
          e.p.addScaledVector(e.v, dt);
          e.r.x += dt * 14;
          e.r.z += dt * 9;
          const y = floor(e.p.x, e.p.z, e.p.y + 0.4) + e.wide / 2;
          if (e.p.y < y) {
            e.p.y = y;
            if (e.v.y > -1.1) {
              e.rest = true;
              e.r.set(Math.PI / 2, e.r.y, e.r.z);
            }
            e.v.set(e.v.x * 0.45, -e.v.y * 0.32, e.v.z * 0.45);
          }
        }
        o.position.copy(e.p);
        o.rotation.copy(e.r);
        o.updateMatrix();
        shell.setMatrixAt(i, o.matrix);
      });
      shell.instanceMatrix.needsUpdate = true;
    },
  };
}
function hole() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const f = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  f.addColorStop(0, "#050505ff");
  f.addColorStop(0.2, "#0c0b0af2");
  f.addColorStop(0.3, "#5a5650b0");
  f.addColorStop(0.55, "#8d878055");
  f.addColorStop(1, "#8d878000");
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "#1a1816aa";
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + (i % 3) * 0.2,
      r = 14 + ((i * 7) % 13);
    g.beginPath();
    g.moveTo(32 + Math.cos(a) * 6, 32 + Math.sin(a) * 6);
    g.lineTo(32 + Math.cos(a + 0.12) * r, 32 + Math.sin(a + 0.12) * r);
    g.stroke();
  }
  return new T.CanvasTexture(c);
}
