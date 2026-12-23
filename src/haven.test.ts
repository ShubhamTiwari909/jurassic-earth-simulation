import { expect, it, vi } from "vitest";
import { outbreak, weapons } from "./outbreak";
import {
  bench,
  chest,
  door,
  flight,
  inYard,
  pad,
  radio,
  stand,
  tuned,
  yard,
} from "./haven";

vi.setConfig({ testTimeout: 40000 });
type Game = ReturnType<typeof outbreak>;
const lone = () => {
  const g = outbreak(() => 0.5);
  g.enemies.splice(0, g.enemies.length, { x: -90, z: 0, kind: 1, hp: 1e6 });
  return g;
};
const go = (g: Game, at: { x: number; z: number; y?: number }) => {
  Object.assign(g.player, { x: at.x, z: at.z, y: at.y ?? 0 });
  Object.assign(g.body, { from: at.y ?? 0, grounded: true, vy: 0 });
};
const run = (g: Game, seconds: number, each = () => {}) => {
  for (let t = 0; t < seconds; t += 0.02) {
    g.step(0.02, 0, 0, false, 0, 0);
    each();
  }
};
const act = (g: Game, label: string) => {
  expect(g.motorAction()).toContain(label);
  g.use();
};
it("puts every part and survivor where the player can walk to", () => {
  const g = lone();
  // Start points within the search window of each place.
  const from: Record<string, { x: number; z: number; y?: number }> = {
    "on a tall roof in the city": { x: 170, z: 0 },
    "at Harbour Row station": { x: 224, z: -106 },
    "at the research camp": { x: 772, z: 60 },
    "in the mine": { x: 787, z: 168 },
    "in an open building": { x: 60, z: 0 },
    "at Westgate station": { x: -224, z: -106 },
  };
  for (const p of [...g.home!.pieces, ...g.home!.folk]) {
    const at = from[p.where];
    go(g, p);
    expect([p.name, g.world.fits(p.x, p.z, p.y)]).toEqual([p.name, true]);
    expect([p.name, g.reachable(at.x, at.z, 0)]).toEqual([p.name, true]);
  }
  for (const a of [bench, chest, radio, ...g.home!.folk.map((f) => f.home)]) {
    expect([a, g.world.fits(a.x, a.z, a.y)]).toEqual([a, true]);
    go(g, a);
    expect([a, g.reachable(0, -20, 0)]).toEqual([a, true]);
  }
  expect(g.clear(pad.x, pad.z)).toBe(true);
});
it("keeps zombies out until they break the gate", () => {
  const g = lone();
  go(g, { x: door.x + 2, z: door.z });
  act(g, "Close gate");
  expect(g.defenses).toHaveLength(1);
  const e = g.enemies[0];
  Object.assign(e, { x: 0, z: -24, y: 0, kind: 0 });
  go(g, { x: 30, z: -25 });
  run(g, 20, () => (g.player.hp = 100));
  expect(inYard(e.x, e.z)).toBe(false);
  expect(Math.hypot(e.x - door.x, e.z - door.z)).toBeLessThan(4);
  expect(g.defenses[0].hp).toBeLessThan(g.home!.most());
  g.defenses[0].hp = 3;
  run(g, 20, () => (g.player.hp = 100));
  expect(g.home!.state.broken).toBe(true);
  expect(inYard(e.x, e.z)).toBe(true);
  g.enemies[0] = { x: -90, z: 0, kind: 1, hp: 1e6 };
  go(g, { x: door.x + 2, z: door.z });
  act(g, "Rebuild gate");
  expect(g.player.scrap).toBe(0);
  act(g, "Open gate");
  expect(g.defenses).toHaveLength(0);
});
it("never brings anyone up inside the yard", () => {
  const g = outbreak();
  go(g, yard);
  for (let i = 0; i < 400; i++) {
    const e = g.enemies[i % g.enemies.length];
    Object.assign(e, { x: 200, z: 200, y: 0, hp: 80 });
    if (i % 40 === 39) g.step(0.02, 0, 0, false, 0, 0);
    if (i % 40 === 39)
      for (const o of g.enemies) expect(inYard(o.x, o.z)).toBe(false);
  }
});
it("improves guns for scrap and keeps spares", () => {
  const g = lone();
  g.player.scrap = 50;
  go(g, bench);
  act(g, "Upgrade Pistol to 1 · 8 scrap");
  expect(g.home!.tune[0]).toBe(1);
  expect(g.player.scrap).toBe(42);
  expect(g.kit(0).damage).toBe(Math.round(weapons[0].damage * tuned(1).damage));
  g.step(0.02, 0, 0, true, 0, 0);
  g.reload();
  run(g, 1.3);
  expect(g.mags[0]).toBe(g.kit(0).mag);
  expect(g.mags[0]).toBeGreaterThan(weapons[0].mag);
  // Mara works for less.
  g.home!.folk[0].safe = true;
  expect(g.motorAction()).toContain("11 scrap");
  g.player.scrap = 2;
  g.use();
  expect(g.home!.tune[0]).toBe(1);
  go(g, chest);
  expect(g.motorAction()).toBe("Storage is empty");
  g.player.gun = 3;
  act(g, "Store");
  expect(g.player.gun).toBe(0);
  act(g, "Take " + weapons[3].name);
  expect(g.player.gun).toBe(3);
  g.home!.store.push(1);
  const other = lone();
  expect(other.resume(g.snapshot(0, 0))).toBeTruthy();
  expect(other.home!.store).toEqual([1]);
  expect(other.home!.tune[0]).toBe(1);
  expect(other.home!.folk[0].safe).toBe(true);
});
it("rescues people who trade, repair and shoot", () => {
  const g = lone(),
    [mara, idris, wren] = g.home!.folk;
  go(g, mara);
  g.enemies[0] = { x: mara.x + 3, z: mara.z, y: mara.y, kind: 0, hp: 50 };
  expect(g.motorAction()).toContain("clear the area");
  g.use();
  expect(mara.safe).toBe(false);
  g.enemies[0] = { x: -90, z: 0, kind: 0, hp: 50 };
  act(g, "Send Mara");
  expect(mara.safe).toBe(true);
  idris.safe = wren.safe = true;
  g.player.scrap = 10;
  go(g, idris.home);
  act(g, "Buy 3 flares");
  expect(g.player.flares).toBe(5);
  expect(g.motorAction()).toContain("first aid");
  Object.assign(g.cars[0], { x: 26, z: -22, hull: 40 });
  g.enemies[0] = { x: 2, z: -36, y: 0, kind: 0, hp: 60 };
  run(g, 5);
  expect(g.cars[0].hull).toBeGreaterThan(55);
  expect(g.player.kills).toBe(1);
});
it("ends a run with the helicopter", () => {
  const g = lone(),
    h = g.home!;
  go(g, h.pieces[0]);
  act(g, "Take antenna");
  expect(h.goal().text).toContain("1/4");
  go(g, radio);
  expect(g.motorAction()).toBe("Radio · 1 of 4 parts");
  for (const p of h.pieces) p.found = true;
  expect(g.motorAction()).toContain("generator");
  g.deep!.power[1] = true;
  act(g, "Call the helicopter");
  run(g, flight + 0.5, () => (g.player.hp = 100));
  expect(h.state.stage).toBe("hold");
  // Nothing is gained away from the site.
  run(g, 3, () => (g.player.hp = 100));
  expect(h.state.held).toBe(0);
  go(g, pad);
  run(g, stand + 1, () => {
    g.player.hp = 100;
    go(g, pad);
  });
  expect(h.state.stage).toBe("board");
  act(g, "Board");
  expect(h.state.stage).toBe("away");
  const other = lone();
  other.resume(g.snapshot(0, 0));
  expect(other.home!.state.stage).toBe("away");
});
