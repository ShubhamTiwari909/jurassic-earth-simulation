import { expect, it, vi } from "vitest";
import { growth, needed, perks, worth } from "./perks";
import { outbreak, weapons, type Infected } from "./outbreak";

vi.setConfig({ testTimeout: 40000 });
const start = (...list: Partial<Infected>[]) => {
  const cues: string[] = [],
    g = outbreak(
      () => 0.5,
      (event) => cues.push(event),
    );
  g.enemies.splice(
    0,
    g.enemies.length,
    ...list.map((e) => ({ x: 0, z: -9, y: 0, kind: 0, hp: 10, ...e })),
    { x: -224, z: 112, y: 0, kind: 1, hp: 1e6, calm: true },
  );
  return Object.assign(g, { cues });
};
type Game = ReturnType<typeof start>;
const own = (g: Game, id: string, n = 1) =>
  (g.rise.state.owned[perks.findIndex((p) => p.id === id)] = n);
const run = (g: Game, seconds: number, fire = false, pitch = 0, dz = 0) => {
  for (let t = 0; t < seconds - 1e-6; t += 0.02)
    g.step(0.02, 0, dz, fire, 0, pitch);
};

it("raises the multiplier with a chain and lets it lapse", () => {
  const r = growth(
    true,
    () => 0.3,
    () => {},
  );
  expect([1, 3, 4, 8, 16, 90].map(worth)).toEqual([1, 1, 2, 3, 5, 5]);
  for (let i = 0; i < 4; i++) r.kill(10);
  expect(r.state.points).toBe(50);
  r.update(3.9);
  expect(r.state.chain).toBe(4);
  r.update(0.2);
  expect(r.state.chain).toBe(0);
  expect(r.state.best).toBe(4);
});
it("offers three different perks for each level, up to their limits", () => {
  const r = growth(false, Math.random, () => {});
  r.kill(needed(0) + needed(1));
  expect(r.state.level).toBe(2);
  expect(new Set(r.state.offer).size).toBe(3);
  expect(r.pick(5)).toBeUndefined();
  expect(r.pick(0)).toBeTruthy();
  expect(r.state.offer).toHaveLength(3);
  r.pick(1);
  expect(r.state.offer).toHaveLength(0);
  for (let i = 0; i < 80; i++) {
    r.kill(5000);
    while (r.pick(0));
  }
  // Without the city some perks never come up.
  expect(r.state.owned).toEqual(perks.map((p) => (p.city ? 0 : p.most)));
});
it("counts kills of the player and gives points", () => {
  const g = start({});
  run(g, 0.1, true);
  expect(g.player.kills).toBe(1);
  expect(g.rise.state.points).toBeGreaterThanOrEqual(10);
  expect(g.rise.state.chain).toBe(1);
});
it("changes guns, speed and blasts", () => {
  const g = start(),
    plain = g.kit(1);
  expect(plain).toBe(weapons[1]);
  own(g, "hands", 2);
  own(g, "pockets");
  expect(g.kit(1).mag).toBe(39);
  expect(g.kit(1).load).toBeCloseTo(plain.load * 0.64);
  expect(g.kit(9).mag).toBe(1);
  const h = start();
  own(h, "runner", 3);
  run(h, 1, false, 0, -3);
  run(g, 1, false, 0, -3);
  expect(h.player.z / g.player.z).toBeCloseTo(1.24, 1);
});
it("softens blows and survives one deadly blow each wave", () => {
  const bitten = (skin: number) => {
    const g = start({ z: -0.6, hp: 900 });
    own(g, "skin", skin);
    run(g, 0.1);
    return 100 - g.player.hp;
  };
  expect(bitten(3)).toBeLessThan(bitten(0));
  const g = start({ z: -0.6, hp: 900 });
  own(g, "wind");
  g.player.hp = 3;
  run(g, 0.1);
  expect(g.player.hp).toBe(40);
  expect(g.cues).toContain("wind");
  g.player.hp = 3;
  run(g, 3);
  expect(g.player.hp).toBe(0);
});
it("shocks two more zombies after a headshot", () => {
  const g = start({}, { x: 2, hp: 300 }, { x: 3, hp: 300 }, { x: 4, hp: 300 });
  own(g, "wire");
  // Level with the eyes.
  run(g, 0.04, true);
  expect(g.cues).toContain("zap");
  expect(g.enemies.slice(1, 4).map((e) => e.hp)).toEqual([230, 230, 300]);
});
it("heals, sets alight and lets the dog bite", () => {
  const g = start({ hp: 9000 });
  own(g, "fire");
  g.player.gun = 1;
  run(g, 1, true);
  expect(g.burning.size).toBe(1);
  const h = start({});
  own(h, "medic", 2);
  Object.assign(h.player, { kills: 9, hp: 50 });
  run(h, 0.1, true);
  expect(h.player.hp).toBe(66);
  const d = start({ z: -3, hp: 500 });
  own(d, "dog");
  Object.assign(d.pal!.dog, { tame: true, mode: "follow", x: 0, z: -1 });
  run(d, 1.4);
  expect(d.enemies[0].hp).toBeLessThan(450);
});
it("keeps perks in a save and ignores broken ones", () => {
  const g = start();
  own(g, "hunter", 2);
  g.rise.kill(400);
  const save = g.snapshot(0, 0),
    other = outbreak(() => 0.5);
  other.resume(save);
  expect(other.rise.has("hunter")).toBe(2);
  expect(other.rise.state.offer).toEqual(g.rise.state.offer);
  const bad = JSON.parse(save);
  bad.rise.owned[0] = 99;
  const third = outbreak(() => 0.5);
  expect(third.resume(JSON.stringify(bad))).toBeTruthy();
  expect(third.rise.state.level).toBe(0);
});
