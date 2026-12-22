import * as T from "three";
import { record, type Setup, type Stage } from "./arcade";
import { runner } from "./ecology";
import { hold } from "./eruption";
import { begin, end, escape, half, rides } from "./escape";
import { hash, height } from "./geo";
import { grazer } from "./grazers";
import { person } from "./runner-rig";
import { runtime } from "./runtime";

const land = (x: number, z: number) => height("earth", x, z);
const cells = 30,
  rows = 16;
export function escapeStage({ low, reduced, cue }: Setup): Stage {
  // One long eruption for as long as this mode is open.
  hold({ age: 7, duration: 999, warning: 0, blast: 0, power: 1, surge: 1 });
  const env = runtime("earth", true),
    { scene } = env;
  let game = escape(0),
    pick = [0],
    time = 503,
    stride = 0,
    glance = 0;
  const player = person(scene),
    seat = new T.Vector3();
  // Same saddle points as riding in exploration.
  const mounts = [
    { rig: runner(scene, true), up: 0.5, back: 0 },
    { rig: runner(scene), up: 0.5, back: 0 },
    { rig: grazer(scene, false), up: 0.71, back: -0.68 },
  ];
  const herd = Array.from({ length: low ? 5 : 8 }, (_, i) =>
    i % 3 ? runner(scene) : grazer(scene, i % 2 === 0),
  );
  // Molten front draped over the slope behind the rider.
  const heat = { value: 0 };
  const magma = new T.ShaderMaterial({
    uniforms: { time: heat },
    side: T.DoubleSide,
    vertexShader: `varying vec3 at;varying float edge;attribute float lip;
 void main(){at=position;edge=lip;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float time;varying vec3 at;varying float edge;
 float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
 void main(){
 vec2 p=mod(at.xz,1000.)*.42;p.x-=time*1.1;
 float c=n(p)*.6+n(p*2.3+time*.3)*.28+n(p*5.1)*.12;
 float vein=1.-smoothstep(.02,.16,abs(c-.5));
 vec3 crust=vec3(.05,.012,.008)+vec3(.22,.03,.0)*c;
 vec3 hot=vec3(3.4,.72+.5*n(p*3.),.06);
 gl_FragColor=vec4(mix(crust,hot,max(vein,smoothstep(.55,1.,edge))),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  // Cracks show the same melt.
  const lava = magma.clone();
  lava.uniforms.time = heat;
  lava.polygonOffset = true;
  lava.polygonOffsetFactor = -4;
  const sheet = new T.PlaneGeometry(1, 1, cells, rows),
    points = sheet.attributes.position as T.BufferAttribute;
  const lip = new Float32Array(points.count);
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cells; i++)
      lip[j * (cells + 1) + i] = Math.max(0, 1 - j / 1.6);
  sheet.setAttribute("lip", new T.BufferAttribute(lip, 1));
  const front = new T.Mesh(sheet, magma);
  front.frustumCulled = false;
  scene.add(front);
  // One light keeps the ground glowing around whatever is closest.
  const glow = new T.PointLight(0xff5a1c, 0, 60, 1.6);
  scene.add(glow);
  const stone = new T.MeshStandardMaterial({
      color: 0x3d3432,
      roughness: 1,
      flatShading: true,
    }),
    bark = new T.MeshStandardMaterial({ color: 0x4b3526, roughness: 1 });
  const rock = new T.DodecahedronGeometry(1),
    log = new T.CylinderGeometry(0.42, 0.52, 10, 10).rotateX(Math.PI / 2),
    crack = new T.PlaneGeometry(1, half * 2 + 30, 1, 46).rotateX(-Math.PI / 2);
  const rocks = new T.InstancedMesh(rock, stone, 160),
    logs = new T.InstancedMesh(log, bark, 30),
    cracks: T.Mesh[] = [];
  rocks.castShadow = rocks.receiveShadow = true;
  logs.castShadow = logs.receiveShadow = true;
  rocks.frustumCulled = logs.frustumCulled = false;
  scene.add(rocks, logs);
  const rim = new T.MeshStandardMaterial({
    color: 0x1b1413,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const target = new T.RingGeometry(0.86, 1, 36).rotateX(-Math.PI / 2),
    warn = new T.MeshBasicMaterial({
      color: 0xffa126,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
      fog: false,
    }),
    fire = new T.MeshBasicMaterial({
      color: new T.Color(3, 0.9, 0.12),
      transparent: true,
      fog: false,
    });
  const falls = Array.from({ length: 6 }, () => {
    const ring = new T.Mesh(target, warn),
      ball = new T.Mesh(rock, fire.clone());
    ring.renderOrder = 2;
    scene.add(ring, ball);
    return { ring, ball };
  });
  const o = new T.Object3D();
  function drape(
    kind: T.Material,
    x: number,
    width: number,
    seed: number,
    lift: number,
  ) {
    const g = crack.clone(),
      a = g.attributes.position as T.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const z = a.getZ(i),
        side = a.getX(i) * 2,
        n = Math.round(z * 1.2);
      const px =
        x + side * width * (0.75 + 0.5 * hash(n, seed + (side > 0 ? 1 : 0)));
      a.setXYZ(i, px, land(px, z) + lift, z);
    }
    g.computeVertexNormals();
    const m = new T.Mesh(g, kind);
    m.frustumCulled = false;
    m.receiveShadow = true;
    scene.add(m);
    cracks.push(m);
  }
  function fresh(choice: number[]) {
    pick = [...choice];
    game = escape(pick[0], Math.random, cue);
    time = 503;
    for (const m of cracks.splice(0)) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    let r = 0,
      l = 0;
    for (const a of game.hazards) {
      if (a.kind === "crack") {
        drape(rim, a.x, a.r + 0.7, 5, 0.05);
        drape(lava, a.x, a.r * 0.8, 9, 0.09);
        continue;
      }
      o.position.set(
        a.x,
        land(a.x, a.z) + (a.kind === "log" ? 0.36 : a.r * 0.45),
        a.z,
      );
      if (a.kind === "log") {
        o.rotation.set(
          -Math.atan2(land(a.x, a.z + 4) - land(a.x, a.z - 4), 8),
          0,
          0,
        );
        o.scale.setScalar(1);
        o.updateMatrix();
        logs.setMatrixAt(l++, o.matrix);
      } else {
        o.rotation.set(a.x, a.z, a.r * 9);
        o.scale.set(a.r, a.r * 0.95, a.r);
        o.updateMatrix();
        rocks.setMatrixAt(r++, o.matrix);
      }
    }
    rocks.count = r;
    logs.count = l;
    rocks.instanceMatrix.needsUpdate = logs.instanceMatrix.needsUpdate = true;
  }
  return {
    scene,
    options: [{ name: "Ride", values: rides.map((r) => r.name) }],
    prepare(choice) {
      if (choice[0] !== pick[0] || !cracks.length) fresh(choice);
      env.stream(begin, 0, low, true);
      return env.pending === 0 && player.ready;
    },
    start: fresh,
    press(k) {
      if (k === "reset") glance = 1.4;
    },
    step(dt, input) {
      time += dt;
      glance -= dt;
      const s = game.state;
      game.step(dt, input.forward, input.right, input.hold, env.blocks);
      stride += dt * s.speed;
    },
    draw(camera, dt, playing) {
      const s = game.state,
        y = land(s.x, s.z);
      env.stream(s.x, s.z, low);
      env.update(time, s.x, s.z, low, undefined, undefined, 0, reduced);
      heat.value = time;
      const yaw = Math.atan2(-Math.cos(s.lean), -Math.sin(s.lean));
      const slope = Math.atan2(land(s.x + 1.5, s.z) - land(s.x - 1.5, s.z), 3);
      mounts.forEach(({ rig, up, back }, i) => {
        rig.root.visible = i === pick[0];
        if (i !== pick[0]) return;
        rig.root.position.set(s.x, y + s.lift, s.z);
        rig.root.rotation.set(
          slope * 0.8 + s.vy * 0.03,
          yaw,
          -s.lean * 0.35,
          "YXZ",
        );
        if (s.lift > 0) rig.animate(stride * 0.03, true, false);
        else rig.animate(stride * (i === 2 ? 0.17 : 0.092), true, false);
        rig.root.updateMatrixWorld();
        rig.trunk.localToWorld(seat.set(0, up, back));
      });
      const b = player.body;
      b.visible = true;
      b.position.copy(seat);
      b.rotation.set(-slope * 0.6, yaw + Math.PI, s.lean * 0.35, "YXZ");
      b.translateY(-0.79);
      player.pose(0, 0, 0.75, false, time, 0.53, 0, 0, 0, true);
      // Others flee on both sides, clear of the riding lane.
      herd.forEach((a, i) => {
        const side = i % 2 ? 1 : -1;
        const x = s.x + 13 + 9 * Math.sin(time * 0.21 + i * 2.1) - i * 2.6,
          z = side * (15 + (i % 3) * 3.4 + Math.sin(time * 0.5 + i));
        a.root.position.set(x, land(x, z), z);
        a.root.rotation.y =
          -Math.PI / 2 + 0.12 * Math.cos(time * 0.5 + i) * -side;
        a.animate(time * 1.45 + i, true, false);
      });
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cells; i++) {
          const z = (i / cells - 0.5) * 130,
            wave =
              2.4 * Math.sin(z * 0.31 + time * 1.3) +
              1.7 * Math.sin(z * 0.74 - time * 0.9) -
              Math.abs(z) * 0.1;
          const depth = j * 0.9 + j * j * 0.26,
            x = s.front + wave - depth;
          const swell = 2.5 * (1 - Math.exp(-depth * 0.75));
          points.setXYZ(
            j * (cells + 1) + i,
            x,
            land(x, z) + swell + 0.2 * Math.sin(x * 0.7 + z + time * 2),
            z,
          );
        }
      points.needsUpdate = true;
      const gap = s.x - s.front;
      glow.position.set(s.front - 1, land(s.front, s.z) + 6, s.z);
      glow.intensity = low ? 0 : 900 * Math.max(0.12, 1 - gap / 90);
      falls.forEach(({ ring, ball }, i) => {
        const q = game.bombs[i];
        ring.visible = !!q && q.t > 0;
        ball.visible = !!q;
        if (!q) return;
        const g = land(q.x, q.z),
          tilt = Math.atan2(land(q.x + 2, q.z) - land(q.x - 2, q.z), 4);
        ring.position.set(q.x, g + 0.35, q.z);
        ring.rotation.set(0, 0, tilt);
        ring.scale.setScalar(3.1 + Math.max(0, q.t) * 0.8);
        const m = ball.material as T.MeshBasicMaterial;
        if (q.t > 0) {
          ball.position.set(q.x - q.t * 13, g + q.t * 34, q.z);
          ball.rotation.set(time * 5, time * 3, 0);
          ball.scale.setScalar(0.85);
          m.opacity = 1;
        } else {
          const u = -q.t / q.life;
          ball.position.set(q.x, g, q.z);
          ball.scale.setScalar(0.8 + 3 * Math.sqrt(u));
          m.opacity = Math.max(0, 0.9 - u);
        }
      });
      const back = 7.4,
        cy = Math.max(land(s.x - back, s.z * 0.8) + 3, y + 4.7 + s.lift * 0.4);
      const cam = new T.Vector3(s.x - back, cy, s.z * 0.82);
      if (!playing || !dt) camera.position.copy(cam);
      else {
        camera.position.x = cam.x;
        camera.position.y += (cam.y - camera.position.y) * Math.min(1, dt * 7);
        camera.position.z = cam.z;
      }
      const shake = reduced
        ? 0
        : 0.012 * Math.max(0, 1 - gap / 45) + s.flash * 0.02;
      camera.rotation.set(
        slope * 0.85 - 0.27 + shake * Math.sin(time * 61),
        -Math.PI / 2 - s.lean * 0.12 + shake * Math.sin(time * 47),
        0,
        "YXZ",
      );
      // A short look over the shoulder at the lava.
      if (glance > 0) {
        const ahead = s.x + 8;
        camera.position.set(
          ahead,
          Math.max(land(ahead, s.z) + 2.2, y + 3.2),
          s.z * 0.82,
        );
        camera.rotation.set(-slope * 0.6 - 0.08, Math.PI / 2, 0, "YXZ");
      }
      const fov = reduced ? 67 : 62 + s.speed * 0.55;
      if (Math.abs(fov - camera.fov) > 0.05) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    },
    hud() {
      const s = game.state,
        gap = Math.max(0, Math.round(s.x - s.front));
      return {
        left:
          rides[pick[0]].name +
          " · " +
          Math.max(0, Math.round(end - s.x)) +
          " m to safety · Lava " +
          gap +
          " m behind",
        message: s.won
          ? "Safe ground"
          : s.done
            ? s.why
            : s.burning
              ? "Lava · Get back to the trail"
              : gap < 16
                ? "Lava right behind you"
                : s.time < 3
                  ? "Ride"
                  : "",
        bars: [
          { name: "Health", value: s.hp / game.ride.hp },
          { name: "Sprint", value: s.stamina },
        ],
        flash: Math.min(1, s.flash * 1.6),
      };
    },
    hum() {
      const gap = game.state.x - game.state.front;
      return [31, 0.05 + 0.22 * Math.max(0, 1 - gap / 70)];
    },
    result() {
      const s = game.state;
      if (!s.done) return;
      if (!s.won)
        return {
          title: s.why,
          lines: [
            Math.round(((s.x - begin) / (end - begin)) * 100) +
              "% of the way after " +
              s.time.toFixed(0) +
              " s",
          ],
        };
      const r = record("escape-" + pick[0], Number(s.time.toFixed(1)), true);
      return {
        title: "You escaped Ember Peak",
        lines: [
          "Time " + s.time.toFixed(1) + " s · Best " + r.best.toFixed(1) + " s",
          "Lava " + Math.round(s.x - s.front) + " m behind",
        ],
        medal: 18,
      };
    },
    info: () => ({
      x: game.state.x,
      z: game.state.z,
      hp: game.state.hp,
      gap: game.state.x - game.state.front,
      speed: game.state.speed,
      stage: game.state.done,
    }),
    dispose() {
      hold();
      player.dispose();
      mounts.forEach((m) => m.rig.dispose());
      herd.forEach((a) => a.dispose());
      for (const m of cracks) m.geometry.dispose();
      for (const g of [sheet, rock, log, crack, target]) g.dispose();
      for (const m of [magma, stone, bark, lava, rim, warn, fire]) m.dispose();
      for (const f of falls) (f.ball.material as T.Material).dispose();
      rocks.dispose();
      logs.dispose();
      env.dispose();
    },
  };
}
