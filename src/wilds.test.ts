import { expect, it, vi } from "vitest";
import { outbreak, sporeLife } from "./outbreak";
import { grass, mesas, track, wilds, camp } from "./wilds";
import { shore } from "./shore";

vi.setConfig({ testTimeout: 40000 });
const lone = () => {
  const g = outbreak(() => 0.5);
  g.enemies.splice(0, g.enemies.length, { x: 80, z: 0, kind: 1, hp: 1e6 });
  return g;
};
// Grass with more grass all around it.
const patch = () => {
  for (let x = 640; x < 880; x += 2)
    for (let z = -300; z < 300; z += 2)
      if ([0, 3, -3].every((a) => [0, 3, -3].every((b) => grass(x + a, z + b))))
        return { x, z };
  throw new Error("no grass");
};
it("is thick with trees and cover, with an open track to the camp", () => {
  const w = wilds();
  expect(w.trees.length).toBeGreaterThan(150);
  expect(w.nests.length).toBeGreaterThan(5);
  let covered = 0;
  for (let i = 0; i < 4000; i++)
    if (grass(610 + (i % 80) * 3.5, -320 + Math.floor(i / 80) * 12)) covered++;
  expect(covered / 4000).toBeGreaterThan(0.2);
  expect(covered / 4000).toBeLessThan(0.7);
  const g = lone();
  for (let i = 1; i < track.length; i++)
    for (let u = 0; u <= 1; u += 0.05) {
      const [ax, az] = track[i - 1],
        [bx, bz] = track[i],
        x = ax + (bx - ax) * u,
        z = az + (bz - az) * u;
      if (Math.hypot(x - camp.x, z - camp.z) < 26) continue;
      expect([x, z, g.world.fits(x, z, 0)]).toEqual([x, z, true]);
    }
});
it("keeps sight lines short away from the track", () => {
  const w = wilds();
  let sum = 0,
    n = 0;
  for (let i = 0; i < 60; i++) {
    const x = 640 + ((i * 37) % 220),
      z = -290 + ((i * 53) % 580);
    for (let a = 0; a < 6.28; a += 0.4) {
      let d = 0;
      for (; d < 90; d++) {
        const px = x + Math.cos(a) * d,
          pz = z + Math.sin(a) * d;
        if (
          w.blocks.some(
            (b) =>
              (b.lo ?? 0) < 1.6 &&
              b.h > 1.6 &&
              Math.abs(b.x - px) < b.w / 2 &&
              Math.abs(b.z - pz) < b.d / 2,
          )
        )
          break;
      }
      sum += d;
      n++;
    }
  }
  expect(sum / n).toBeLessThan(55);
});
it("connects every hill, platform and supply crate", () => {
  const g = lone(),
    lost: string[] = [];
  const check = (name: string, s: { x: number; y: number; z: number }) => {
    // Routes reach about 100 m, so start from open ground nearby.
    for (let k = 0; k < 400; k++) {
      const a = k * 2.4,
        r = 14 + k * 0.16,
        x = Math.min(888, Math.max(shore + 6, s.x + Math.cos(a) * r)),
        z = Math.max(-328, Math.min(328, s.z + Math.sin(a) * r));
      if (!g.clear(Math.round(x), Math.round(z))) continue;
      Object.assign(g.player, { x: Math.round(x), z: Math.round(z), y: 0 });
      if (g.reachable(s.x, s.z, s.y)) return;
      if (k > 60) break;
    }
    lost.push(name + [s.x, s.y, s.z].map((v) => " " + v.toFixed(1)));
  };
  for (const c of g.wild!.caches) {
    check("crate", c);
    if (!g.world.fits(c.x, c.z, c.y, 1, 0.3)) lost.push("buried " + c.x);
  }
  for (const l of g.wild!.ladders) {
    check("foot", l.foot);
    check("head", l.head);
  }
  for (const z of g.wild!.zips) check("zip", z.to);
  for (const m of mesas) check("hill", { x: m.x, y: m.h, z: m.z });
  expect(lost).toEqual([]);
});
it("offers more than one way through the middle", () => {
  // Over the rope bridge between the northern hills, and past it below.
  const g = lone(),
    p = g.player;
  Object.assign(p, { x: 818, z: -138, y: 12 });
  for (let i = 0; i < 20 * 50 && p.z < -98; i++)
    g.step(0.02, 0, 3, false, 0, 0);
  expect(p.z).toBeGreaterThan(-99);
  expect(p.y).toBeCloseTo(12, 1);
  Object.assign(p, { x: 786, z: -118, y: 0 });
  expect(g.reachable(880, -118, 0)).toBe(true);
});
it("hides a crouched player in tall grass until noise or a near miss", () => {
  const g = lone(),
    p = g.player,
    e = g.enemies[0],
    at = patch();
  Object.assign(p, at);
  Object.assign(e, { x: at.x + 20, z: at.z, kind: 0 });
  const wait = (s: number, fire = false) => {
    for (let i = 0; i < s * 50; i++) g.step(0.02, 0, 0, fire, 0, 0);
  };
  wait(0.1);
  g.crouch(true);
  wait(1);
  expect(g.hidden).toBe(true);
  expect(g.trace).toEqual({ x: p.x, y: p.y, z: p.z });
  // The horde keeps to the place where it lost the player.
  const old = { ...g.trace };
  Object.assign(p, { x: at.x, z: at.z + 2 });
  wait(0.2);
  expect(g.trace).toEqual(old);
  wait(0.1, true);
  expect(g.hidden).toBe(false);
  expect(g.trace.z).toBeCloseTo(p.z);
  // Someone standing up is seen at once, and so is one stepped on.
  wait(5);
  expect(g.hidden).toBe(Math.hypot(e.x - p.x, e.z - p.z) > 3);
  g.crouch(false);
  wait(0.1);
  expect(g.hidden).toBe(false);
  g.crouch(true);
  Object.assign(e, { x: p.x + 2, z: p.z });
  wait(1.5);
  expect(g.hidden).toBe(false);
});
it("grows infected that burst into spores", () => {
  let k = 0;
  const g = outbreak(() => (k++ * 0.618034) % 1),
    p = g.player;
  Object.assign(p, { x: 700, z: 100, wave: 2 });
  g.enemies.forEach((e) => (e.hp = 0));
  for (let i = 0; i < 50; i++) g.step(0.02, 0, 0, false, 0, 0);
  g.enemies.forEach((e) => (e.x = 0));
  for (let i = 0; i < 50; i++) {
    p.hp = 100;
    g.step(0.02, 0, 0, false, 0, 0);
  }
  const grown = g.enemies.filter((e) => e.spore);
  expect(grown.length).toBeGreaterThan(0);
  const h = lone(),
    e = { x: 0, z: -4, kind: 0, hp: 1, spore: true };
  h.enemies.splice(0, h.enemies.length, e, { x: 80, z: 0, kind: 1, hp: 1e6 });
  h.step(0.02, 0, 0, true, 0, 0);
  expect(e.hp).toBeLessThanOrEqual(0);
  expect(h.clouds).toHaveLength(1);
  h.player.z = -3;
  for (let i = 0; i < 100; i++) h.step(0.02, 0, 0, false, 0, 0);
  expect(h.player.hp).toBeLessThan(100);
  h.player.z = 20;
  for (let i = 0; i < sporeLife * 50; i++) h.step(0.02, 0, 0, false, 0, 0);
  expect(h.clouds).toHaveLength(0);
});
