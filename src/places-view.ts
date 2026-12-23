import * as T from "three";
import { model } from "./assets";
import { parts } from "./parts";
import { actor } from "./street-life";
import { goods, type Key, type Place } from "./places";
import { bench, dance, jog } from "./moves";
import type { Gallery } from "./pastimes";
// Everything in the city buildings that moves: people, lights, bar, bag and
// targets. It exists only while a visitor is close.
type Act = "stand" | "talk" | "dance" | "lift" | "run" | "play" | "mix";
type Person = { u: number; v: number; yaw: number; act: Act; y?: number };
const W = -Math.PI / 2,
  E = Math.PI / 2,
  N = Math.PI,
  S = 0;
export const cast: Record<Key, Person[]> = {
  market: [
    { u: 8.35, v: 8.2, yaw: W, act: "talk" },
    { u: -5.8, v: -3.4, yaw: E, act: "play" },
    { u: 6, v: -2.2, yaw: W, act: "play" },
    { u: 2.9, v: 9.3, yaw: 2.4, act: "stand" },
  ],
  gym: [
    { u: 0, v: -7.4, yaw: 0, act: "lift" },
    { u: 7.5, v: -1, yaw: W, act: "run", y: 0.23 },
    { u: -7.4, v: 8.9, yaw: N, act: "talk" },
    { u: 7.5, v: -7, yaw: W, act: "run", y: 0.23 },
    { u: -4.6, v: 3.6, yaw: 0.6, act: "stand" },
  ],
  club: [
    { u: 0, v: -8.9, yaw: S, act: "mix" },
    { u: -9.9, v: 1.4, yaw: E, act: "talk" },
    { u: -2.9, v: -2.8, yaw: 0.5, act: "dance" },
    { u: 2.8, v: -2.6, yaw: -0.4, act: "dance" },
    { u: -2.4, v: 1.4, yaw: 0.9, act: "dance" },
    { u: 2.6, v: 1.2, yaw: -0.9, act: "dance" },
    { u: 0.6, v: -4.6, yaw: 0, act: "dance" },
    { u: 6.6, v: 3.6, yaw: 1.9, act: "talk" },
  ],
  arcade: [
    { u: 8.4, v: -6.75, yaw: E, act: "play" },
    { u: -8.4, v: -6.75, yaw: W, act: "play" },
    { u: 0.6, v: -9.6, yaw: S, act: "talk" },
    { u: -4.6, v: 7.8, yaw: N, act: "play" },
  ],
  mall: [
    { u: -12, v: -7.6, yaw: S, act: "talk" },
    { u: -20.2, v: -7.4, yaw: -0.5, act: "talk" },
    { u: 23.5, v: -9.4, yaw: S, act: "talk" },
    { u: 7.4, v: 0.8, yaw: E, act: "talk" },
    { u: 8.5, v: 0.8, yaw: W, act: "stand" },
    { u: -7, v: -4.2, yaw: N, act: "stand" },
    { u: 4.7, v: -6.6, yaw: N, act: "play" },
    { u: -11.5, v: 0.8, yaw: 0.4, act: "stand" },
  ],
  range: [{ u: 9.6, v: 6.4, yaw: W, act: "talk" }],
};
const shirts = [
  0x2d8fa8, 0xd9632f, 0x7a3fb0, 0xe0b03a, 0x3f8f58, 0xc93a62, 0xe8e6df,
  0x28467e,
];
export type Show = {
  // Beats of the music, for lights and dancers.
  beat: number;
  dt: number;
  time: number;
  // Height of the bar above the chest, 0 to 1.
  lift: number;
  // Seconds since the last punch.
  punch: number;
  // Goods that are still on the list.
  wanted: string[];
  gallery?: Gallery;
  low: boolean;
};
export function placesView(place: Place, scene: T.Scene) {
  const root = new T.Group(),
    mine: { dispose(): void }[] = [];
  root.position.set(place.x, 0, place.z);
  scene.add(root);
  let gone = false;
  const keep = <A extends { dispose(): void }>(a: A) => (mine.push(a), a);
  const crew: { who: Person; i: number; item: ReturnType<typeof actor> }[] = [];
  const members = cast[place.key];
  members.forEach((who, i) => {
    model(i % 2 ? "local" : "commuter")
      .then((m) => {
        if (gone) return;
        const item = actor(m.root);
        const h = 0.94 + ((i * 7) % 5) * 0.018;
        m.root.scale.setScalar(h);
        item.cloth.forEach((c, j) =>
          c.color.setHex(
            shirts[(i * 3 + j * 5 + place.key.length) % shirts.length],
          ),
        );
        item.skin.forEach((c) =>
          c.color.setHex([0xb57550, 0xf5b68b, 0x89523c, 0xe5a17a][(i + 1) % 4]),
        );
        // The roof keeps the sun off them.
        m.root.traverse((o) => (o.castShadow = false));
        root.add(m.root);
        crew.push({ who, i, item });
      })
      .catch(() => {});
  });
  const steps: ((s: Show) => void)[] = [];
  const at = new T.Vector3(),
    pose = new T.Object3D(),
    hue = new T.Color();
  // The bar of the free bench.
  let bar: T.Group | undefined;
  if (place.key === "gym") {
    const barbell = () => {
      const g = new T.Group(),
        b = parts(g);
      for (const [w, r, c] of [
        [0.95, 0.44, 0x1c1f23],
        [0.87, 0.38, 0xa8321f],
      ] as const)
        for (const s of [-1, 1])
          for (let k = 0; k < 4; k++)
            b.box(
              0,
              0,
              s * w,
              r * 0.92,
              r * 0.38,
              0.07,
              c,
              0,
              (k * Math.PI) / 4,
            );
      b.box(0, 0, 0, 0.045, 0.045, 2.2, 0xaab4ba);
      const m = b.finish();
      m.castShadow = true;
      keep(m.geometry);
      keep(m.material as T.Material);
      root.add(g);
      return g;
    };
    bar = barbell();
    const spare = barbell();
    const bag = new T.Group();
    bag.position.set(7.6, 3, 4.9);
    const leather = keep(
        new T.MeshStandardMaterial({ color: 0x5e1d16, roughness: 0.5 }),
      ),
      metal = keep(
        new T.MeshStandardMaterial({ color: 0x8d959a, roughness: 0.4 }),
      ),
      body = new T.Mesh(
        keep(new T.CapsuleGeometry(0.21, 0.95, 6, 18)),
        leather,
      ),
      chain = new T.Mesh(keep(new T.CylinderGeometry(0.02, 0.02, 0.9)), metal);
    body.position.y = -1.62;
    chain.position.y = -0.45;
    body.castShadow = true;
    bag.add(body, chain);
    root.add(bag);
    let swing = 0,
      speed = 0,
      last = 9;
    steps.push((s) => {
      bar!.position.set(-8, 0.98 + s.lift * 0.3, -4);
      spare.position.set(-8, 1.12 + 0.17 * Math.sin(s.time * 2), -7.4);
      if (s.punch < last) speed += 2.1;
      last = s.punch;
      speed += (-swing * 26 - speed * 1.6) * s.dt;
      swing += speed * s.dt;
      bag.rotation.x = -swing * 0.22;
    });
  }
  if (place.key === "club") {
    const tiles = new T.InstancedMesh(
      keep(new T.BoxGeometry(1.1, 0.04, 1.1)),
      keep(new T.MeshBasicMaterial({ color: 0xffffff })),
      64,
    );
    for (let i = 0; i < 64; i++) {
      pose.position.set((i % 8) * 1.17 - 4.1, 0.07, (i >> 3) * 1.17 - 5.3);
      pose.updateMatrix();
      tiles.setMatrixAt(i, pose.matrix);
      tiles.setColorAt(i, hue);
    }
    root.add(tiles);
    const beams: T.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const m = keep(
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
          uniforms: { tint: { value: new T.Color() }, power: { value: 0.3 } },
          vertexShader: `varying float down;varying vec3 n,e;
void main(){down=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
          fragmentShader: `varying float down;varying vec3 n,e;uniform vec3 tint;uniform float power;
void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(tint,power*f*f*down*down);}`,
        }),
      );
      const beam = new T.Mesh(
        keep(
          new T.CylinderGeometry(0.06, 0.95, 5.2, 18, 1, true).translate(
            0,
            -2.6,
            0,
          ),
        ),
        m,
      );
      beam.position.set((i % 3) * 5 - 5, 4.15, i < 3 ? -5.4 : 3);
      root.add(beam);
      beams.push(beam);
    }
    const ball = new T.Mesh(
      keep(new T.IcosahedronGeometry(0.46, 3)),
      keep(
        new T.MeshStandardMaterial({
          color: 0xdfe6ff,
          metalness: 0.6,
          roughness: 0.2,
          flatShading: true,
          emissive: 0x5a5f8a,
        }),
      ),
    );
    ball.position.set(0, 3.65, -1.2);
    root.add(ball);
    // Points of light from the mirror ball wander over the walls and floor.
    const sparks = new T.InstancedMesh(
      keep(new T.CircleGeometry(0.1, 8)),
      keep(
        new T.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.5,
          blending: T.AdditiveBlending,
          depthWrite: false,
          side: T.DoubleSide,
        }),
      ),
      70,
    );
    sparks.frustumCulled = false;
    root.add(sparks);
    steps.push((s) => {
      const b = Math.floor(s.beat),
        pulse = 1 - (s.beat - b);
      for (let i = 0; i < 64; i++) {
        const x = i % 8,
          y = i >> 3,
          ring = Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)),
          on =
            b % 16 < 8
              ? (x + y + b) % 2
              : Math.abs(ring - 0.5 - (b % 4)) < 0.6
                ? 1
                : 0;
        hue.setHSL(
          (((b * 0.09 + ring * 0.07 + (x - y) * 0.012) % 1) + 1) % 1,
          0.9,
          on ? 0.3 + 0.24 * pulse : 0.08,
        );
        tiles.setColorAt(i, hue);
      }
      tiles.instanceColor!.needsUpdate = true;
      beams.forEach((m, i) => {
        const u = (m.material as T.ShaderMaterial).uniforms;
        u.tint.value.setHSL((b * 0.13 + i * 0.17) % 1, 1, 0.6);
        u.power.value = 0.16 + 0.34 * pulse;
        m.rotation.set(
          0.42 * Math.sin(s.time * 0.8 + i * 1.3) * (i < 3 ? -1 : 1),
          0,
          0.5 * Math.sin(s.time * 0.6 + i * 2.1),
        );
        m.visible = !s.low || i % 2 === 0;
      });
      ball.rotation.y = s.time * 0.5;
      for (let i = 0; i < 70; i++) {
        const a = s.time * 0.5 + i * 2.4,
          tilt = -0.55 + ((i * 0.37) % 1) * 0.9,
          dx = Math.cos(a),
          dz = Math.sin(a);
        // Where a ray from the ball meets the room.
        const far = Math.min(
          10.7 / Math.abs(dx),
          (dz < 0 ? 9 : 11.4) / Math.abs(dz),
          tilt < 0 ? 3.55 / -tilt : 0.95 / Math.max(0.01, tilt),
        );
        pose.position.set(dx * far, 3.65 + tilt * far, -1.2 + dz * far);
        pose.lookAt(root.position.x, 3.65, root.position.z - 1.2);
        if (pose.position.y < 0.2) pose.rotation.set(-Math.PI / 2, 0, 0);
        pose.updateMatrix();
        sparks.setMatrixAt(i, pose.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
      pose.rotation.set(0, 0, 0);
    });
  }
  if (place.key === "market") {
    const marks = goods.map((g) => {
      const mark = new T.Mesh(
        keep(new T.OctahedronGeometry(0.24)),
        keep(new T.MeshBasicMaterial({ color: g.color })),
      );
      const ring = new T.Mesh(
        keep(new T.RingGeometry(0.55, 0.75, 28).rotateX(-Math.PI / 2)),
        keep(
          new T.MeshBasicMaterial({
            color: 0xffe27a,
            transparent: true,
            opacity: 0.85,
          }),
        ),
      );
      root.add(mark, ring);
      return { g, mark, ring };
    });
    steps.push((s) => {
      for (const { g, mark, ring } of marks) {
        mark.visible = ring.visible = s.wanted.includes(g.name);
        mark.position.set(g.u, 2.5 + 0.12 * Math.sin(s.time * 4), g.v);
        mark.rotation.y = s.time * 2;
        ring.position.set(g.u, 0.08, g.v);
      }
    });
  }
  const holes: { u: number; y: number; v: number }[] = [];
  let scars: T.InstancedMesh | undefined;
  if (place.key === "range") {
    const face = keep(targetFace());
    const paper = keep(
        new T.MeshStandardMaterial({ map: face, roughness: 0.9 }),
      ),
      post = keep(new T.MeshStandardMaterial({ color: 0x55483a })),
      disc = keep(new T.CylinderGeometry(1, 1, 0.05, 32).rotateX(Math.PI / 2)),
      pole = keep(new T.BoxGeometry(0.06, 1, 0.05));
    const boards = Array.from({ length: 6 }, () => {
      const g = new T.Group(),
        d = new T.Mesh(disc, [post, paper, post]),
        s = new T.Mesh(pole, post);
      d.castShadow = true;
      g.add(d, s);
      root.add(g);
      return { g, d, s };
    });
    scars = new T.InstancedMesh(
      keep(new T.CircleGeometry(0.035, 7)),
      keep(
        new T.MeshBasicMaterial({
          color: 0x0b0b0b,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
      ),
      60,
    );
    scars.count = 0;
    scars.frustumCulled = false;
    root.add(scars);
    steps.push((s) => {
      const list = s.gallery?.boards;
      boards.forEach(({ g, d, s: stand }, i) => {
        const b = list?.[i];
        // Four practice boards stand ready while no round is running.
        const rest = !s.gallery && i < 4;
        g.visible = !!b || rest;
        if (!g.visible) return;
        const y = b?.y ?? 1.5,
          r = b?.r ?? 0.45,
          u = b ? s.gallery!.where(b) : i * 5.37 - 8.05,
          v = b?.v ?? [-5, -10, -15, -10][i];
        g.position.set(u, 0, v);
        d.position.y = y;
        d.scale.set(r, r, 1);
        stand.position.set(0, y / 2, -0.05);
        stand.scale.y = y;
        g.rotation.x =
          b?.down === undefined
            ? b
              ? -1.4 * Math.max(0, 1 - (s.gallery!.time - b.born) / 0.18)
              : 0
            : -1.5 * Math.min(1, (s.gallery!.time - b.down) / 0.3);
      });
    });
  }
  return {
    place,
    root,
    // A hole in a wall or a board.
    scar(u: number, y: number, v: number) {
      if (!scars) return;
      holes.push({ u, y, v });
      if (holes.length > 60) holes.shift();
      scars.count = holes.length;
      holes.forEach((h, i) => {
        pose.position.set(h.u, h.y, h.v);
        pose.updateMatrix();
        scars!.setMatrixAt(i, pose.matrix);
      });
      scars.instanceMatrix.needsUpdate = true;
    },
    // Someone else's place at the machine that the player uses is free.
    update(s: Show) {
      for (const step of steps) step(s);
      for (const { who, i, item } of crew) {
        const { root: body, animate } = item,
          t = s.time + i * 3.7;
        body.visible = !s.low || i < 4;
        if (!body.visible) continue;
        body.position.set(who.u, who.y ?? 0.045, who.v);
        body.rotation.set(0, who.yaw, 0);
        if (who.act === "dance") dance(animate, body, s.beat, i);
        else if (who.act === "lift") {
          // Grips are measured in the world, so lift the group's offset in.
          const lift = 0.17 * Math.sin(s.time * 2);
          root.updateMatrixWorld(true);
          benchIn(animate, body, place, {
            x: -8,
            y: 1.12 + lift,
            z: -7.4,
          });
        } else if (who.act === "run")
          jog(
            animate,
            body,
            at.set(who.u, who.y ?? 0, who.v),
            who.yaw,
            s.time * (9.4 + i * 0.3),
            3,
          );
        else if (who.act === "mix") {
          animate(0, 0, 0.12, false, t, 0.75, Math.sin(s.beat / 5) * 0.5);
          animate.set(
            "Head",
            0.1 + 0.2 * Math.abs(Math.sin(Math.PI * s.beat)),
            Math.sin(s.beat / 5) * 0.4,
            0,
          );
        } else if (who.act === "play")
          animate(
            0,
            0,
            0.05,
            false,
            t,
            0.85 + 0.09 * Math.sin(t * 7),
            0.12 * Math.sin(t * 0.7),
            0.12,
          );
        else {
          const talk = who.act === "talk" ? Math.max(0, Math.sin(t * 0.9)) : 0;
          animate(
            0,
            0,
            0,
            false,
            t,
            0,
            0.45 * Math.sin(t * 0.33),
            0.05 * Math.sin(t * 2.1),
            talk * (0.6 + 0.2 * Math.cos(t * 6)),
          );
        }
      }
    },
    dispose() {
      gone = true;
      root.removeFromParent();
      for (const { item } of crew) {
        for (const m of [...item.cloth, ...item.skin]) m.dispose();
        item.root.traverse((m) => {
          if (m instanceof T.SkinnedMesh) m.skeleton.dispose();
        });
      }
      root.traverse((m) => {
        if (m instanceof T.InstancedMesh) m.dispose();
      });
      for (const m of mine) m.dispose();
    },
  };
}
// The bench pose works in world coordinates, people live inside the group.
function benchIn(
  a: Parameters<typeof bench>[0],
  body: T.Object3D,
  place: Place,
  bar: { x: number; y: number; z: number },
) {
  const parent = body.parent!,
    world = { x: place.x + bar.x, y: bar.y, z: place.z + bar.z };
  parent.position.set(0, 0, 0);
  parent.updateMatrixWorld(true);
  bench(a, body, world);
  body.position.x -= place.x;
  body.position.z -= place.z;
  parent.position.set(place.x, 0, place.z);
}
function targetFace() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  // Four rings: ten points in the middle, then eight, six and four.
  for (const [r, color] of [
    [128, "#e9e2cf"],
    [96, "#2f6fb0"],
    [64, "#c23a2b"],
    [32, "#f2c53d"],
  ] as const) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(128, 128, r, 0, 7);
    g.fill();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.center.set(0.5, 0.5);
  t.rotation = Math.PI / 2;
  return t;
}
