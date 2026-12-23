import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Fall } from "./falls";
import { stepped, type Walker } from "./undead";
import { geometry, looks, read, tailored, type Body } from "./undead-body";
import {
  bake,
  bone,
  bones,
  clips,
  frames,
  grips,
  limp,
  rowSize,
  type Clip,
} from "./undead-pose";

let bodies: Body[];
beforeAll(async () => {
  const load = async (name: string) => {
    const file = readFileSync("public/models/" + name + ".glb");
    const gltf = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(new Uint8Array(file).buffer, "");
    return read(gltf.scene);
  };
  const models = {
    commuter: await load("commuter"),
    local: await load("local"),
  };
  bodies = looks.map((l) => tailored(l, models[l.from]));
});
const table = (b: Body) => {
  const out = new Float32Array(clips.length * frames * rowSize);
  return { data: out, strides: bake(b.frame, out, 0) };
};
function moved(data: Float32Array, row: number, b: number, p: T.Vector3) {
  const o = row * rowSize + b * 12;
  return [0, 4, 8].map(
    (r) =>
      data[o + r] * p.x +
      data[o + r + 1] * p.y +
      data[o + r + 2] * p.z +
      data[o + r + 3],
  );
}
describe("infected bodies", () => {
  it("builds thirteen people that get simpler with distance", () => {
    expect(bodies).toHaveLength(13);
    for (const b of bodies) {
      const faces = b.levels.map((l) => l.faces.length / 3);
      expect(faces).toEqual([...faces].sort((i, j) => j - i));
      expect(faces[0]).toBeLessThan(9500);
      expect(faces[3]).toBeLessThan(1100);
      for (const l of b.levels) {
        const { position, joint, normal } = geometry(l).attributes;
        expect(position.array.every(Number.isFinite)).toBe(true);
        expect(normal.array.every(Number.isFinite)).toBe(true);
        for (let i = 0; i < joint.count; i++) {
          expect(joint.getX(i)).toBeLessThan(bones.length);
          expect(joint.getY(i)).toBeLessThan(bones.length);
        }
      }
    }
  });
  it("keeps the supporting foot planted through every slow walk", () => {
    for (const b of [bodies[0], bodies[1], bodies[5]]) {
      const { data, strides } = table(b);
      for (const clip of [
        "shamble",
        "trudge",
        "reach",
        "stagger",
        "drag",
      ] as Clip[]) {
        const start = clips.indexOf(clip) * frames,
          walk = strides[clips.indexOf(clip)],
          slides: number[] = [];
        const foot = (f: number) =>
          b.frame.soles.map((s) => {
            const [x, y, z] = moved(data, start + (f % frames), s.bone, s.at);
            return { x, y, z: z + (f / frames) * walk };
          });
        for (let f = 0; f < frames; f++) {
          const now = foot(f),
            next = foot(f + 1);
          const low = Math.min(...now.map((p) => p.y));
          expect(low).toBeGreaterThan(-0.001);
          expect(low).toBeLessThan(0.004);
          // At least one low heel or toe has to stay where it is.
          slides.push(
            Math.min(
              ...now.map((p, i) =>
                p.y < 0.03 && next[i].y < 0.03
                  ? Math.hypot(next[i].x - p.x, next[i].z - p.z)
                  : Infinity,
              ),
            ),
          );
        }
        // Slip over a whole cycle against the distance walked.
        const slip = slides.reduce((a, c) => a + c, 0) / walk;
        expect(slip, b.look.name + " " + clip).toBeLessThan(0.18);
        expect(walk).toBeGreaterThan(0.4);
      }
    }
  });
  // Metres per cycle in the order of `clips`.
  const lengths = [0.8, 1.2, 1.4, 0.75, 0.8, 1.9, 2.7, 0, 0];
  it("advances steps only with the ground covered", () => {
    const start = (): Walker => ({
      x: 0,
      z: 0,
      phase: 0,
      speed: 0,
      from: "idle",
      to: "idle",
      mix: 1,
      bite: 0,
      seen: 0,
    });
    const go = (speed: number, dt = 1 / 60) => {
      const w = start();
      for (let i = 1; i <= Math.round(4 / dt); i++)
        stepped(w, 0, i * dt * speed, dt, 0, lengths, 1, 0.3, false);
      return w;
    };
    expect(go(0).to).toBe("idle");
    expect(["shamble", "trudge", "stagger", "drag", "reach"]).toContain(
      go(0.86).to,
    );
    expect(go(2.4).to).toBe("lope");
    expect(go(4).to).toBe("run");
    const w = go(0.86),
      { phase } = w;
    stepped(w, w.x, w.z, 1 / 60, 0, lengths, 1, 0.3, false);
    expect(w.phase).toBeCloseTo(phase, 6);
    // A respawn far away never spins the legs.
    stepped(w, 60, 60, 1 / 60, 0, lengths, 1, 0.3, true);
    expect(w.phase).toBeCloseTo(phase, 6);
    expect(w.bite).toBeGreaterThan(0);
  });
  it("drops limp bodies onto the ground in one piece", () => {
    const out = new Float32Array(rowSize);
    for (const b of bodies) {
      const fall = new Fall(),
        rest = grips(b.frame);
      fall.start(
        {
          points: rest.map((p) => p.clone()),
          rest,
          scale: 1,
          yaw: 0,
          speed: 1,
          kind: 0,
          id: 3,
          coat: 1,
        },
        {
          cause: "bullet",
          zone: "body",
          x: 0,
          y: 1.3,
          z: 0,
          dx: 0,
          dz: -1,
          side: 0,
          power: 1,
        },
        "crumple",
        () => 0.5,
      );
      // The first frame matches the pose the body had when it was hit.
      limp(b.frame, fall.points, out, 0);
      b.frame.joints.forEach((p, i) =>
        expect(
          p.distanceTo(new T.Vector3(...moved(out, 0, i, p))),
        ).toBeLessThan(0.1),
      );
      while (!fall.asleep) fall.step();
      limp(b.frame, fall.points, out, 0);
      expect(out.every(Number.isFinite)).toBe(true);
      const at = b.frame.joints.map(
        (p, i) => new T.Vector3(...moved(out, 0, i, p)),
      );
      expect(Math.min(...at.map((p) => p.y))).toBeGreaterThan(0.049);
      expect(at[bone.Head].y).toBeLessThan(0.6);
      expect(at[bone.UpperArmL].distanceTo(at[bone.LowerArmL])).toBeCloseTo(
        b.frame.joints[bone.UpperArmL].distanceTo(
          b.frame.joints[bone.LowerArmL],
        ),
        3,
      );
    }
  });
});
