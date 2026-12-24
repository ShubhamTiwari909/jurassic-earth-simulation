// The dog, turrets, nail boards, car fittings, flames and crossbow bolts.
import * as T from "three";
import { sculpt } from "./anatomy";
import { parts } from "./parts";
import { models } from "./driving";
import type { Impact, Infected } from "./outbreak";

type Dog = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pace: number;
  alert: number;
  tame: boolean;
  carries: boolean;
  hidden: boolean;
};
type Defense = {
  x: number;
  z: number;
  lo?: number;
  w: number;
  d: number;
  hp: number;
  kind?: "nails" | "turret";
  rounds?: number;
  aim?: number;
};

// A shepherd dog facing -z with its feet on the ground.
function shepherd() {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group(),
    jaw = new T.Group(),
    tail = new T.Group(),
    coat = 0x8a5f38,
    dark = 0x2b2420,
    cream = 0xb58c5c;
  root.add(body);
  const paint = (parent: T.Group, color: number, rings: number[][]) =>
    sculpt(parent, color, rings as [number, number, number, number][]);
  const ball = (
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rough = 0.9,
  ) => {
    const m = new T.Mesh(
      new T.SphereGeometry(1, 12, 9),
      new T.MeshStandardMaterial({ color, roughness: rough }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  };
  body.position.y = 0.5;
  paint(body, coat, [
    [0.42, 0.02, 0.02, 0.02],
    [0.36, 0.02, 0.09, 0.1],
    [0.2, 0.015, 0.105, 0.12],
    [0.02, 0.0, 0.1, 0.115],
    [-0.16, -0.02, 0.12, 0.15],
    [-0.3, 0.02, 0.115, 0.14],
    [-0.42, 0.08, 0.06, 0.08],
  ]);
  // The dark saddle over the back.
  paint(body, dark, [
    [0.36, 0.06, 0.02, 0.02],
    [0.28, 0.055, 0.09, 0.09],
    [0.0, 0.05, 0.1, 0.085],
    [-0.2, 0.055, 0.108, 0.1],
    [-0.32, 0.1, 0.05, 0.06],
  ]);
  const neck = new T.Group();
  neck.position.set(0, 0.07, -0.33);
  neck.rotation.x = 0.85;
  body.add(neck);
  paint(neck, coat, [
    [0.08, 0, 0.09, 0.1],
    [-0.08, 0, 0.08, 0.088],
    [-0.22, 0, 0.066, 0.07],
  ]);
  paint(neck, dark, [
    [0.06, 0.035, 0.06, 0.07],
    [-0.1, 0.03, 0.055, 0.066],
    [-0.2, 0.02, 0.05, 0.055],
  ]);
  // A red scarf shows from far away that this one is a friend.
  const scarf = new T.Mesh(
    new T.TorusGeometry(0.083, 0.021, 8, 18),
    new T.MeshStandardMaterial({ color: 0xc23a2a, roughness: 0.9 }),
  );
  scarf.position.z = -0.08;
  neck.add(scarf);
  head.position.set(0, 0.24, -0.47);
  body.add(head);
  paint(head, coat, [
    [0.08, 0.01, 0.03, 0.03],
    [0.05, 0.015, 0.07, 0.07],
    [-0.03, 0.015, 0.075, 0.075],
    [-0.09, 0.0, 0.05, 0.052],
    [-0.12, -0.012, 0.038, 0.036],
    [-0.21, -0.018, 0.028, 0.027],
    [-0.235, -0.018, 0.012, 0.012],
  ]);
  paint(head, dark, [
    [-0.085, 0.012, 0.034, 0.034],
    [-0.13, 0.0, 0.03, 0.03],
    [-0.21, -0.008, 0.024, 0.022],
    [-0.232, -0.01, 0.01, 0.01],
  ]);
  ball(head, 0x0c0b0b, 0, 0.002, -0.236, 0.016, 0.013, 0.013, 0.3);
  head.add(jaw);
  jaw.position.set(0, -0.035, -0.07);
  paint(jaw, dark, [
    [0.02, 0, 0.03, 0.014],
    [-0.07, -0.004, 0.022, 0.012],
    [-0.14, 0, 0.012, 0.008],
  ]);
  ball(jaw, 0xb8574f, 0, 0.012, -0.07, 0.014, 0.005, 0.06);
  for (const s of [-1, 1]) {
    ball(head, 0x17110c, s * 0.045, 0.032, -0.082, 0.011, 0.012, 0.01, 0.15);
    const ear = new T.Mesh(
      new T.ConeGeometry(0.033, 0.115, 7),
      new T.MeshStandardMaterial({ color: dark, roughness: 0.95 }),
    );
    ear.scale.z = 0.45;
    ear.position.set(s * 0.045, 0.125, 0.012);
    ear.rotation.z = -s * 0.14;
    head.add(ear);
  }
  tail.position.set(0, 0.06, 0.39);
  body.add(tail);
  paint(tail, dark, [
    [-0.03, 0, 0.028, 0.028],
    [0.1, -0.02, 0.04, 0.042],
    [0.24, -0.02, 0.045, 0.046],
    [0.36, 0.01, 0.026, 0.028],
    [0.4, 0.02, 0.006, 0.006],
  ]);
  // Each leg bends in the middle: thigh or arm, shank and paw.
  const legs = [-1, 1].flatMap((s) =>
    [false, true].map((hind) => {
      const hip = new T.Group(),
        knee = new T.Group();
      hip.position.set(s * 0.075, hind ? 0.0 : -0.05, hind ? 0.27 : -0.27);
      body.add(hip);
      const limb = (
        parent: T.Group,
        color: number,
        top: number,
        low: number,
        a: number,
        b: number,
      ) => {
        const m = new T.Mesh(
          new T.CylinderGeometry(a, b, top - low, 9),
          new T.MeshStandardMaterial({ color, roughness: 0.92 }),
        );
        m.position.y = (top + low) / 2;
        parent.add(m);
      };
      const long = hind ? 0.27 : 0.22;
      limb(hip, coat, 0.05, -long, hind ? 0.078 : 0.055, 0.032);
      ball(hip, coat, 0, 0, 0, hind ? 0.07 : 0.055, 0.1, hind ? 0.095 : 0.07);
      knee.position.y = -long + 0.01;
      hip.add(knee);
      const shin = 0.5 - (hind ? 0 : 0.05) - long;
      limb(knee, cream, 0.01, -shin + 0.03, 0.03, 0.02);
      ball(knee, cream, 0, -shin + 0.02, -0.02, 0.028, 0.022, 0.045);
      return {
        hip,
        knee,
        hind,
        phase: (s > 0 ? 0 : Math.PI) + (hind ? Math.PI : 0),
      };
    }),
  );
  // What it brings back.
  const pack = new T.Group(),
    bag = parts(pack);
  bag.box(0, 0, 0, 0.16, 0.1, 0.1, 0xd0a13a);
  bag.box(0, 0, 0, 0.165, 0.03, 0.105, 0x4a3a1c);
  bag.finish();
  pack.position.set(0, -0.065, -0.2);
  head.add(pack);
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  let phase = 0,
    wag = 0;
  return {
    root,
    update(dt: number, clock: number, dog: Dog, far: boolean) {
      const run = Math.min(1, dog.pace / 6),
        move = Math.min(1, dog.pace / 1.2);
      phase += dog.pace * dt * (3.4 - run * 1.1);
      wag += dt * (dog.alert > 0 ? 0 : 7);
      for (const l of legs) {
        // A trot, and a bounding run where pairs work together.
        const p = phase + l.phase * (1 - run * 0.75),
          swing = Math.sin(p) * (0.42 + run * 0.4) * move;
        l.hip.rotation.x = swing + (l.hind ? -0.24 : 0.06);
        l.knee.rotation.x =
          (l.hind ? 0.42 : -0.06) +
          Math.max(0, Math.cos(p)) * (l.hind ? 0.5 : -0.85) * move;
      }
      body.position.y =
        0.49 + Math.abs(Math.sin(phase)) * 0.045 * move - run * 0.02;
      body.rotation.x = Math.sin(phase) * 0.07 * run;
      const bark = dog.alert > 1.6 ? Math.abs(Math.sin(clock * 11)) : 0;
      head.rotation.set(
        0.08 - run * 0.1 + bark * 0.2 + Math.sin(clock * 0.8) * 0.05,
        move ? 0 : Math.sin(clock * 0.5) * 0.4,
        0,
      );
      jaw.rotation.x = -0.12 - bark * 0.45 - run * 0.15;
      tail.rotation.set(
        dog.alert > 0 ? 0.5 : -0.55,
        Math.sin(wag) * (dog.alert > 0 ? 0 : 0.45),
        0,
      );
      pack.visible = dog.carries;
      root.visible = !far;
      root.position.set(dog.x, dog.y, dog.z);
      root.rotation.y = dog.yaw + Math.PI;
    },
  };
}

function gun() {
  const root = new T.Group(),
    head = new T.Group(),
    stand = parts(root),
    top = parts(head);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2,
      lean = 0.5,
      roll = Math.asin(lean * Math.sin(a)),
      tilt = Math.asin((-lean * Math.cos(a)) / Math.cos(roll));
    stand.box(
      Math.sin(a) * 0.27,
      0.45,
      Math.cos(a) * 0.27,
      0.055,
      1.02,
      0.055,
      0x4c5146,
      tilt,
      roll,
    );
    stand.box(
      Math.sin(a) * 0.52,
      0.02,
      Math.cos(a) * 0.52,
      0.16,
      0.04,
      0.16,
      0x33362f,
    );
  }
  stand.box(0, 0.86, 0, 0.16, 0.12, 0.16, 0x33362f);
  stand.finish().castShadow = true;
  head.position.y = 1.1;
  top.box(0, 0, 0.02, 0.24, 0.22, 0.46, 0x5b6250);
  top.box(0, 0.14, 0.05, 0.16, 0.06, 0.3, 0x3c4236);
  for (const s of [-1, 1]) {
    top.box(s * 0.06, 0.0, -0.44, 0.04, 0.04, 0.5, 0x202224);
    top.box(s * 0.06, 0.0, -0.68, 0.055, 0.055, 0.07, 0x141516);
  }
  top.box(0.22, -0.04, 0.04, 0.18, 0.24, 0.3, 0x6e5a2a);
  top.box(0, 0.12, -0.2, 0.09, 0.07, 0.06, 0x1a1c1e);
  // A yellow band, so that nobody takes it for scrap.
  top.box(0, 0.0, 0.2, 0.25, 0.06, 0.06, 0xd9a520);
  top.finish().castShadow = true;
  const eye = new T.Mesh(
    new T.SphereGeometry(0.022, 8, 6),
    new T.MeshBasicMaterial({ color: 0x4dff8a }),
  );
  eye.position.set(0, 0.12, -0.235);
  head.add(eye);
  const spark = new T.Mesh(
    new T.OctahedronGeometry(0.11),
    new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true }),
  );
  spark.scale.z = 2;
  spark.position.set(0, 0, -0.85);
  head.add(spark);
  root.add(head);
  return { root, head, eye, spark, rounds: 0, lit: 0 };
}

// Steel fitted to a car at the safe house.
export function fitting(model: number) {
  const { w, d } = models[model],
    root = new T.Group(),
    suv = model === 1,
    steel = 0x7d8388,
    rust = 0x74472c;
  const ram = new T.Group(),
    spikes = new T.Group(),
    turret = new T.Group(),
    roof = suv ? 1.89 : 1.44;
  {
    const { box, finish } = parts(ram);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        box(
          s * w * 0.27,
          0.26 + i * 0.17,
          -d / 2 - 0.36,
          w * 0.6,
          0.1,
          0.08,
          i % 2 ? rust : steel,
          0,
          0,
          -s * 0.42,
        );
      box(s * w * 0.32, 0.5, -d / 2 - 0.12, 0.09, 0.12, 0.5, 0x3a3d40);
      box(s * w * 0.5, 0.52, -d / 2 - 0.22, 0.09, 0.66, 0.1, steel);
    }
    box(0, 0.52, -d / 2 - 0.6, 0.12, 0.7, 0.14, steel);
    finish().castShadow = true;
  }
  {
    const { box, finish } = parts(spikes);
    for (const s of [-1, 1])
      box((s * w) / 2 + s * 0.04, 0.6, 0, 0.05, 0.14, d * 0.5, rust);
    finish().castShadow = true;
    const n = 9,
      cone = new T.InstancedMesh(
        new T.ConeGeometry(0.045, 0.34, 6),
        new T.MeshStandardMaterial({
          color: 0xa5abb0,
          metalness: 0.7,
          roughness: 0.4,
        }),
        n * 2,
      ),
      at = new T.Object3D();
    for (let i = 0; i < n * 2; i++) {
      const s = i < n ? -1 : 1;
      at.position.set(
        s * (w / 2 + 0.21),
        0.6,
        ((i % n) / (n - 1) - 0.5) * d * 0.48,
      );
      at.rotation.set(0, 0, -s * (Math.PI / 2 + 0.12));
      at.updateMatrix();
      cone.setMatrixAt(i, at.matrix);
    }
    spikes.add(cone);
  }
  {
    const { box, finish } = parts(turret);
    box(0, 0.07, 0, 0.5, 0.1, 0.5, 0x3b4043);
    box(0, 0.24, 0.02, 0.22, 0.24, 0.42, 0x565e52);
    box(0, 0.27, -0.5, 0.07, 0.07, 0.72, 0x1d2022);
    box(0, 0.27, -0.84, 0.1, 0.1, 0.09, 0x141618);
    box(0.2, 0.2, 0.03, 0.2, 0.2, 0.28, 0x6e5a2a);
    for (const s of [-1, 1])
      box(s * 0.27, 0.32, -0.16, 0.2, 0.36, 0.035, steel, 0, 0, s * 0.35);
    finish().castShadow = true;
    turret.position.set(0, roof, 0.25);
  }
  root.add(ram, spikes, turret);
  return {
    root,
    show(fit: number, swing: number) {
      ram.visible = !!(fit & 1);
      spikes.visible = !!(fit & 2);
      turret.visible = !!(fit & 4);
      turret.rotation.y = swing;
      root.visible = fit > 0;
    },
  };
}

// Soft glowing puffs in one draw call. Size and colour change with age.
export function flames(scene: T.Scene, room: number) {
  const g = new T.BufferGeometry(),
    at = new Float32Array(room * 3),
    age = new Float32Array(room * 2);
  g.setAttribute("position", new T.BufferAttribute(at, 3));
  g.setAttribute("age", new T.BufferAttribute(age, 2));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tall: { value: 400 } },
    vertexShader: `attribute vec2 age;uniform float tall;varying float vAge;varying float vSeed;
void main(){vAge=age.x;vSeed=age.y;vec4 p=modelViewMatrix*vec4(position,1.);
gl_Position=projectionMatrix*p;
gl_PointSize=min(tall*.55,tall*mix(.1,1.1,age.x)*(.7+.6*fract(age.y*7.3))/max(.3,-p.z));}`,
    fragmentShader: `varying float vAge;varying float vSeed;
void main(){vec2 q=gl_PointCoord-.5;float a=vSeed*40.+vAge*3.;
q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
float r=length(q)*2.+.22*sin(atan(q.y,q.x)*3.+vSeed*20.)*smoothstep(0.,.5,length(q));
float body=smoothstep(1.,.05,r)*smoothstep(1.,.55,vAge);
vec3 hot=mix(vec3(1.,.66,.22),vec3(1.,.3,.04),smoothstep(.05,.5,vAge));
hot=mix(hot,vec3(.42,.07,.02),smoothstep(.5,1.,vAge));
gl_FragColor=vec4(hot*body*.3,1.);
#include <colorspace_fragment>
}`,
  });
  const points = new T.Points(g, m);
  points.frustumCulled = false;
  scene.add(points);
  const list: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    span: number;
    seed: number;
  }[] = [];
  return {
    add(
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      span: number,
    ) {
      if (list.length >= room) list.shift();
      list.push({ x, y, z, vx, vy, vz, life: 0, span, seed: Math.random() });
    },
    update(dt: number, tall: number) {
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i];
        if ((a.life += dt) >= a.span) {
          list.splice(i, 1);
          continue;
        }
        const drag = Math.max(0, 1 - dt * 2.2);
        a.vx *= drag;
        a.vz *= drag;
        a.vy = a.vy * drag + dt * 2.6;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.z += a.vz * dt;
      }
      list.forEach((a, i) => {
        at[i * 3] = a.x;
        at[i * 3 + 1] = a.y;
        at[i * 3 + 2] = a.z;
        age[i * 2] = a.life / a.span;
        age[i * 2 + 1] = a.seed;
      });
      g.setDrawRange(0, list.length);
      points.visible = list.length > 0;
      g.attributes.position.needsUpdate = g.attributes.age.needsUpdate = true;
      m.uniforms.tall.value = tall;
    },
  };
}

export function extrasView(scene: T.Scene, low: boolean) {
  const friend = shepherd(),
    guns: ReturnType<typeof gun>[] = [],
    fire = flames(scene, low ? 90 : 180);
  scene.add(friend.root);
  const plank = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.95 }),
      24 * 4,
    ),
    nail = new T.InstancedMesh(
      new T.ConeGeometry(0.018, 0.2, 5),
      new T.MeshStandardMaterial({
        color: 0xaeb2b4,
        metalness: 0.7,
        roughness: 0.45,
      }),
      24 * 40,
    ),
    bolts = new T.InstancedMesh(
      new T.CylinderGeometry(0.006, 0.006, 0.42, 6).rotateX(Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0x2d2a26, roughness: 0.6 }),
      10,
    );
  for (const m of [plank, nail, bolts]) {
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
  }
  plank.castShadow = plank.receiveShadow = true;
  const at = new T.Object3D(),
    tint = new T.Color(),
    aim = new T.Vector3();
  let next = 0,
    drip = 0;
  return {
    // A bolt stays where it hit.
    stick(hit: Impact) {
      at.position.set(
        hit.x - hit.dx * 0.12,
        hit.y - hit.dy * 0.12,
        hit.z - hit.dz * 0.12,
      );
      at.scale.set(1, 1, 1);
      at.lookAt(aim.set(hit.x + hit.dx, hit.y + hit.dy, hit.z + hit.dz));
      at.updateMatrix();
      bolts.setMatrixAt(next++ % 10, at.matrix);
      bolts.count = Math.min(10, next);
      bolts.instanceMatrix.needsUpdate = true;
    },
    // One burst from the nozzle, along the line of sight.
    spray(from: T.Vector3, yaw: number, pitch: number) {
      for (let i = 0; i < (low ? 3 : 5); i++) {
        const v = 13 + Math.random() * 6,
          a = yaw + (Math.random() - 0.5) * 0.22,
          b = pitch + (Math.random() - 0.5) * 0.16;
        fire.add(
          from.x,
          from.y,
          from.z,
          -Math.sin(a) * Math.cos(b) * v,
          Math.sin(b) * v,
          -Math.cos(a) * Math.cos(b) * v,
          0.45 + Math.random() * 0.4,
        );
      }
    },
    update(
      dt: number,
      clock: number,
      tall: number,
      eye: { x: number; y: number; z: number },
      dog: Dog,
      defenses: Defense[],
      burning: Map<Infected, number>,
    ) {
      const range = Math.hypot(dog.x - eye.x, dog.z - eye.z);
      friend.update(
        dt,
        clock,
        dog,
        dog.hidden || range > 70 || Math.abs(dog.y - eye.y) > 9,
      );
      // Everyone on fire carries a few flames.
      if ((drip -= dt) < 0) {
        drip = low ? 0.09 : 0.05;
        let n = 0;
        for (const e of burning.keys()) {
          if (++n > 12) break;
          fire.add(
            e.x + (Math.random() - 0.5) * 0.5,
            (e.y ?? 0) + 0.4 + Math.random() * 1.1,
            e.z + (Math.random() - 0.5) * 0.5,
            0,
            0.9,
            0,
            0.5,
          );
        }
      }
      fire.update(dt, tall);
      let g = 0,
        p = 0,
        n = 0;
      for (const b of defenses) {
        const lo = b.lo ?? 0;
        if (b.kind === "turret") {
          if (!guns[g]) {
            guns.push(gun());
            scene.add(guns[g].root);
          }
          const a = guns[g++];
          a.root.visible = true;
          a.root.position.set(b.x, lo, b.z);
          const want = b.aim ?? 0,
            off = want - a.head.rotation.y;
          a.head.rotation.y +=
            Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 14);
          if ((b.rounds ?? 0) < a.rounds) a.lit = 0.05;
          a.rounds = b.rounds ?? 0;
          a.lit -= dt;
          a.spark.visible = a.lit > 0;
          a.spark.rotation.z = clock * 40;
          a.eye.material.color.setHex(a.rounds < 40 ? 0xff5a3c : 0x4dff8a);
        } else if (b.kind === "nails" && p < 24 * 4) {
          const along = b.w > b.d,
            long = Math.max(b.w, b.d),
            wide = Math.min(b.w, b.d);
          for (let i = 0; i < 4; i++) {
            const o = (i / 3 - 0.5) * (wide - 0.24);
            at.position.set(
              b.x + (along ? 0 : o),
              lo + 0.03 + (i % 2) * 0.004,
              b.z + (along ? o : 0),
            );
            at.rotation.set(0, (i % 2 ? 1 : -1) * 0.03, 0);
            at.scale.set(along ? long : 0.2, 0.05, along ? 0.2 : long);
            at.updateMatrix();
            plank.setMatrixAt(p, at.matrix);
            plank.setColorAt(
              p++,
              tint.setHex(
                b.hp < 40
                  ? 0x5a3a24
                  : [0x8c6a44, 0x7a5a3a, 0x9a764c, 0x6e5236][i],
              ),
            );
            at.scale.set(1, 1, 1);
            for (let k = 0; k < 10; k++) {
              const f = ((k + 0.5) / 10 - 0.5) * long,
                e = o + ((k * 0.618) % 1) * 0.12 - 0.06;
              at.position.set(
                b.x + (along ? f : e),
                lo + 0.14,
                b.z + (along ? e : f),
              );
              at.rotation.set(
                Math.sin(k * 5) * 0.25,
                0,
                Math.cos(k * 3) * 0.25,
              );
              at.updateMatrix();
              nail.setMatrixAt(n++, at.matrix);
            }
          }
        }
      }
      for (let i = g; i < guns.length; i++) guns[i].root.visible = false;
      plank.count = p;
      nail.count = n;
      if (p) {
        plank.instanceMatrix.needsUpdate =
          nail.instanceMatrix.needsUpdate = true;
        if (plank.instanceColor) plank.instanceColor.needsUpdate = true;
      }
    },
  };
}
