import { expect, it, vi } from "vitest";
import { health, jaws } from "./rift";
import { outbreak } from "./outbreak";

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
  return Object.assign(g, { cues, crowd, wild: g.fauna! });
};
type Game = ReturnType<typeof start>;
const run = (g: Game, seconds: number, dz = 0, fire = false, yaw = 0) => {
  for (let t = 0; t < seconds - 1e-6; t += 0.02) {
    for (const [i, e] of g.crowd.entries())
      Object.assign(e, {
        x: g.player.x > 0 ? g.player.x - 85 : g.player.x + 85,
        z: i,
        calm: true,
        hp: 90,
      });
    g.step(0.02, 0, dz, fire, yaw, 0);
  }
};

it("opens a rift from the second day and closes it again", () => {
  const g = start();
  expect(g.show!.begin("rift")).toBe(false);
  g.player.elapsed = 125;
  expect(g.show!.begin("rift")).toBe(true);
  run(g, 2);
  expect(g.wild.state.rex).toBeUndefined();
  run(g, 1.2);
  expect(g.wild.state.rex!.hp).toBe(health(1));
  g.show!.state.left = 0.01;
  run(g, 0.1);
  expect(g.wild.state.rex).toBeUndefined();
  expect(g.wild.state.raptor).toBeTruthy();
  expect(g.feats.rex).toBe(0);
});
it("eats zombies on its way and then goes for the player", () => {
  const g = start();
  const e = { x: 3, z: -26, y: 0, kind: 0, hp: 60 };
  g.enemies.push(e);
  g.wild.arrive({ x: 0, y: 0, z: -34 });
  run(g, 4.2);
  expect(e.hp).toBeLessThanOrEqual(0);
  expect(g.wild.state.eaten).toBe(1);
  run(g, 5);
  expect(g.player.hp).toBeLessThan(100);
  expect(g.cues).toContain("chomp");
});
it("walks round a building to reach the player", () => {
  const g = start(),
    b = g.towers.find((t) => Math.abs(t.x) < 60 && Math.abs(t.z) < 60)!;
  // On opposite sides of the same block.
  Object.assign(g.player, { x: b.x - 27, y: 0, z: b.z });
  g.wild.arrive({ x: b.x + 27, y: 0, z: b.z });
  const rex = g.wild.state.rex!;
  let near = 99;
  for (let i = 0; i < 40; i++) {
    g.player.hp = 100;
    run(g, 0.5);
    near = Math.min(near, Math.hypot(rex.x - g.player.x, rex.z - g.player.z));
  }
  expect(near).toBeLessThan(jaws.ahead + jaws.reach + 0.6);
});
it("is hurt by bullets, blasts and cars, and falls", () => {
  const g = start();
  g.wild.arrive({ x: 0, y: 0, z: -14 });
  const rex = g.wild.state.rex!,
    full = rex.hp;
  g.player.gun = 1;
  run(g, 0.3, 0, true);
  expect(rex.hp).toBeLessThan(full);
  const shot = rex.hp;
  g.show!.state.wait = 99;
  Object.assign(g.show!.state, {
    now: "strike",
    left: 0.01,
    age: 9,
    x: rex.x,
    y: 0,
    z: rex.z,
  });
  run(g, 0.1);
  expect(rex.hp).toBeLessThan(shot - 200);
  g.wild.injure(9999);
  expect(g.wild.state.rex).toBeUndefined();
  expect(g.wild.state.fallen).toBeTruthy();
});
it("pays for the kill", () => {
  const g = start();
  g.player.elapsed = 125;
  g.show!.begin("rift");
  run(g, 3.2);
  g.wild.injure(9999);
  run(g, 0.1);
  expect(g.feats.rex).toBe(1);
  expect(g.rise.state.points).toBeGreaterThanOrEqual(500);
});
it("lets the player ride the raptor", () => {
  const g = start();
  g.wild.befriend({ x: 0.5, y: 0, z: -1 });
  const walked = start();
  run(walked, 1, -3.65);
  g.use();
  expect(g.wild.riding).toBe(true);
  const eye = g.eye - g.player.y;
  expect(eye).toBeGreaterThan(2);
  const z = g.player.z;
  run(g, 1, -3.65);
  expect((z - g.player.z) / -walked.player.z).toBeCloseTo(2.1, 1);
  // It bites what is in front of it.
  const e = { x: g.player.x, z: g.player.z - 1.7, y: 0, kind: 0, hp: 60 };
  g.enemies.push(e);
  run(g, 0.1);
  expect(e.hp).toBeLessThanOrEqual(0);
  // The raptor takes part of a blow for its rider.
  const before = g.player.hp;
  g.enemies.push({ ...e, hp: 900, x: g.player.x + 0.5, z: g.player.z + 0.5 });
  run(g, 0.1);
  expect(before - g.player.hp).toBeLessThan(8);
  expect(g.wild.state.raptor!.hp).toBeLessThan(150);
  g.use();
  expect(g.wild.riding).toBe(false);
});
it("keeps both animals in a save", () => {
  const g = start();
  g.wild.arrive({ x: 0, y: 0, z: -30 });
  g.show!.state.now = "rift";
  g.wild.befriend({ x: 0, y: 0, z: -2 });
  g.wild.injure(100);
  const other = outbreak(() => 0.5);
  expect(other.resume(g.snapshot(0, 0))).toBeTruthy();
  expect(other.fauna!.state.rex!.hp).toBe(health(1) - 100);
  expect(other.fauna!.state.raptor).toBeTruthy();
  const bad = JSON.parse(g.snapshot(0, 0));
  bad.wild.rex.hp = "a lot";
  const third = outbreak(() => 0.5);
  expect(third.resume(JSON.stringify(bad))).toBeTruthy();
  expect(third.fauna!.state.rex).toBeUndefined();
});
