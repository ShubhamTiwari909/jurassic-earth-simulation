import { afterEach, beforeAll, expect, it } from "vitest";
import { courses, racing } from "./course";
import { crafts, deepEnough, moorings, type Craft } from "./craft";
import { bed, sea } from "./hoods";
import { isle, pieces, strip } from "./isle";
import { free, lay, run, start, type Game } from "./heat.kit";

beforeAll(lay, 60000);
afterEach(() => new Promise<void>((done) => setTimeout(done, 5)));
const at = (g: Game, craft: Craft, x: number, z: number, y = 0, yaw = 0) => {
  g.place(x, z, y);
  const c = g.make({ kind: crafts[craft].kind, craft, x: x + 2.4, z, y, yaw });
  run(g, 1 / 60);
  if (g.player.y > 1) g.player.y = y;
  g.action()!.run();
  Object.assign(c, { x, y, z, yaw });
  expect(g.car).toBe(c);
  return c;
};
const alone = (g: Game) => () => {
  g.player.hp = 100;
  for (let i = g.cars.length - 1; i >= 0; i--)
    if (g.cars[i] !== g.car && g.cars[i].driver) g.cars.splice(i, 1);
  return false;
};
it("has an island above the water with a flat runway", () => {
  for (let z = -340; z <= 100; z += 5)
    for (const x of [-9, 0, 9]) expect(bed(strip.x + x, z)).toBe(0);
  for (const q of pieces)
    if (q.look !== "jetty")
      expect([q.look, bed(q.x, q.z)]).toEqual([q.look, 0]);
  // Deep water all around, and nothing on the runway.
  for (let a = 0; a < 6.28; a += 0.1)
    expect(
      deepEnough(isle.x + 260 * Math.cos(a), isle.z + 370 * Math.sin(a)),
    ).toBe(true);
  for (let z = -340; z <= 100; z += 2) expect(free(strip.x, z, 8)).toBe(true);
  // The city keeps its ground.
  expect(bed(-600, 0)).toBe(0);
});
it("keeps boats in deep water and planes on land", () => {
  for (const m of moorings) {
    if (crafts[m.craft].kind === "boat")
      expect([m, deepEnough(m.x, m.z)]).toEqual([m, true]);
    else expect(bed(m.x, m.z)).toBe(0);
    expect([m, free(m.x, m.z, 1.2)]).toEqual([m, true]);
  }
});
it("lets one step from the shore into every boat and back", () => {
  for (const m of moorings) {
    if (crafts[m.craft].kind !== "boat") continue;
    const g = start();
    g.place(m.x, m.z, sea);
    run(g, 0.1);
    const c = g.cars.find((c) => c.craft === m.craft && c.x === m.x)!;
    expect(c).toBeDefined();
    g.action()!.run();
    expect(g.car).toBe(c);
    run(g, 0.5);
    g.action()!.run();
    run(g, 0.5);
    expect([m, g.player.y > -0.1]).toEqual([m, true]);
    expect(g.action()?.label).toBe("Take the " + crafts[m.craft].name);
  }
});
it.each(["prop", "jet"] as const)(
  "takes off, turns and lands (%s)",
  (craft) => {
    const g = start(),
      c = at(g, craft, strip.x, 95);
    run(g, 2, { up: true });
    expect(c.y).toBe(0);
    run(g, 14, { forward: 1, up: true }, () => c.y > 30);
    expect(c.y).toBeGreaterThan(30);
    // Level by itself, and round to where the view points.
    run(g, 9, { yaw: Math.PI });
    expect(Math.cos(c.yaw)).toBeLessThan(-0.95);
    expect(Math.abs(c.v.pitch)).toBeLessThan(0.1);
    expect(c.v.speed).toBeGreaterThan(crafts[craft].stall!);
    // Down to the runway from the north, without a scratch.
    Object.assign(c, { x: strip.x, z: -520, y: 44, yaw: Math.PI });
    run(g, 20, { yaw: Math.PI, forward: -1, down: true }, () => c.y < 0.1);
    expect(bed(c.x, c.z)).toBe(0);
    expect(c.hp).toBeGreaterThan(crafts[craft].hp - 1);
    run(g, 10, { yaw: Math.PI, forward: -1 }, () => c.v.speed < 1);
    expect(c.v.speed).toBeLessThan(1);
    expect(g.car).toBe(c);
    expect(c.z).toBeLessThan(140);
  },
);
it("lifts off from the short runway of the base", () => {
  const g = start();
  g.place(562, 561);
  run(g, 0.1);
  const c = g.cars.find((q) => q.craft === "jet")!;
  expect(c).toBeDefined();
  g.place(c.x, c.z + 2.4);
  run(g, 1 / 60);
  g.action()!.run();
  expect(g.car).toBe(c);
  run(g, 9, { forward: 1, up: true, yaw: Math.PI / 2 }, () => {
    alone(g)();
    return c.y > 90;
  });
  expect(c.y).toBeGreaterThan(90);
  expect(c.dead).toBe(false);
});
it("skims the sea without touching it, and breaks on a wall", () => {
  const g = start(),
    c = at(g, "prop", -1000, -120, 40, 0);
  c.v.speed = 40;
  run(g, 12, { down: true, forward: 1 });
  expect(c.dead).toBe(false);
  expect(c.y).toBeLessThan(3);
  Object.assign(c, { x: -1330, z: -175, y: 3, yaw: Math.PI / 2 });
  run(g, 8, { forward: 1, yaw: Math.PI / 2 }, () => c.dead);
  expect(c.dead).toBe(true);
  expect(g.car).toBeUndefined();
});
it("sails, runs aground and lets its captain step onto the pier", () => {
  const g = start(),
    c = at(g, "speeder", -784, 173, sea, Math.PI / 2);
  run(g, 4, { forward: 1 });
  expect(c.v.speed).toBeGreaterThan(20);
  expect(c.x).toBeLessThan(-820);
  expect(Math.abs(c.y - sea)).toBeLessThan(0.5);
  // A turn to the right swings the bow round.
  const { yaw } = c;
  run(g, 1.2, { forward: 1, right: 1 });
  expect(c.yaw).toBeLessThan(yaw - 0.5);
  // Never up the beach.
  Object.assign(c, { x: -760, z: 230, yaw: -Math.PI / 2, vx: 0, vz: 0 });
  run(g, 8, { forward: 1 });
  expect(bed(c.x, c.z)).toBeLessThan(sea);
  // Back out again.
  const x = c.x;
  run(g, 4, { forward: -1 });
  expect(c.x).toBeLessThan(x - 3);
  Object.assign(c, { x: -784, z: 172.6, yaw: Math.PI / 2, vx: 0, vz: 0 });
  c.v.speed = 0;
  run(g, 0.2);
  g.action()!.run();
  run(g, 0.5);
  expect(g.player.y).toBeGreaterThan(-0.1);
  expect(g.player.swim).toBeFalsy();
});
it("hooks a car under the transport helicopter and sets it down", () => {
  const g = start(),
    c = at(g, "cargo", 100, 178, 9),
    q = g.make({ x: 100, z: 178 });
  run(g, 0.1, { trigger: true, yaw: 0 });
  expect(c.load).toBe(q);
  run(g, 0.1);
  run(g, 4, { up: true, forward: 1 });
  expect(q.y).toBeGreaterThan(20);
  expect(Math.hypot(q.x - c.x, q.z - c.z)).toBeLessThan(6);
  run(g, 0.1, { trigger: true });
  expect(c.load).toBeUndefined();
  run(g, 6);
  expect(q.y).toBeLessThan(1);
});
it("sends jets whose missiles can be shaken off with flares", () => {
  const fight = (flares: boolean) => {
    const g = start(),
      c = at(g, "prop", -1000, 300, 120, 0);
    c.v.speed = 45;
    let shots = 0,
      hits = 0,
      hp = c.hp,
      n = 0;
    run(g, 60, { forward: 1, yaw: 0 }, () => {
      g.player.hp = 100;
      g.law.raise(4, c.x, c.z);
      // Round in front of the city again and again.
      if (c.z < -2500) Object.assign(c, { z: 300 });
      n = Math.max(n, g.shells.length);
      if (g.shells.length && !shots) shots++;
      if (c.hp < hp - 20) hits++;
      hp = c.hp = Math.max(c.hp, 200);
      if (flares && g.sky.threat < 60) {
        g.sky.fresh();
        g.sky.drop();
      }
      return g.car !== c;
    });
    expect(g.car).toBe(c);
    expect(shots).toBe(1);
    return hits;
  };
  expect(fight(false)).toBeGreaterThan(0);
  expect(fight(true)).toBe(0);
});
it("aims the missiles of a jet at what flies ahead", () => {
  const g = start(),
    c = at(g, "jet", -1000, 300, 120, 0);
  c.v.speed = 60;
  const foe = g.make({
    kind: "plane",
    craft: "jet",
    driver: "army",
    crew: 1,
    x: -985,
    y: 128,
    z: 160,
    hp: 170,
  });
  foe.v.speed = 60;
  g.law.raise(4, c.x, c.z);
  run(g, 1 / 30, { forward: 1 });
  expect(g.sky.lock).toBe(foe);
  for (let i = 0; i < 160 && !foe.dead; i++) {
    g.law.raise(4, c.x, c.z);
    c.hp = 340;
    run(g, 1 / 4, {
      yaw: Math.atan2(c.x - foe.x, c.z - foe.z),
      fire: !!g.sky.lock,
    });
  }
  expect(foe.dead).toBe(true);
  expect(g.stats.aces).toBe(1);
});
it("sends patrol boats after a swimmer or a boat, never onto land", () => {
  const g = start(),
    c = at(g, "ski", -900, -60, sea, 0);
  let near = 999;
  run(g, 40, { forward: 0.6, right: 0.12 }, () => {
    g.player.hp = 100;
    c.hp = 140;
    g.law.raise(2, c.x, c.z);
    for (const q of g.cars)
      if (q.craft === "patrol") {
        expect(bed(q.x, q.z)).toBeLessThan(sea);
        near = Math.min(near, Math.hypot(q.x - c.x, q.z - c.z));
      }
    return false;
  });
  expect(near).toBeLessThan(30);
  expect(g.cars.filter((q) => q.craft === "patrol").length).toBeLessThan(3);
});
it("times a ring race and keeps the best", () => {
  const r = racing([]),
    { gates } = courses[1];
  let was = { ...gates[0], x: gates[0].x + 30 };
  const events = [];
  for (const g of gates) {
    const e = r.step(2, g, was, "boat");
    if (e) events.push(e.type);
    was = g;
  }
  expect(events).toEqual([
    "start",
    ...Array(gates.length - 2).fill("ring"),
    "done",
  ]);
  r.step(1, gates[0], was, "boat");
  expect(r.run).toBeDefined();
  expect(r.step(1, gates[0], gates[0], "car")?.type).toBe("lost");
  // Every ring on the water has water under it.
  for (const g of gates) expect(deepEnough(g.x, g.z)).toBe(true);
});

it.each(courses.map((c, i) => [c.name, i] as const))(
  "lets a steady hand win the prize of a ring race (%s)",
  (_, i) => {
    const { gates, kind, gold, pay } = courses[i],
      g = start({ cash: 0 }),
      craft =
        kind === "plane" ? "prop" : kind === "boat" ? "speeder" : undefined,
      a = gates[0],
      b = gates[1],
      yaw = Math.atan2(a.x - b.x, a.z - b.z),
      x = a.x + Math.sin(yaw) * 60,
      z = a.z + Math.cos(yaw) * 60;
    g.place(x, z, a.y);
    const c = g.make({ kind, craft, x, z, y: a.y, yaw });
    run(g, 1 / 60);
    g.player.y = a.y;
    g.action()!.run();
    expect(g.car).toBe(c);
    if (kind === "plane") c.v.speed = 40;
    let best = 0;
    for (let k = 0; k < 200 * 20 && !g.rings.best[i]; k++) {
      const n = g.rings.run?.next ?? 0,
        q = gates[n],
        to = Math.atan2(c.x - q.x, c.z - q.z),
        off = Math.atan2(Math.sin(to - c.yaw), Math.cos(to - c.yaw)),
        far = Math.hypot(c.x - q.x, c.z - q.z);
      run(g, 1 / 20, {
        yaw: to,
        // Slower into a bend, as anybody would.
        forward: Math.abs(off) > 0.9 ? (kind === "plane" ? -1 : 0.4) : 1,
        right: kind === "boat" ? Math.max(-1, Math.min(1, -off * 2)) : 0,
        up: q.y > c.y + 2 + far * 0.02,
        down: q.y < c.y - 2 - far * 0.02,
      });
      best = g.rings.run?.t ?? best;
    }
    expect(g.rings.best[i]).toBeLessThan(gold);
    expect(g.player.cash).toBe(pay);
  },
);
