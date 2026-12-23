import { describe, expect, it } from "vitest";
import { faceOf, surfaceOf } from "./debris";
import { blades, outbreak, weapons, type Impact } from "./outbreak";

function range(random = () => 0.5, hits: Impact[] = []) {
  const cues: string[] = [];
  const g = outbreak(
    random,
    (event) => cues.push(event),
    undefined,
    undefined,
    undefined,
    (hit) => hits.push(hit),
  );
  g.enemies.splice(0, g.enemies.length, { x: 80, z: 0, kind: 1, hp: 1e6 });
  const run = (seconds: number, fire = false, yaw = 0, pitch = 0) => {
    for (let t = 0; t < seconds - 1e-6; t += 0.02)
      g.step(0.02, 0, 0, fire, yaw, pitch);
  };
  return { g, cues, run, hits };
}
describe("magazines", () => {
  it.each([0, 1, 3, 4, 5])("gun %i empties, reloads and fires on", (gun) => {
    const { g, cues, run } = range(),
      { mag, interval, load } = weapons[gun];
    g.player.gun = gun;
    run(mag * (interval + 0.02) + 0.04, true);
    expect(cues.filter((c) => c === "shot")).toHaveLength(mag);
    expect(g.mags[gun]).toBe(0);
    expect(g.loading).toBeGreaterThanOrEqual(0);
    run(load + 0.1);
    expect(g.mags[gun]).toBe(mag);
    expect(g.loading).toBeUndefined();
    expect(cues.filter((c) => c === "loaded")).toHaveLength(1);
  });
  it("reloads early on request, and swapping guns cancels it", () => {
    const { g, run } = range();
    g.reload();
    expect(g.loading).toBeUndefined();
    run(0.05, true);
    expect(g.mags[0]).toBe(11);
    g.reload();
    run(0.3, true);
    expect(g.mags[0]).toBe(11);
    g.player.gun = 1;
    run(3);
    expect(g.mags[0]).toBe(11);
    g.player.gun = 0;
    g.reload();
    run(1.4);
    expect(g.mags[0]).toBe(12);
  });
  it("loads the Scattergun shell by shell and can break off to fire", () => {
    const { g, run, cues } = range();
    g.player.gun = 2;
    g.mags[2] = 0;
    run(1);
    expect(g.mags[2]).toBe(2);
    run(0.04, true);
    expect(cues).toContain("shot");
    expect(g.mags[2]).toBe(1);
    expect(g.loading).toBeUndefined();
  });
  it("keeps rounds and blades in the save, and fills guns of older saves", () => {
    const { g, run } = range();
    run(0.6, true);
    g.player.blade = 2;
    const saved = JSON.parse(g.snapshot(0, 0)),
      next = outbreak(() => 0.5);
    expect(next.resume(JSON.stringify(saved))).toBeDefined();
    expect(next.mags).toEqual(g.mags);
    expect(next.player.blade).toBe(2);
    delete saved.mags;
    delete saved.player.blade;
    expect(next.resume(JSON.stringify(saved))).toBeDefined();
    expect(next.mags[0]).toBe(12);
    expect(next.player.blade).toBe(0);
    saved.mags = [1];
    expect(outbreak(() => 0.5).resume(JSON.stringify(saved))).toBeUndefined();
  });
});
it("aiming tightens the shot", () => {
  let n = 0;
  const { g, run, hits } = range(() => (n++ * 0.381966) % 1);
  g.player.gun = 1;
  const spread = () => {
    hits.length = 0;
    g.mags[1] = 30;
    run(2, true, 0, -0.06);
    const xs = hits.map((h) => (h.x - g.player.x) / (h.z - g.player.z));
    return Math.max(...xs) - Math.min(...xs);
  };
  const hip = spread();
  expect(hits.length).toBeGreaterThan(8);
  run(3);
  g.aim(true);
  expect(spread()).toBeLessThan(hip / 5);
});
describe("blades", () => {
  it.each(blades.map((b, i) => [b.name, i] as const))(
    "%s hits what is in front, quietly",
    (_, i) => {
      const { g, cues, run } = range();
      g.player.blade = i;
      const make = (x: number, z: number) => ({ x, z, kind: 0, hp: 1000 });
      const front = make(0, -1.5),
        behind = make(0, 1.6),
        far = make(0, -3);
      g.enemies.push(front, behind, far);
      g.strike();
      run(blades[i].time * 0.3);
      expect(front.hp).toBe(1000);
      run(blades[i].time * 0.3);
      expect(front.hp).toBe(1000 - blades[i].damage);
      expect([behind.hp, far.hp]).toEqual([1000, 1000]);
      expect(cues).toContain("thud");
      expect(cues).not.toContain("shot");
    },
  );
  it("waits in open buildings and swaps with the one carried", () => {
    const { g } = range();
    const found = g.crates.filter((c) => c.gun >= weapons.length);
    expect(found).toHaveLength(8);
    expect(new Set(found.map((c) => c.gun)).size).toBe(2);
    Object.assign(g.player, { x: found[0].x, z: found[0].z, y: found[0].y });
    const { gun } = found[0];
    g.use();
    expect(g.player.blade).toBe(gun - weapons.length);
    expect(found[0].gun).toBe(weapons.length);
  });
});
describe("impacts", () => {
  it("marks the face of a wall and the road", () => {
    const { g, run, hits } = range();
    const wall = g.walls.find((b) => b.w === 6)!;
    Object.assign(g.player, { x: wall.x, z: wall.z + 5 });
    run(0.04, true, 0, -0.12);
    expect(hits).toHaveLength(1);
    expect(hits[0].z).toBeCloseTo(wall.z + wall.d / 2, 2);
    expect(faceOf(hits[0])).toEqual([0, 0, 1]);
    expect(surfaceOf(hits[0])).toBe("stone");
    run(0.5);
    run(0.04, true, 0, -0.5);
    expect(hits[1].y).toBeCloseTo(0, 1);
    expect(surfaceOf(hits[1])).toBe("road");
    expect(faceOf(hits[1])).toEqual([0, 1, 0]);
  });
  it("tells metal wrecks from stone", () => {
    const { g, run, hits } = range();
    const wreck = g.walls.find((b) => b.w === 2)!;
    Object.assign(g.player, { x: wreck.x, z: wreck.z + wreck.d / 2 + 3 });
    run(0.04, true, 0, -0.25);
    expect(surfaceOf(hits[0])).toBe("metal");
  });
});
