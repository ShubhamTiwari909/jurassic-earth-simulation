import { expect, it, vi } from "vitest";
import { crater, descent, holding, live, script, type Kind } from "./live";
import { outbreak, type Infected } from "./outbreak";

vi.setConfig({ testTimeout: 40000 });
const start = () => {
  let seed = 11;
  const cues: string[] = [],
    g = outbreak(
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      (event) => cues.push(event),
    );
  g.enemies.splice(
    0,
    g.enemies.length,
    ...Array.from({ length: 16 }, (_, i) => ({
      x: 85,
      z: i,
      y: 0,
      kind: 1,
      hp: 90,
      calm: true,
    })),
  );
  const crowd = [...g.enemies];
  g.step(0.02, 0, 0, false, 0, 0);
  return Object.assign(g, { cues, crowd, live: g.show! });
};
type Game = ReturnType<typeof start>;
const run = (g: Game, seconds: number) => {
  for (let t = 0; t < seconds - 1e-6; t += 0.02) {
    // The rest of the wave stays far away and unaware.
    for (const [i, e] of g.crowd.entries())
      Object.assign(e, {
        x: g.player.x > 0 ? g.player.x - 85 : g.player.x + 85,
        z: i,
        calm: true,
        hp: 90,
      });
    g.step(0.02, 0, 0, false, 0, 0);
  }
};
const visit = (g: Game) =>
  Object.assign(g.player, { x: g.live.state.x, y: 0, z: g.live.state.z });

it("starts one event at a time and never the same twice in a row", () => {
  let seed = 7;
  const seen: Kind[] = [],
    s = live(
      { x: 0, y: 0, z: 0, hp: 100 },
      {
        enemies: [{ x: 0, z: -30, kind: 0, hp: 50 } as Infected],
        random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
        cue: (event) => {
          if (event === "call") seen.push(s.state.now!);
        },
        boss: () => undefined,
        open: () => true,
        outside: () => true,
        noise: () => {},
        boom: () => {},
        won: () => {},
        beast: {
          ready: () => true,
          arrive: () => {},
          leave: () => {},
          alive: () => true,
        },
      },
    );
  for (let t = 0; t < 6000; t++) s.update(0.5);
  expect(seen.length).toBeGreaterThan(15);
  expect(new Set(seen).size).toBe(Object.keys(script).length);
  seen.forEach((k, i) => expect(k).not.toBe(seen[i - 1]));
});
it("does nothing in other arenas or below ground", () => {
  const g = start();
  g.live.state.wait = 0;
  Object.assign(g.player, { x: 0, z: 0, y: 9 });
  g.live.update(1);
  expect(g.live.state.now).toBeUndefined();
});
it("drops supplies on open, reachable ground", () => {
  const g = start();
  expect(g.live.begin("drop")).toBe(true);
  const { x, z } = g.live.state;
  expect(g.reachable(x, z, 0)).toBe(true);
  run(g, 1);
  visit(g);
  g.player.hp = 30;
  run(g, 1);
  // Still in the air.
  expect(g.live.state.now).toBe("drop");
  run(g, descent);
  expect(g.live.state.now).toBeUndefined();
  expect(g.player.hp).toBe(70);
  expect(g.ammo[6] + g.ammo[7] + g.ammo[4] + g.ammo[5]).toBeGreaterThanOrEqual(
    8,
  );
  expect(g.feats.event).toBe(1);
});
it("halves their sight and doubles points in the fog", () => {
  const g = start();
  g.live.begin("fog");
  run(g, 6);
  expect(g.live.fog).toBe(1);
  g.rise.kill(10);
  expect(g.rise.state.points).toBe(20);
  g.player.hp = 100;
  g.live.state.left = 6;
  run(g, 6.1);
  expect(g.live.fog).toBe(0);
  g.rise.state.chain = 0;
  g.rise.kill(10);
  expect(g.rise.state.points).toBe(30);
});
it("pays a perk for holding the beacon", () => {
  const g = start();
  g.live.begin("hold");
  run(g, 1);
  expect(g.live.state.held).toBe(0);
  visit(g);
  run(g, holding + 0.2);
  expect(g.live.state.note).toBe("Beacon held");
  expect(g.rise.state.offer).toHaveLength(3);
});
it("sends a golden zombie running", () => {
  const g = start();
  g.enemies.push({ x: 0, z: -20, y: 0, kind: 0, hp: 60 });
  expect(g.live.begin("gold")).toBe(true);
  const prey = g.live.state.prey!;
  expect(prey.hp).toBe(260);
  run(g, 4);
  expect(Math.hypot(prey.x - g.player.x, prey.z - g.player.z)).toBeGreaterThan(
    27,
  );
  prey.hp = 0;
  run(g, 0.1);
  expect(g.live.state.note).toBe("Golden zombie down");
  const again = start();
  expect(again.live.begin("gold")).toBe(false);
});
it("bombs the circle and whoever stands in it", () => {
  const g = start();
  g.live.begin("strike");
  const { x, z } = g.live.state;
  g.enemies.push(
    { x: x + 4, z, y: 0, kind: 1, hp: 90, calm: true },
    { x: x + crater * 2, z, y: 0, kind: 1, hp: 90, calm: true },
  );
  const [near, far] = g.enemies.slice(-2);
  g.live.state.left = 0.03;
  run(g, 0.1);
  expect(near.hp).toBeLessThanOrEqual(0);
  expect(far.hp).toBe(90);
  expect(g.player.hp).toBe(100);
  expect(g.feats.blast).toBe(1);
  const h = start();
  h.live.begin("strike");
  visit(h);
  h.live.state.left = 0.03;
  run(h, 0.1);
  expect(h.player.hp).toBeLessThan(80);
});

it("goes on after a save", () => {
  const g = start();
  g.enemies.push({ x: 0, z: -20, y: 0, kind: 0, hp: 60 });
  g.live.begin("gold");
  run(g, 0.1);
  const other = outbreak(() => 0.5);
  expect(other.resume(g.snapshot(0, 0))).toBeTruthy();
  expect(other.show!.state.now).toBe("gold");
  expect(other.show!.state.prey!.hp).toBe(260);
  const bad = JSON.parse(g.snapshot(0, 0));
  bad.show.now = "party";
  const third = outbreak(() => 0.5);
  expect(third.resume(JSON.stringify(bad))).toBeTruthy();
  expect(third.show!.state.now).toBeUndefined();
});
