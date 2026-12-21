import { expect, test } from "vitest";
import { outbreak } from "./outbreak";
test("slow pursuit, unlimited shots, contact and weapon swaps", () => {
  const g = outbreak(() => 0.5),
    e = g.enemies[0];
  g.step(0.05, 0, 0, false, 0, 0);
  expect(e.z).toBeGreaterThan(-10);
  expect(e.z).toBeLessThan(-9.9);
  for (let i = 0; i < 20; i++) g.step(0.02, 0, 0, true, 0, 0);
  expect(g.player.kills).toBe(1);
  Object.assign(g.player, { x: g.crates[1].x, z: g.crates[1].z });
  g.use();
  expect(g.player.gun).toBeGreaterThan(0);
  expect(g.crates[1].gun).toBe(0);
  Object.assign(g.enemies[2], { x: g.player.x, z: g.player.z });
  g.step(0.02, 0, 0, false, 0, 0);
  expect(g.player.hp).toBe(88);
});
test("ruins block both movement and gunfire", () => {
  const g = outbreak();
  const wall = g.walls.find((b) => b.w === 38)!;
  Object.assign(g.player, { x: wall.x, z: wall.z + 20 });
  const e = g.enemies[0];
  Object.assign(e, { x: wall.x, z: wall.z - 20 });
  for (let i = 0; i < 20; i++) g.step(0.02, 0, -5, true, 0, 0);
  expect(g.player.z).toBeGreaterThan(wall.z + 19);
  expect(e.hp).toBe(80);
});
test("a single tougher pack reinforces each wave from a clear street", () => {
  const g = outbreak(() => 0.5);
  g.enemies.slice(0, 3).forEach((e) => (e.hp = 0));
  const tick = () => g.step(0.02, 0, 0, false, 0, 0);
  tick();
  tick();
  const pack = g.enemies.slice(g.hordeStart);
  expect(pack).toHaveLength(8);
  expect(
    pack.every((e) => g.clear(e.x, e.z) && e.hp > g.enemies[3 + e.kind].hp),
  ).toBe(true);
  g.enemies.forEach((e) => (e.hp = 0));
  tick();
  expect(g.player.wave).toBe(2);
  expect(g.hordeStart).toBe(Infinity);
});
test("hundreds pursue from wave one and emit combat cues", () => {
  const cues: string[] = [];
  const g = outbreak(Math.random, (event) => cues.push(event));
  expect(g.enemies.length).toBe(240);
  g.step(0.02, 0, 0, true, 0, 0);
  expect(cues).toEqual(["shot", "hit"]);
  g.enemies.slice(0, 3).forEach((e) => (e.hp = 0));
  g.step(0.02, 0, 0, false, 0, 0);
  expect(cues).toContain("horde");
});
