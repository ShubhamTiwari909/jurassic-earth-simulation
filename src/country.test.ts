import { describe, expect, it } from "vitest";
import * as c from "./country";
import { roadPath, wayTo } from "./crosstown";
import { wet } from "./hoods";
import { idle, run, start, type Game } from "./heat.kit";
import { fishes } from "./country";
import type { Input } from "./heat";

const turn = (a: number, b: number) =>
  ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI;
const step = (g: Game, input: Partial<Input> = {}) => run(g, 1 / 60, input);
// Drives the player's car from spot to spot.
function drive(
  g: Game,
  way: { x: number; z: number }[],
  seconds: number,
  top = 17,
  near = 8,
) {
  way = [...way];
  for (let i = 0; i < seconds * 60 && way.length && g.car; i++) {
    const c = g.car!;
    while (way.length && Math.hypot(way[0].x - c.x, way[0].z - c.z) < near)
      way.shift();
    if (!way.length) break;
    const off = turn(c.yaw, Math.atan2(c.x - way[0].x, c.z - way[0].z)),
      limit = Math.abs(off) > 0.5 ? 7 : top;
    step(g, {
      forward: c.v.speed < limit ? 1 : c.v.speed > limit + 2 ? -1 : 0,
      right: Math.max(-1, Math.min(1, -off * 2.4)),
    });
  }
  return way.length;
}
const act = (g: Game, label: RegExp) => {
  const a = g.action();
  expect(a?.label ?? "").toMatch(label);
  a!.run();
};

describe("the land", () => {
  it("has roads that cars can climb and the lake never floods", () => {
    for (const r of c.roads)
      r.at.forEach((q, i) => {
        expect(wet(q.x, q.z), r.name + " " + i).toBe(false);
        if (!i) return;
        const o = r.at[i - 1],
          l = Math.hypot(q.x - o.x, q.z - o.z),
          steep = Math.abs(c.hill(q.x, q.z) - c.hill(o.x, o.z)) / l;
        expect(steep, r.name + " " + i).toBeLessThan(r.dirt ? 0.32 : 0.18);
      });
    expect(wet(c.lake.x, c.lake.z)).toBe(true);
  });
  it("keeps trees, rocks and houses off the roads and the rails", () => {
    for (const q of [...c.trees, ...c.rocks])
      expect(Math.abs(q.x - c.rail.x)).toBeGreaterThan(8);
    for (const q of c.pieces)
      for (const r of c.roads)
        for (const n of r.at)
          expect(
            Math.abs(n.x - q.x) < q.w / 2 + r.w / 2 - 0.5 &&
              Math.abs(n.z - q.z) < q.d / 2 + r.w / 2 - 0.5,
            q.look + " " + q.x + " on " + r.name,
          ).toBe(false);
  });
  it("meets the city at street level", () => {
    for (let z = -990; z <= 990; z += 30)
      expect(Math.abs(c.hill(c.land.x0 + 1, z))).toBeLessThan(0.12);
  });
  it("is joined to the city by both ends of the Lake Road", () => {
    const home = { x: -88, z: 111 },
      town = { x: 1545, z: 3 },
      way = wayTo(home, town);
    expect(way.length).toBeGreaterThan(20);
    for (let i = 1; i < way.length; i++)
      expect(
        Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z),
      ).toBeLessThan(130);
    // From every place there is a way to the top of the hill.
    for (const r of c.roads)
      expect(c.trail(r.at[3], c.spots.summit).long).toBeLessThan(4000);
    const back = roadPath(town, home);
    expect(back.at(-1)!.x).toBeLessThan(0);
  });
});
describe("getting around", () => {
  it("drives from the city to the town along the road", () => {
    const g = start();
    const car = g.make({ x: 850, z: 102.5, yaw: -Math.PI / 2, model: 1 });
    g.place(850, 105);
    act(g, /^Take/);
    const { way } = c.trail(car, { x: 1545, z: 0 });
    expect(drive(g, way, 75)).toBe(0);
    expect(car.x).toBeGreaterThan(1530);
    expect(Math.abs(car.y - c.hill(car.x, car.z))).toBeLessThan(0.5);
    expect(g.player.hp).toBe(100);
  }, 30000);
  it("walks over a hill without falling or sinking", () => {
    const g = start();
    g.place(1700, 250);
    for (let i = 0; i < 60 * 12; i++) {
      step(g, { forward: 1, yaw: -Math.PI / 2 - 0.4 });
      const { x, y, z } = g.player;
      expect(Math.abs(y - c.hill(x, z))).toBeLessThan(0.7);
    }
    expect(g.player.x).toBeGreaterThan(1735);
    expect(g.player.hp).toBe(100);
  }, 30000);
  it("swims in the lake and gets out again", () => {
    const g = start();
    g.place(1480, -160);
    run(g, 14, { forward: 1, yaw: 0 }, () => g.player.swim);
    expect(g.player.swim).toBe(true);
    run(g, 40, { forward: 1, yaw: Math.PI }, () => !g.player.swim);
    expect(g.player.swim).toBe(false);
    expect(g.player.y).toBeGreaterThan(-2.9);
  }, 30000);
  it("stops at the mountains", () => {
    const g = start();
    g.place(1900, 700);
    run(g, 20, { forward: 1, run: true, yaw: Math.PI });
    expect(g.player.z).toBeLessThan(c.reach.z + 3);
  }, 30000);
  it("sends police cars along the country road", () => {
    const g = start();
    g.place(1545, 3);
    g.law.raise(3, 1545, 3);
    let near = 0;
    for (let i = 0; i < 60 * 40; i++) {
      step(g);
      g.player.hp = 100;
      near ||= +g.cars.some(
        (q) =>
          q.driver === "police" &&
          Math.hypot(q.x - g.player.x, q.z - g.player.z) < 25,
      );
      if (near) break;
    }
    expect(near).toBe(1);
  }, 30000);
});
describe("things to do", () => {
  it("catches a fish that rests and loses one that fights", () => {
    const g = start();
    g.place(1470, -176, c.hill(1470, -138) + 0.3);
    g.player.y = -0.2;
    step(g);
    const cash = g.player.cash;
    act(g, /^Cast/);
    run(g, 12, {}, () => g.land.line?.at === "bite");
    act(g, /^Pull/);
    run(g, 60, {}, () => {
      const l = g.land.line;
      if (l?.at === "reel" && !l.tight) g.action()!.run();
      return !g.land.line;
    });
    expect(g.player.cash).toBeGreaterThan(cash);
    expect(g.land.fish.filter(Boolean).length).toBe(1);
    act(g, /^Cast/);
    run(g, 12, {}, () => g.land.line?.at === "bite");
    act(g, /^Pull/);
    for (let i = 0; i < 3; i++) act(g, /^Pull/);
    expect(g.land.line).toBeUndefined();
    const again = start(JSON.parse(JSON.stringify(g.save())));
    expect(again.land.fish).toEqual(g.land.fish);
  }, 30000);
  it("has sensible fish at every hour", () => {
    let n = 0;
    const random = () => (n = (n * 7.13 + 0.377) % 1);
    const seen = new Set<number>();
    for (let i = 0; i < 900; i++) {
      const f = c.bite(random, i % 2 > 0, i % 3 > 1);
      seen.add(f.i);
      expect(f.cm).toBeGreaterThanOrEqual(fishes[f.i].lo);
      expect(f.cm).toBeLessThanOrEqual(fishes[f.i].hi);
    }
    expect(seen.size).toBe(fishes.length);
  });
  it("finishes every timed run, with a gold time that can be reached", () => {
    c.trials.forEach((q, i) => {
      const g = start(),
        car = g.make({ ...q.at, yaw: 0, model: i ? 0 : 2 });
      const { way } = c.trail(q.at, q.gates[0]);
      car.yaw = Math.atan2(
        car.x - (way[2] ?? q.gates[0]).x,
        car.z - (way[2] ?? q.gates[0]).z,
      );
      g.place(q.at.x + 1.6, q.at.z);
      act(g, /^Take/);
      act(g, /^Timed run/);
      const road = c.roads[[1, 2, 0][i]].at,
        from = road.findIndex(
          (n) => Math.hypot(n.x - q.at.x, n.z - q.at.z) < 9,
        );
      let time = 0;
      const all = road.slice(from + 2);
      if (!i) all.push(...road.slice(0, 3));
      drive(g, all, q.gold * 1.7, [15, 13, 24][i], 9);
      time = g.land.runs[i];
      expect(time, q.name + " " + JSON.stringify(g.land.run)).toBeGreaterThan(
        0,
      );
      expect(g.save().rural!.runs![i]).toBe(time);
    });
  }, 60000);
  it("carries whoever stands on a wagon and opens its crates", () => {
    const g = start();
    const flat = g.land.train.findIndex((w) => w.look === "flat");
    g.place(1256, 120, 3.5);
    g.land.clock = 0;
    run(g, 0.1);
    // Until it stands at the halt.
    const t = [...Array(1700)].findIndex((_, i) => c.engine(i / 10)?.v === 0);
    g.land.clock = t / 10;
    step(g);
    const w = g.land.train[flat];
    g.place(w.x, w.z + 3, c.deckOf + 0.05);
    run(g, 0.5);
    const cash = g.player.cash;
    g.place(w.x, w.z - 1.6, c.deckOf + 0.05);
    step(g);
    act(g, /^Open/);
    expect(g.player.cash).toBeGreaterThan(cash);
    g.place(w.x, w.z + 4.2, c.deckOf + 0.05);
    const off = g.player.z - w.z;
    expect(run(g, 60, {}, () => w.z < 0)).toBe(true);
    expect(Math.abs(g.player.z - w.z - off)).toBeLessThan(0.3);
    expect(Math.abs(g.player.y - c.deckOf)).toBeLessThan(0.1);
  }, 30000);
  it("does not stop for a car on the rails", () => {
    const g = start();
    g.place(1262, 25);
    const car = g.make({ x: 1250, z: 18, yaw: Math.PI / 2, model: 0 });
    g.land.clock = 0;
    run(g, 100, {}, () => car.hp < 200);
    expect(car.hp).toBeLessThan(200);
    expect(Math.abs(car.x - 1250)).toBeGreaterThan(3.5);
  }, 30000);
  it("pays once for the view from the summit", () => {
    const g = start();
    g.place(1950, 325);
    const cash = g.player.cash;
    run(g, 0.2);
    expect(g.player.cash).toBe(cash + 300);
    const h = start(g.save());
    h.place(1950, 325);
    run(h, 0.2);
    expect(h.player.cash).toBe(cash + 300);
  });
});
