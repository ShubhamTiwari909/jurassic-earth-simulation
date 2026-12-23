import * as T from "three";
import { model } from "./assets";
import {
  capacity as fallen,
  joints,
  lifetime,
  type Fall,
  type Start,
} from "./falls";
import {
  cells,
  geometry,
  looks,
  read,
  tailored,
  type Body,
} from "./undead-body";
import {
  bake,
  clips,
  frames,
  grips,
  held,
  limp,
  seconds,
  rowSize,
  type Clip,
} from "./undead-pose";
import { skins, table, uniforms } from "./undead-skin";

// Which bodies each kind can wear, in the order of `strains`, then the bosses.
const wardrobe = [[0, 1], [2], [3], [4], [5], [6], [10], [11], [12]],
  bosses = [7, 8, 9];
// The slow walks each body picks from.
const gaits: Clip[][] = [
  ["shamble", "trudge", "stagger", "drag", "reach"],
  ["shamble", "stagger", "trudge", "drag", "reach"],
  ["reach", "trudge"],
  ["trudge", "stagger"],
  ["reach", "shamble"],
  ["lope"],
  ["drag", "stagger"],
  ["trudge"],
  ["reach"],
  ["lope"],
  ["drag", "trudge"],
  ["trudge"],
  ["shamble", "stagger"],
];
const heights = [1.82, 2.25, 1.72, 1.94, 1.61, 2.01, 2.35, 1.92, 1.76];
// Where each simpler version of a body takes over, in metres.
export const reach = { high: [14, 34, 62], low: [5, 15, 34] } as const;
export type Walker = {
  x: number;
  z: number;
  phase: number;
  speed: number;
  from: Clip;
  to: Clip;
  mix: number;
  bite: number;
  seen: number;
  last?: {
    body: number;
    row: number;
    at: number;
    lean: number;
    roll: number;
    yaw: number;
    tall: number;
    y: number;
  };
};
// Feet stay planted because a step only advances with the ground it covers.
export function stepped(
  w: Walker,
  x: number,
  z: number,
  dt: number,
  body: number,
  strides: number[],
  scale: number,
  seed: number,
  biting: boolean,
  crawling = false,
  // Metres climbed since the last step, or nothing when not climbing.
  rise?: number,
) {
  let moved =
    rise === undefined ? Math.hypot(x - w.x, z - w.z) : Math.abs(rise);
  w.x = x;
  w.z = z;
  if (moved > 2 || dt <= 0) moved = 0;
  if (dt > 0) w.speed += (moved / dt - w.speed) * Math.min(1, dt * 7);
  const list = gaits[body],
    running = w.to === "run" ? 2.5 : 3,
    hurried = w.to === "lope" || w.to === "run" ? 1.45 : 1.75;
  const walk =
    rise !== undefined
      ? "climb"
      : crawling
        ? "crawl"
        : w.speed < (w.to === "idle" ? 0.2 : 0.1)
          ? "idle"
          : w.speed > running
            ? "run"
            : w.speed > hurried
              ? "lope"
              : list[Math.floor(seed * 97) % list.length];
  if (walk !== w.to && w.mix >= 1) {
    w.from = w.to;
    w.to = walk;
    w.mix = 0;
  }
  w.mix = Math.min(1, w.mix + dt * 3.2);
  // Both walks share one cycle while they blend, weighted by their stride.
  const long = (c: Clip) => strides[clips.indexOf(c)] * scale,
    a = long(w.from),
    b = long(w.to),
    span = a && b ? a + (b - a) * w.mix : a || b;
  w.phase += span ? moved / span : 0;
  if (w.to === "idle") w.phase += (dt / seconds.idle) * w.mix;
  w.phase %= 1;
  w.bite =
    biting && !crawling && rise === undefined
      ? w.bite + dt / seconds.attack
      : 0;
  return w;
}
const slots = 16;
export function undead(scene: T.Scene, capacity: number) {
  const count = looks.length,
    motion = table(count * clips.length * frames),
    loose = table(fallen),
    shared = uniforms(motion.texture, loose.texture),
    levels = skins(shared, frames);
  const strides: number[][] = [];
  let bodies: Body[] | undefined,
    disposed = false,
    clock = 0;
  const batches: {
    mesh: T.Mesh<T.InstancedBufferGeometry, T.Material>;
    data: Float32Array;
    buffer: T.InstancedInterleavedBuffer;
    used: number;
  }[] = [];
  function batch(body: Body, detail: number) {
    const g = geometry(body.levels[detail]),
      data = new Float32Array(capacity * slots),
      buffer = new T.InstancedInterleavedBuffer(data, slots);
    buffer.setUsage(T.DynamicDrawUsage);
    ["place", "beat", "trait", "mood"].forEach((name, i) =>
      g.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, i * 4)),
    );
    const { position, joint } = g.attributes,
      face = new Float32Array(position.count * 4),
      mouth = body.look.mouth ?? 1;
    for (let i = 0; i < position.count; i++)
      face.set(
        [
          position.getX(i),
          position.getY(i) - body.eye.y,
          position.getZ(i) - body.eye.z,
          joint.getW(i) === 0 && position.getY(i) > body.eye.y - 0.14
            ? mouth
            : 0,
        ],
        i * 4,
      );
    g.setAttribute("face", new T.BufferAttribute(face, 4));
    g.instanceCount = 0;
    const mesh = new T.Mesh(g, levels[Math.min(2, detail)].look as T.Material);
    mesh.customDepthMaterial = levels[Math.min(2, detail)].shade;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.castShadow = detail < 3;
    mesh.visible = false;
    scene.add(mesh);
    batches.push({ mesh, data, buffer, used: 0 });
  }
  async function load() {
    const [commuter, local] = await Promise.all(
      ["commuter", "local"].map(async (n) => read((await model(n)).root)),
    );
    const made: Body[] = [];
    for (let i = 0; i < count; i++) {
      // Let the menu breathe between bodies.
      await new Promise((r) => setTimeout(r));
      if (disposed) return;
      const look = looks[i],
        body = tailored(look, look.from === "local" ? local : commuter);
      strides[i] = bake(
        body.frame,
        motion.data,
        i * clips.length * frames * rowSize,
      );
      for (let k = 0; k < cells.length; k++) batch(body, k);
      made.push(body);
    }
    motion.texture.needsUpdate = true;
    bodies = made;
  }
  // Settles either way. Simple bodies stand in after a failed or slow download.
  const loaded = Promise.race([
    load().catch((e) => console.warn("Using simple infected bodies", e)),
    new Promise<void>((r) => setTimeout(r, 10000)),
  ]);
  const walkers = new WeakMap<object, Walker>();
  function put(
    body: number,
    detail: number,
    values: (out: Float32Array, at: number) => void,
  ) {
    const b = batches[body * cells.length + detail];
    if (b.used >= capacity) return;
    values(b.data, b.used++ * slots);
  }
  const row = (body: number, clip: Clip) =>
    (body * clips.length + clips.indexOf(clip)) * frames;
  const local = Array.from({ length: joints.length }, () => new T.Vector3());
  const rows: (Fall | undefined)[] = [],
    bend = new T.Euler(),
    place = new T.Vector3();
  let step = 0,
    moved = false;
  function who(kind: number, id: number, boss?: number) {
    const seed = (id * 0.61803 + 0.137) % 1,
      options = wardrobe[kind];
    return {
      seed,
      body:
        boss === undefined
          ? options[Math.floor(seed * 41) % options.length]
          : bosses[boss],
      tall:
        (heights[kind] / 1.82) *
        (boss === undefined ? 0.95 + 0.1 * ((seed * 13) % 1) : 2.2),
    };
  }
  return {
    loaded,
    get ready() {
      return !!bodies;
    },
    begin(now: number, dark: number, gore: number) {
      step = Math.max(0, Math.min(0.1, now - clock));
      clock = now;
      moved = false;
      shared.gore.value = gore;
      shared.dark.value = dark;
      shared.pulse.value = Math.sin(now * 3.1);
      for (const b of batches) b.used = 0;
    },
    add(
      e: { x: number; z: number; kind: number; crawl?: boolean },
      {
        id,
        y,
        yaw,
        distance,
        hit,
        flinch,
        biting,
        low,
        visible,
        member,
        spore,
        boss,
        climbing = false,
      }: {
        id: number;
        // Height of the ground under the feet.
        y: number;
        yaw: number;
        distance: number;
        hit: number;
        // Radians a hit bends the body forwards and to the side.
        flinch: [number, number];
        biting: boolean;
        low: boolean;
        visible: boolean;
        member: boolean;
        spore?: boolean;
        boss?: number;
        climbing?: boolean;
      },
    ) {
      if (!bodies) return;
      const { seed, body, tall } = who(e.kind, id, boss);
      let w = walkers.get(e);
      if (!w) {
        w = {
          x: e.x,
          z: e.z,
          phase: seed,
          speed: 0,
          from: "idle",
          to: "idle",
          mix: 1,
          bite: 0,
          seen: clock,
        };
        walkers.set(e, w);
      }
      stepped(
        w,
        e.x,
        e.z,
        step,
        body,
        strides[body],
        tall,
        seed,
        biting,
        e.crawl,
        climbing ? y - (w.last?.y ?? y) : undefined,
      );
      const lunge = Math.min(1, w.bite * 6),
        at = w.phase * frames,
        // Everyone carries their weight differently. Crawlers lie flat.
        flat = e.crawl || climbing,
        lean = flat ? 0 : 0.16 * ((seed * 53) % 1) - 0.04 + flinch[0],
        roll = flat ? 0 : 0.22 * (((seed * 71) % 1) - 0.5) + flinch[1];
      w.last = {
        body,
        row: row(body, lunge > 0.5 ? "attack" : w.mix < 0.5 ? w.from : w.to),
        at: lunge > 0.5 ? (w.bite % 1) * frames : at,
        lean,
        roll,
        yaw,
        tall,
        y,
      };
      if (!visible) return;
      const near = low ? reach.low : reach.high,
        detail =
          boss !== undefined ? 0 : near.filter((m) => distance >= m).length;
      // The simplest bodies play one walk, so they show the stronger one.
      const single = detail > 1 && w.mix < 0.5 ? w.from : w.to;
      put(body, detail, (out, o) => {
        out[o] = e.x;
        out[o + 1] = y;
        out[o + 2] = e.z;
        out[o + 3] = yaw;
        out[o + 4] = row(body, single);
        out[o + 5] = at;
        out[o + 6] = row(body, lunge ? "attack" : w.from);
        out[o + 7] = lunge ? (w.bite % 1) * frames : at;
        out[o + 8] = lunge || 1 - w.mix;
        out[o + 9] = tall;
        out[o + 10] = 0.94 + 0.13 * ((seed * 29) % 1);
        out[o + 11] = seed;
        out[o + 12] = lean;
        out[o + 13] = roll;
        out[o + 14] =
          (body < 2 ? 0 : body - 1) + (member ? 16 : 0) + (spore ? 32 : 0);
        out[o + 15] = hit;
      });
    },
    // The pose on screen, ready to fall. Only bodies drawn before have one.
    launch(
      e: object,
    ): Pick<Start, "points" | "rest" | "scale" | "speed"> | undefined {
      const w = walkers.get(e),
        l = w?.last;
      if (!bodies || !w || !l) return;
      const { frame } = bodies[l.body],
        c = Math.cos(l.yaw),
        s = Math.sin(l.yaw),
        points = held(
          frame,
          motion.data,
          l.row + (Math.floor(l.at) % frames),
          joints.map(() => new T.Vector3()),
        );
      for (const p of points) {
        // The same bend the shader adds above the hips.
        const k = T.MathUtils.smoothstep(p.y, 0.75, 1.5);
        p.y -= 0.85;
        p.applyEuler(bend.set(l.lean * k, 0, l.roll * k, "ZYX"));
        p.y += 0.85;
        p.set(p.x * c + p.z * s, p.y, p.z * c - p.x * s)
          .multiplyScalar(l.tall)
          .add(place.set(w.x, l.y, w.z));
      }
      return { points, rest: grips(frame), scale: l.tall, speed: w.speed };
    },
    fall(
      a: Fall,
      slot: number,
      distance: number,
      low: boolean,
      visible: boolean,
    ) {
      if (!bodies || a.age >= lifetime + 1.5) return;
      const { body, seed } = who(a.kind, a.id, a.boss),
        hips = a.points[0];
      if (a.fresh || rows[slot] !== a) {
        a.points.forEach((p, i) =>
          local[i]
            .copy(p)
            .sub(hips)
            .divideScalar(a.scale)
            .setY(p.y / a.scale),
        );
        limp(bodies[body].frame, local, loose.data, slot * rowSize);
        rows[slot] = a;
        a.fresh = false;
        moved = true;
      }
      if (!visible) return;
      const near = low ? reach.low : reach.high;
      put(body, near.filter((m) => distance >= m).length, (out, o) => {
        out.fill(0, o, o + slots);
        out[o] = hips.x;
        // Old bodies sink into the ground.
        out[o + 1] = -Math.max(0, a.age - lifetime) * 0.4 * a.scale;
        out[o + 2] = hips.z;
        out[o + 4] = -slot - 1;
        out[o + 9] = a.scale;
        out[o + 10] = 1;
        out[o + 11] = seed;
        out[o + 14] =
          (body < 2 ? 0 : body - 1) + (a.member ? 16 : 0) + (a.spore ? 32 : 0);
        out[o + 15] = -1;
      });
    },
    end() {
      if (moved) loose.texture.needsUpdate = true;
      let drawn = 0;
      for (const b of batches) {
        b.mesh.visible = b.used > 0;
        b.mesh.geometry.instanceCount = b.used;
        drawn += b.used;
        if (!b.used) continue;
        b.buffer.clearUpdateRanges();
        b.buffer.addUpdateRange(0, b.used * slots);
        b.buffer.needsUpdate = true;
      }
      scene.userData.undead = drawn;
    },
    dispose() {
      disposed = true;
      motion.texture.dispose();
      loose.texture.dispose();
      for (const l of levels) {
        l.look.dispose();
        l.shade.dispose();
      }
      for (const b of batches) b.mesh.geometry.dispose();
    },
  };
}
