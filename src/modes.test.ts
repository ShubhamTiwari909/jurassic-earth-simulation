import { describe, expect, it } from "vitest";
import * as T from "three";
import { circuits, course, ghostAt, race, readBest } from "./race";
import { motion, obstructed } from "./driving";
import { bump } from "./rivals";
import { create as city } from "./city";
import { finish, front, line, paceAt, surf } from "./surf";
import { begin, end, escape, hazards, rides } from "./escape";
import { activity, hold, molten } from "./eruption";
import { jungle, thicket } from "./jungle";
import { outbreak } from "./outbreak";
import type { Block } from "./types";

const dt = 1 / 60;
const seeded = (n: number) => () => {
  n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
  return n / 4294967296;
};

describe("street racing", () => {
  const blocks: Block[][] = circuits.map(() => []);
  it("runs every circuit on clear streets", () => {
    const town = city(new T.Scene());
    circuits.forEach((_, i) => {
      const { nodes } = course(i),
        seen = new Set<string>();
      nodes.forEach((a, k) => {
        const b = nodes[(k + 1) % nodes.length],
          n = Math.hypot(b.x - a.x, b.z - a.z);
        for (let s = 0; s <= n; s += 50)
          for (const [u, w] of [
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ]) {
            const x = a.x + ((b.x - a.x) * s) / n + u * 8,
              z = a.z + ((b.z - a.z) * s) / n + w * 8,
              key = [Math.floor(x / 100), Math.floor(z / 100)].join();
            if (seen.has(key)) continue;
            seen.add(key);
            const tile = town.tile(
              Math.floor(x / 100) * 100 + 50,
              Math.floor(z / 100) * 100 + 50,
              true,
            );
            blocks[i].push(...tile.blocks);
            tile.dispose();
          }
        for (const q of blocks[i]) {
          if ((q.base ?? 0) > 1.8) continue;
          const along =
              ((q.x - a.x) * (b.x - a.x) + (q.z - a.z) * (b.z - a.z)) / n,
            off =
              Math.abs((q.x - a.x) * (b.z - a.z) - (q.z - a.z) * (b.x - a.x)) /
              n;
          const half = (b.x === a.x ? q.w : q.d) / 2;
          if (along > -7 && along < n + 7)
            expect(off - half).toBeGreaterThan(6.9);
        }
      });
    });
  }, 60000);
  // A careful driver following the corners.
  function lap(i: number, model: number, laps: number, level?: number) {
    const g = race(i, model, undefined, () => {}, level),
      s = g.state;
    let t = 0;
    while (s.lap < laps && t < 400) {
      const q = g.track.gates[s.gate],
        after = g.track.gates[(s.gate + 1) % g.track.gates.length];
      const d = Math.hypot(q.x - s.x, q.z - s.z),
        u = Math.max(0, 1 - d / 17),
        aim = {
          x: q.x + (after.x - q.x) * u * 0.14,
          z: q.z + (after.z - q.z) * u * 0.14,
        };
      const want = Math.atan2(s.x - aim.x, s.z - aim.z),
        turn = Math.atan2(Math.sin(s.yaw - want), Math.cos(s.yaw - want));
      const line = s.gate === g.track.gates.length - 1;
      const limit = line
        ? 40
        : Math.sqrt(8.5 ** 2 + 2 * 6 * Math.max(0, d - 14));
      g.step(
        dt,
        s.v.speed > limit || (Math.abs(turn) > 0.5 && s.v.speed > 9) ? -1 : 0.8,
        Math.max(-1, Math.min(1, turn * 3)),
        false,
        blocks[i],
      );
      t += dt;
    }
    return g;
  }
  it.each([0, 1, 2])("completes circuit %i and records a ghost", (i) => {
    const { state } = lap(i, 0, 1);
    expect(state.lap).toBe(1);
    expect(state.best!.lap).toBeGreaterThan(20);
    expect(state.best!.lap).toBeLessThan(200);
    expect(state.best!.trace.length / 3).toBeCloseTo(state.best!.lap * 10, -1);
    const back = readBest(JSON.stringify(state.best))!;
    const q = ghostAt(back.trace, back.lap / 2);
    expect(Number.isFinite(q.x + q.z + q.yaw)).toBe(true);
    expect(readBest('{"lap":1}')).toBeUndefined();
  });
  it.each([0, 1, 2])(
    "rivals race circuit %i without touching a wall",
    (i) => {
      // The fastest and the heaviest fields, wet and dry.
      for (const [model, level, rain] of [
        [2, 2, 0],
        [1, 0, 1],
      ]) {
        const g = race(i, model, undefined, () => {}, level),
          { cars } = g.rivals!;
        g.state.count = 0;
        Object.assign(g.state, { x: -4000, z: -4000 });
        let walls = 0,
          lifted = 0,
          t = 0;
        const was = cars.map(({ x, z }) => ({ x, z }));
        while (cars.some((c) => !c.done) && t < 460) {
          g.step(dt, 0, 0, false, blocks[i], rain);
          t += dt;
          cars.forEach((c, k) => {
            if (c.v.impact > 2) walls++;
            if (Math.hypot(c.x - was[k].x, c.z - was[k].z) > 3) lifted++;
            was[k] = { x: c.x, z: c.z };
          });
        }
        expect([walls, lifted, cars.map((c) => c.lap)]).toEqual([
          0,
          0,
          cars.map(() => circuits[i].laps),
        ]);
      }
    },
    60000,
  );
  it("ranks a careful driver between easy and hard rivals", () => {
    const places = [0, 2].map((level) => {
      const { state, order, margin, rivals, standings } = lap(0, 0, 3, level);
      expect(state.done).toBe(true);
      const list = order(),
        place = list.indexOf(undefined);
      expect(list).toHaveLength(4);
      for (const [k, r] of list.entries())
        if (r) expect(Math.sign(margin(r))).toBe(k < place ? -1 : 1);
      expect(rivals!.cars.filter((c) => c.done)).toHaveLength(place);
      expect(standings()).toMatch(
        level ? /^1 Mara −\d+\.\d s .* 4 You$/ : /^1 You · 2 Mara \+\d/,
      );
      return place + 1;
    });
    expect(places).toEqual([1, 4]);
  }, 60000);
  it("starts the player last and holds the grid until the signal", () => {
    const g = race(0, 0, undefined, () => {}, 1),
      { cars } = g.rivals!;
    expect(g.order().indexOf(undefined)).toBe(3);
    const x = cars.map((c) => c.x);
    g.step(dt, 1, 0, false, []);
    expect(cars.map((c) => c.x)).toEqual(x);
    expect(race(0, 0).order()).toEqual([undefined]);
  });
  it("shares a shunt between two cars and leaves them apart", () => {
    const car = (x: number, z: number, yaw: number, speed: number) => ({
      x,
      z,
      yaw,
      v: { ...motion(), speed },
    });
    // Rear-ended: the one behind slows and the one in front is pushed on.
    const a = car(0, 0, 0, 20),
      b = car(0.4, -4.3, 0, 10);
    expect(bump(a, b, 0)).toBeCloseTo(10);
    expect(a.v.speed).toBeLessThan(16);
    expect(b.v.speed).toBeGreaterThan(14);
    expect(a.v.speed + b.v.speed).toBeCloseTo(30);
    expect(bump(a, b, 0)).toBe(0);
    // Beside a wall only the free car moves, and it never enters the wall.
    const wall = [{ x: 3, z: 0, w: 2, d: 40 }],
      c = car(0.9, 0, 0, 10),
      d = car(-0.6, 0, 0, 10);
    bump(d, c, 0, wall);
    expect(obstructed(c, 0, wall)).toBe(false);
    expect(c.x - d.x).toBeGreaterThan(1.9);
  });
  it("scores a handbrake slide and loses the chain in a crash", () => {
    const g = race(0, 0);
    g.state.count = 0;
    for (let t = 0; t < 6; t += dt) g.step(dt, 1, 0, false, []);
    for (let t = 0; t < 1.2; t += dt) g.step(dt, 0.5, 1, true, []);
    expect(g.state.chain).toBeGreaterThan(20);
    const chain = g.state.chain;
    for (let t = 0; t < 2.5; t += dt) g.step(dt, 0, 0, false, []);
    expect(g.state.drift).toBeGreaterThanOrEqual(Math.floor(chain));
    g.state.chain = 50;
    g.state.v.speed = 20;
    g.step(dt, 0, 0, false, [{ x: g.state.x, z: g.state.z, w: 3, d: 3 }]);
    expect(g.state.chain).toBe(0);
  });
});

describe("train surfer", () => {
  it("keeps the viaduct clear of buildings", () => {
    const town = city(new T.Scene());
    for (let x = -4650; x <= 4650; x += 100)
      for (const z of [1150, 1250]) {
        const tile = town.tile(x, z, false);
        for (const b of tile.blocks)
          if ((b.h ?? 5) + (b.base ?? 0) > 5)
            expect(Math.abs(b.z - 1200) - b.d / 2).toBeGreaterThan(7.5);
        tile.dispose();
      }
  }, 60000);
  it("always leaves an open lane", () => {
    for (let seed = 1; seed < 13; seed++) {
      const g = surf(seeded(seed)),
        s = g.state;
      for (let t = 0; t < 600 && !s.done; t += dt) {
        const goal = g.rail.open(s.d + 1);
        if (goal !== s.lane) g.press(goal < s.lane ? "left" : "right");
        for (const a of g.rail.items) {
          if (a.lane !== s.lane || a.at < s.d || a.at > s.d + s.speed * 0.26)
            continue;
          if (a.kind === "low") g.press("up");
          if (a.kind === "high") g.press("down");
        }
        g.step(dt);
      }
      expect([seed, s.lives, s.won]).toEqual([seed, 3, true]);
      expect(s.coins).toBeGreaterThan(100);
    }
  });
  it("never draws two trains through each other", () => {
    const l = line(seeded(4));
    l.extend(3000);
    const trains = l.items.filter((a) => a.kind === "train");
    for (let d = 2700; d < 3000; d += 7)
      for (const [i, a] of trains.entries())
        for (const b of trains.slice(i + 1)) {
          if (a.lane !== b.lane || Math.max(a.at, b.at) > d + 170) continue;
          if (Math.min(front(a, d), front(b, d)) < d - 20) continue;
          expect(Math.abs(front(a, d) - front(b, d))).toBeGreaterThan(
            front(a, d) < front(b, d) ? a.len - 0.1 : b.len - 0.1,
          );
        }
  });
  it("costs a life to run into a train and none to run along its roof", () => {
    const g = surf(seeded(2)),
      s = g.state;
    g.rail.items.splice(
      0,
      Infinity,
      { kind: "ramp", lane: 0, at: 5, len: 7, k: 0, y: 0 },
      { kind: "train", lane: 0, at: 12, len: 60, k: 0, y: 0 },
    );
    while (s.d < 40) g.step(dt);
    expect(s.y).toBeCloseTo(3.3, 1);
    expect(s.lives).toBe(3);
    const h = surf(seeded(2));
    h.rail.items.splice(0, Infinity, {
      kind: "train",
      lane: 0,
      at: 12,
      len: 60,
      k: 0,
      y: 0,
    });
    while (h.state.d < 20) h.step(dt);
    expect(h.state.lives).toBe(2);
    expect(paceAt(finish)).toBeLessThan(30);
  });
});

describe("eruption escape", () => {
  function ride(i: number, seed: number, brave: boolean) {
    const g = escape(i, seeded(seed)),
      s = g.state;
    while (!s.done && s.time < 400) {
      const ahead = g.hazards.filter((a) => a.x > s.x - 1 && a.x < s.x + 24);
      let jump = false,
        best = 0,
        score = Infinity;
      for (const a of ahead)
        if (a.kind !== "rock" && a.x - s.x < s.speed * 0.32) jump = true;
      for (let z = -6; z <= 6; z += 0.5) {
        let bad = Math.abs(z - s.z) * 0.1;
        for (const a of ahead)
          if (a.kind === "rock" && Math.abs(a.z - z) < a.r + 1) bad += 5;
        for (const b of g.bombs)
          if (b.t > 0 && Math.abs(b.z - z) < 3.6) bad += 3;
        if (bad < score) [score, best] = [bad, z];
      }
      g.step(
        dt,
        brave && s.stamina > 0.05 ? 1 : 0,
        Math.max(-1, Math.min(1, (best - s.z) * 0.8)),
        jump,
      );
    }
    return s;
  }
  it.each([0, 1, 2])(
    "can be won on ride %i and lost by standing still",
    (i) => {
      let wins = 0;
      for (let seed = 1; seed < 9; seed++) if (ride(i, seed, true).won) wins++;
      expect(wins).toBeGreaterThanOrEqual(6);
      const g = escape(i, seeded(3));
      while (!g.state.done) g.step(dt, -1, 1, false);
      expect(g.state.won).toBe(false);
    },
  );
  it("places hazards on the lava-free lane inside the route", () => {
    for (const a of hazards(seeded(6))) {
      expect(a.x).toBeGreaterThan(begin + 60);
      expect(a.x).toBeLessThan(end);
    }
    for (let x = begin; x < end; x += 3) expect(molten(x, 0, 1)).toBe(false);
    expect(rides.every((r) => r.sprint > r.run)).toBe(true);
  });
  it("holds the eruption only while the mode asks for it", () => {
    const before = activity(500, 7);
    const event = {
      age: 9,
      duration: 99,
      warning: 0,
      blast: 0,
      power: 1,
      surge: 1,
    };
    hold(event);
    expect(activity(500, 7)).toBe(event);
    hold();
    expect(activity(500, 7)).toEqual(before);
  });
});

describe("dino survival", () => {
  const game = () => outbreak(seeded(5), () => {}, jungle());
  it("sends a raptor pack that reaches the player through the trees", () => {
    const g = game();
    expect(g.cars.length).toBe(0);
    expect(g.walls).toEqual(thicket());
    expect(g.walls.length).toBeGreaterThan(1000);
    for (const c of g.crates) expect(g.clear(c.x, c.z)).toBe(true);
    expect(g.enemies.length).toBe(28);
    expect(g.enemies.every((e) => e.kind !== 5)).toBe(true);
    for (let t = 0; t < 40 && g.player.hp === 100; t += 0.02)
      g.step(0.02, 0, 0, false, 0, 0);
    expect(g.player.hp).toBeLessThan(100);
  });
  it("continues to a named boss, the next wave and a saved run", () => {
    const g = game();
    for (let i = 0; i < 500 && !g.boss; i++) {
      for (const e of g.enemies) e.hp = 0;
      g.step(0.02, 0, 0, false, 0, 0);
    }
    expect(g.boss!.name).toContain("Ironhide");
    for (const e of g.enemies) e.hp = 0;
    g.boss!.enemy.hp = 0;
    g.step(0.02, 0, 0, false, 0, 0);
    expect(g.player.wave).toBe(2);
    expect(g.enemies.length).toBe(38);
    const h = game();
    expect(h.resume(g.snapshot(1, 0))).toEqual({ yaw: 1, pitch: 0 });
    expect(h.player.wave).toBe(2);
    const supply = h.crates.find((c) => c.gun === -2)!,
      { scrap } = h.player;
    Object.assign(h.player, { x: supply.x, z: supply.z, hp: 50 });
    h.use();
    expect(h.player.scrap).toBe(scrap + 8);
    expect(h.player.hp).toBe(75);
  });
});
