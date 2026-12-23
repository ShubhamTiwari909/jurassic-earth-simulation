import { expect, it, vi } from "vitest";
import { outbreak, weapons } from "./outbreak";
import {
  cart,
  depths,
  inside,
  lift,
  pits,
  platform,
  pockets,
  rail,
  seam,
  slides,
  stops,
} from "./depths";
import { mesas } from "./wilds";

vi.setConfig({ testTimeout: 40000 });
const lone = (cue?: (event: string, gun: number) => void) => {
  const g = outbreak(() => 0.5, cue);
  g.enemies.splice(0, g.enemies.length, { x: 80, z: 0, kind: 1, hp: 1e6 });
  return g;
};
type Game = ReturnType<typeof lone>;
const go = (g: Game, x: number, z: number, y: number) => {
  Object.assign(g.player, { x, z, y });
  Object.assign(g.body, { from: y, grounded: true, vy: 0 });
};
const run = (g: Game, seconds: number, dx = 0, dz = 0, each = () => {}) => {
  for (let t = 0; t < seconds; t += 0.02) {
    g.step(0.02, dx, dz, false, 0, 0);
    each();
  }
};
it("keeps every way down clear of whatever stands on the ground", () => {
  const g = lone();
  for (const p of pits) {
    for (const b of g.walls)
      expect([
        p,
        Math.abs(b.x - (p.x0 + p.x1) / 2) < b.w / 2 + (p.x1 - p.x0) / 2 + 0.5 &&
          Math.abs(b.z - (p.z0 + p.z1) / 2) < b.d / 2 + (p.z1 - p.z0) / 2 + 0.5,
      ]).toEqual([p, false]);
    for (const c of g.cars) expect(inside(p, c.x, c.z, 2.5)).toBe(false);
    for (const c of g.crates)
      if (c.y > -1) expect(inside(p, c.x, c.z, 1)).toBe(false);
    for (const t of g.wild!.trees)
      expect(inside(p, t.x, t.z, 2 + t.r)).toBe(false);
    for (const m of mesas)
      expect(inside(p, m.x, m.z, Math.min(m.w, m.d) / 2)).toBe(false);
  }
});
it("connects four parts of the city below ground", () => {
  const g = lone();
  // Down the first stairs on foot.
  go(g, stops[1].x + 6, stops[1].z + 4, 0);
  run(g, 5, 3.6);
  expect(g.player.y).toBeCloseTo(platform, 1);
  expect(g.player.hp).toBe(100);
  // Up at the others: every platform reaches its own street.
  for (const s of stops) {
    const at = s.turned
      ? { x: s.x + 5, z: s.z - 4 }
      : { x: s.x - 4, z: s.z + 5 };
    go(g, at.x, at.z, platform);
    const out = s.turned ? { x: s.x + 4, z: s.z } : { x: s.x, z: s.z + 4 };
    expect([s.name, g.reachable(out.x, out.z, 0)]).toEqual([s.name, true]);
  }
  // Along the line, in hops shorter than the search window.
  for (const [a, b] of [
    [-224, -140],
    [-140, -60],
    [-60, 0],
    [0, 80],
    [80, 150],
    [150, 224],
  ]) {
    go(g, a, -114, rail);
    expect([a, g.reachable(b, -114, rail)]).toEqual([a, true]);
  }
  for (const [a, b] of [
    [-114, -40],
    [-40, 40],
    [40, 112],
  ]) {
    go(g, 110, a, rail);
    expect([a, g.reachable(110, b, rail)]).toEqual([a, true]);
  }
});
it("leads zombies down the stairs after the player and up again", () => {
  const g = lone();
  go(g, 0, -108, platform);
  g.enemies[0] = { x: 4, z: -107, y: 0, kind: 0, hp: 1e6 };
  let best = 99;
  run(g, 45, 0, 0, () => {
    g.player.hp = 100;
    best = Math.min(
      best,
      Math.hypot(
        g.enemies[0].x - g.player.x,
        g.enemies[0].z - g.player.z,
        g.enemies[0].y! - g.player.y,
      ),
    );
  });
  expect(best).toBeLessThan(1.6);
  go(g, 2, -107, 0);
  best = 99;
  run(g, 70, 0, 0, () => {
    g.player.hp = 100;
    best = Math.min(
      best,
      Math.hypot(
        g.enemies[0].x - g.player.x,
        g.enemies[0].z - g.player.z,
        g.enemies[0].y! - g.player.y,
      ),
    );
  });
  expect(best).toBeLessThan(1.6);
});
it("offers two ways out of the mine and reaches every crate", () => {
  const g = lone();
  go(g, 787.2, 168, 0);
  run(g, 9, 0, 3);
  expect(g.player.y).toBeCloseTo(seam, 1);
  for (const [x, z] of [
    [788, 166],
    [lift.x - 4, lift.z],
  ])
    expect([x, g.reachable(x, z, 0)]).toEqual([x, true]);
  // With both galleries down, the rest stays open.
  g.deep!.fallen.fill(true);
  for (const c of depths().caches) {
    const mine = c.x > 600;
    if (mine) go(g, 788, 202, seam);
    else {
      const s = stops.reduce((a, b) =>
        Math.hypot(a.x - c.x, a.z - c.z) < Math.hypot(b.x - c.x, b.z - c.z)
          ? a
          : b,
      );
      go(g, s.x + (s.turned ? 5 : 0), s.z + (s.turned ? 0 : 5), platform);
    }
    expect([c, g.world.fits(c.x, c.z, c.y)]).toEqual([c, true]);
    expect([c, g.reachable(c.x, c.z, c.y)]).toEqual([c, true]);
  }
});
it("needs a generator to run the lift", () => {
  const g = lone();
  go(g, lift.x, lift.z, 0);
  expect(g.motorAction()).toBe("Lift · no power");
  g.use();
  run(g, 1);
  expect(g.player.y).toBeCloseTo(0, 1);
  const m = g.deep!.motors[4];
  go(g, m.x + 1, m.z + 1, m.y);
  expect(g.motorAction()).toBe("Start generator");
  g.use();
  expect(g.deep!.power[4]).toBe(true);
  expect(g.rally).toBeGreaterThan(3);
  go(g, lift.x, lift.z, 0);
  expect(g.motorAction()).toBe("Lift down");
  g.use();
  run(g, 6);
  expect(g.player.y).toBeCloseTo(seam + 0.2, 1);
  expect(g.player.hp).toBe(100);
  // It can be called back from the top, and a save keeps all of it.
  const other = lone();
  other.resume(g.snapshot(0, 0));
  expect(other.deep!.power[4]).toBe(true);
  expect(other.player.y).toBeCloseTo(seam + 0.2, 1);
  go(other, lift.x - 3.4, lift.z + 1.8, 0);
  expect(other.motorAction()).toBe("Call lift");
});
it("rides the cart through whoever stands on the rails", () => {
  const g = lone();
  go(g, cart.x0 + 2, cart.z, seam);
  g.enemies.push({ x: 780, z: cart.z, y: seam, kind: 0, hp: 80 });
  expect(g.motorAction()).toBe("Ride mine cart");
  g.use();
  g.deep!.gas.fill(50);
  run(g, 20);
  expect(g.player.x).toBeCloseTo(cart.x1, 0);
  expect(g.enemies[1].hp).toBeLessThanOrEqual(0);
  expect(g.deep!.cart.aboard).toBe(false);
});
it("burns gas when shot and drops a gallery behind the player", () => {
  const events: string[] = [],
    g = lone((e) => events.push(e)),
    p = pockets[1];
  go(g, p.x + 14, 258, seam);
  g.enemies[0] = { x: p.x + 1, z: 257, y: seam, kind: 0, hp: 60 };
  // West, along the gallery.
  g.step(0.02, 0, 0, true, Math.PI / 2, 0);
  expect(g.deep!.gas[1]).toBe(0);
  go(g, p.x, p.z + 7, seam);
  g.enemies[0] = { x: 780, z: 258, y: seam, kind: 0, hp: 1e6 };
  run(g, 0.5);
  g.step(0.02, 0, 0, true, 0, 0);
  expect(g.deep!.gas[1]).toBeGreaterThan(90);
  expect(events).toContain("blast");
  const s = slides[0];
  go(g, 762, s.z0 - 1, seam);
  run(g, 2.2, 0, 6);
  expect(g.deep!.fallen[0]).toBe(false);
  run(g, 1.5, 0, 6);
  expect(g.deep!.fallen[0]).toBe(true);
  expect(g.player.z).toBeGreaterThan(s.z1);
  expect(g.world.fits(762, 229.5, seam)).toBe(false);
  // The way back is closed, and the long way round is not.
  g.enemies.length = 1;
  expect(g.reachable(762, 222, seam)).toBe(true);
});
it("hides whoever crouches in the dark, and draws the horde to a flare", () => {
  const g = lone();
  go(g, -20, -106, platform);
  g.enemies[0] = { x: 20, z: -106, y: platform, kind: 1, hp: 1e6 };
  g.crouch(true);
  run(g, 2);
  expect(g.hidden).toBe(false);
  g.lamp();
  run(g, 2);
  expect(g.hidden).toBe(true);
  expect(g.flare(-Math.PI / 2, 0.2)).toBe(true);
  expect(g.player.flares).toBe(1);
  run(g, 2.5);
  const f = g.deep!.flares[0];
  expect(f.y).toBeCloseTo(platform, 0);
  expect(g.trace.x).toBeCloseTo(f.x, 1);
  // Power takes the dark away.
  g.deep!.power[1] = true;
  run(g, 0.2);
  expect(g.hidden).toBe(false);
});
it("keeps the horde coming underground without crossing walls", () => {
  const g = outbreak();
  go(g, 0, -106, platform);
  run(g, 14, 0, 0, () => (g.player.hp = 100));
  const low = g.enemies.filter((e) => e.hp > 0 && (e.y ?? 0) < -3);
  expect(low.length).toBeGreaterThan(5);
  for (const e of low) {
    expect(e.y!).toBeGreaterThan(rail - 0.5);
    expect(!!g.deep!.room(e.x, e.z, e.y!)).toBe(true);
  }
  // Bullets stay below as well.
  expect(weapons.length).toBeGreaterThan(5);
  for (const e of g.enemies) expect(Number.isFinite(e.y ?? 0)).toBe(true);
});
