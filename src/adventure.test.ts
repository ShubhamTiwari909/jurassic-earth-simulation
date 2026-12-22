import { afterEach, describe, expect, it, vi } from "vitest";
import * as T from "three";
import { brood, nests } from "./nests";
import { count, runner } from "./stampede";
import { advance, begin, radius, rings } from "./rings";
import { soar, validAir } from "./soaring";
import { develop, filters, framed } from "./photo";
import { readGuide, species } from "./guide";
import { territory } from "./ecology";
import { activity, molten } from "./eruption";
import { initial, type Pose } from "./navigation";
import { height, river } from "./geo";
import { homes } from "./bond";
import { create } from "./earth";

const dt = 1 / 60;
afterEach(() => vi.unstubAllGlobals());
describe("nests", () => {
  it("fit into existing clearings without moving any tree", () => {
    // Node has no canvas. Only leaf painting needs one.
    const context = new Proxy({}, { get: () => () => {} });
    vi.stubGlobal("document", {
      createElement: () => ({ getContext: () => context }),
    });
    const forest = create(new T.Scene());
    for (const n of nests)
      for (const [x, z] of [
        [n.x, n.z],
        [n.x + 3.3, n.z + 2.2],
      ])
        for (const a of [-100, 0, 100])
          for (const b of [-100, 0, 100]) {
            const tile = forest.tile(
              Math.floor(x / 100) * 100 + 50 + a,
              Math.floor(z / 100) * 100 + 50 + b,
              true,
            );
            for (const q of tile.blocks)
              expect(
                Math.hypot(
                  Math.max(0, Math.abs(q.x - x) - q.w / 2),
                  Math.max(0, Math.abs(q.z - z) - q.d / 2),
                ),
              ).toBeGreaterThan(2.5);
            tile.dispose();
          }
  }, 30000);
  it("sit on dry open ground away from residents", () => {
    for (const n of nests) {
      expect(height("earth", n.x, n.z)).toBeGreaterThan(0.3);
      expect(Math.abs(n.x - river(n.z))).toBeGreaterThan(12);
      for (const h of homes)
        expect(Math.hypot(h.x - n.x, h.z - n.z)).toBeGreaterThan(6);
    }
  });
  it("hatchlings approach a visitor and hide in the nest when afraid", () => {
    const b = brood(nests[0]),
      far = { x: 500, z: 500 },
      p = { x: nests[0].x + 5, z: nests[0].z };
    const run = (q: typeof far, afraid: boolean) => {
      for (let i = 0; i < 600; i++) b.step(i * dt, dt, q, afraid);
      return b.chicks.map((c) => Math.hypot(c.x - q.x, c.z - q.z));
    };
    run(far, false);
    for (const c of b.chicks)
      expect(Math.hypot(c.x - nests[0].x, c.z - nests[0].z)).toBeLessThan(4);
    for (const d of run(p, false)) {
      expect(d).toBeLessThan(3);
      expect(d).toBeGreaterThan(0.4);
    }
    run(p, true);
    for (const c of b.chicks)
      expect(Math.hypot(c.x - nests[0].x, c.z - nests[0].z)).toBeLessThan(0.6);
  });
});

describe("stampede", () => {
  it("runs through the lane, avoids lava and people and returns in time", () => {
    const visitor = { x: -2200, z: 0 };
    let fled = 0,
      fastest = 0;
    for (let i = 0; i < count; i++) {
      let last = runner(i, 0, visitor, activity(0, 7));
      for (let t = 0.1; t < 400; t += 0.1) {
        const e = activity(t, 7),
          q = runner(i, t, visitor, e);
        fastest = Math.max(
          fastest,
          Math.hypot(q.x - last.x, q.z - last.z) / 0.1,
        );
        expect(Math.hypot(q.x - visitor.x, q.z - visitor.z)).toBeGreaterThan(
          1.4,
        );
        expect(molten(q.x, q.z, e.surge)).toBe(false);
        if (q.fleeing) fled++;
        last = q;
      }
    }
    expect(fled).toBeGreaterThan(0);
    // No teleport when one eruption hands over to the next.
    expect(fastest).toBeLessThan(28);
  });
  it("makes the prairie packs run together", () => {
    const p = territory(0, 0);
    for (let i = 0; i < 900; i++) p.step(i * dt, dt, true);
    expect(p.herd.every((a) => a.flee)).toBe(true);
    expect(p.herd.every((a) => Math.hypot(a.x, a.z + 10) < 26)).toBe(true);
    expect(p.herd.some((a) => Math.hypot(a.x, a.z + 10) > 12)).toBe(true);
  });
});

describe("gorge rings", () => {
  function fly(
    aim: (r: (typeof rings)[number]) => { x: number; y: number; z: number },
  ) {
    const p: Pose = { ...initial(), x: 0, z: 800 },
      run = begin(p);
    let hits = 0;
    for (let i = 0; i < 60 * 180; i++) {
      const q = aim(rings[run.next]),
        a = p.air!,
        want = Math.atan2(p.x - q.x, p.z - q.z),
        turn = Math.atan2(
          Math.sin(a.heading - want),
          Math.cos(a.heading - want),
        );
      p.pitch = Math.max(-1, Math.min(1, (q.y - a.y) * 0.08 - 0.17));
      const from = { x: p.x, z: p.z };
      soar(p, dt, 0, Math.max(-1, Math.min(1, turn * 2.2)), () => false);
      expect(validAir(p.air!)).toBe(true);
      const result = advance(run, from, p, dt);
      if (
        result === "hit" ||
        (result === "done" && hits + run.missed < rings.length)
      )
        hits += result === "hit" || run.missed + hits < rings.length ? 1 : 0;
      if (result === "done") return { run, hits };
    }
    throw Error("never finished, at ring " + run.next);
  }
  it("can be flown without a miss on the existing pterosaur", () => {
    const { run } = fly((r) => r);
    expect(run.missed).toBe(0);
    expect(run.time).toBeGreaterThan(20);
    expect(run.time).toBeLessThan(70);
  });
  it("adds a penalty for rings passed outside", () => {
    const { run } = fly((r) => ({
      x: r.x + r.nz * (radius + 14),
      y: r.y,
      z: r.z - r.nx * (radius + 14),
    }));
    expect(run.missed).toBeGreaterThan(8);
  });
});

describe("photographs", () => {
  const camera = new T.PerspectiveCamera(67, 1.6, 0.18, 2500);
  camera.position.set(0, 2, 0);
  const flat = () => 0;
  it("records only subjects that are framed, close and unobstructed", () => {
    const at = (id: number, x: number, z: number, size = 2) => ({
      id,
      x,
      y: 1.5,
      z,
      size,
    });
    const list = [
      at(0, 0, -12),
      at(1, 0, 12),
      at(2, 0, -85, 1),
      at(3, 60, -10),
      at(4, 1, -200, 9),
    ];
    expect([...framed(camera, list, flat)]).toEqual([0]);
    expect(
      framed(camera, list, (_, z) => (z < -5 && z > -8 ? 6 : 0)).size,
    ).toBe(0);
  });
  it("applies the same looks to the saved pixels", () => {
    const shade = (name: string) => {
      const px = new Uint8ClampedArray([200, 100, 50, 255]);
      develop(px, filters.find((f) => f.name === name)!.effects);
      return [...px];
    };
    expect(shade("Natural")).toEqual([200, 100, 50, 255]);
    const [r, g, b] = shade("Noir");
    expect(r).toBe(g);
    expect(g).toBe(b);
    const golden = shade("Golden");
    expect(golden[0]).toBeGreaterThan(golden[2]);
  });
  it("ignores damaged field guide saves", () => {
    expect([...readGuide('[0,3,3,99,-1,"x"]')]).toEqual([0, 3]);
    for (const raw of [null, "{", "4", "null"])
      expect(readGuide(raw).size).toBe(0);
    expect(species.length).toBe(10);
  });
});
