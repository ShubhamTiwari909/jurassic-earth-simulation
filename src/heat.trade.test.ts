// Long random play as an owner of firms. See heat.long.test.ts.
import { beforeAll, expect, it } from "vitest";
import { order, type Input } from "./heat";
import { around, dice, idle, lay, start } from "./heat.kit";
import { holdings } from "./estate";

beforeAll(lay, 60000);
it("survives a random life of business without a broken number", async () => {
  const roll = dice(31),
    seen = new Set<string>();
  let rides = 0;
  for (let n = 0; n < 24; n++) {
    await new Promise((done) => setTimeout(done, 5));
    const g = start({
      cash: n % 3 ? 40000 : 900,
      guns: order,
      reserve: Array(16).fill(500),
      armour: 100,
    });
    let input: Partial<Input> = {};
    for (let i = 0; i < 90 * 30; i++) {
      if (i % 15 === 0) {
        input = {
          forward: roll() < 0.6 ? 1 : 0,
          right: roll() * 2 - 1,
          run: roll() < 0.5,
          fire: roll() < 0.1,
          boost: roll() < 0.3,
          yaw: (input.yaw ?? 0) + roll() - 0.5,
          pitch: roll() * 0.8 - 0.5,
        };
        g.choose(Math.floor(roll() * 6));
        // Passengers need a driver who waits for them.
        const busy = g.car && (g.stage()?.pick || g.stage()?.alight);
        if (roll() < 0.4 && !busy) g.action()?.run();
        if (roll() < 0.01) g.abandon();
        if (roll() < 0.2) g.law.clear();
      }
      if (i % 120 === 0 && !g.down) {
        const goal = g.job
          ? g.goal()
          : holdings[Math.floor(roll() * holdings.length)].at;
        if (g.car?.kind === "car" && goal) {
          g.car.x = goal.x - (g.stage()?.pick ? 6.7 : 0);
          g.car.z = goal.z;
          if (g.stage()?.pick) g.car.v.speed = 0;
        } else if (goal && !g.car) g.place(goal.x, goal.z);
      }
      if (g.stage()?.pick && g.car) input.forward = 0;
      if (g.job) seen.add(g.job.c.name);
      rides = Math.max(rides, g.estate.rides);
      g.step(
        1 / 30,
        { ...idle, ...input },
        { blocks: around(g.player), rain: 0 },
      );
      g.events();
      if (i % 30) continue;
      const { x, y, z, hp, cash } = g.player;
      expect([x, y, z, hp, cash, ...g.estate.till].every(Number.isFinite)).toBe(
        true,
      );
      expect(cash).toBeGreaterThanOrEqual(0);
      for (const q of [...g.people, ...g.cars])
        expect(Number.isFinite(q.x + q.y + q.z + q.yaw)).toBe(true);
      expect(g.people.length).toBeLessThan(90);
      expect(g.cars.length).toBeLessThan(75);
    }
    const saved = JSON.parse(JSON.stringify(g.save()));
    expect(start(saved).save().estate).toEqual(saved.estate);
  }
  expect(seen.size).toBeGreaterThan(4);
  expect(rides).toBeGreaterThan(0);
}, 120000);
