// Long random play through heists. The files beside this one hold business
// and city life, so that all of them can run at the same time.
import { beforeAll, expect, it } from "vitest";
import { order, type Input } from "./heat";
import { around, dice, idle, lay, start } from "./heat.kit";
import { capers } from "./capers";
import { count, table } from "./heists";

beforeAll(lay, 60000);
it("survives random heists without a broken number", async () => {
  const roll = dice(23),
    steps = new Set<string>();
  let loud = 0,
    scenes = 0;
  for (let n = 0; n < 24; n++) {
    await new Promise((done) => setTimeout(done, 5));
    const at = n % count,
      g = start({
        done: capers.length,
        heists: at,
        guns: order,
        reserve: Array(16).fill(500),
        armour: 100,
      });
    g.place(table.x, table.z);
    let input: Partial<Input> = {};
    for (let i = 0; i < 90 * 30; i++) {
      if (i % 15 === 0) {
        input = {
          forward: roll() < 0.6 ? 1 : 0,
          right: roll() * 2 - 1,
          up: roll() < 0.2,
          down: roll() < 0.3,
          run: roll() < 0.5,
          fire: roll() < 0.2,
          boost: roll() < 0.3,
          trigger: roll() < 0.1,
          yaw: (input.yaw ?? 0) + roll() - 0.5,
          pitch: roll() * 0.8 - 0.5,
        };
        g.choose(Math.floor(roll() * 5));
        if (roll() < 0.4) g.action()?.run();
        if (roll() < 0.2) g.cycle();
        if (roll() < 0.01) g.abandon();
        if (roll() < 0.3) g.film.next(roll() < 0.3);
        if (roll() < 0.1) g.law.clear();
      }
      // Jumps to wherever the plan goes next.
      if (i % 150 === 0 && !g.down) {
        const goal = g.job ? g.goal() : table;
        if (goal && !g.car) g.place(goal.x, goal.z);
        else if (goal && g.car && g.car.kind !== "heli") {
          g.car.x = goal.x;
          g.car.z = goal.z;
        }
      }
      if (g.job) {
        steps.add(at + ":" + g.job.step);
        if (g.job.loud) loud++;
      }
      if (g.film.now) scenes++;
      g.step(
        1 / 30,
        { ...idle, ...input },
        { blocks: around(g.player), rain: 0 },
      );
      g.events();
      if (i % 30) continue;
      const { x, y, z, hp, cash } = g.player;
      expect([x, y, z, hp, cash].every(Number.isFinite)).toBe(true);
      expect(cash).toBeGreaterThanOrEqual(0);
      for (const q of [...g.people, ...g.cars])
        expect(Number.isFinite(q.x + q.y + q.z + q.yaw)).toBe(true);
      expect(g.people.length).toBeLessThan(90);
    }
  }
  expect(loud).toBeGreaterThan(0);
  expect(scenes).toBeGreaterThan(0);
  expect(steps.size).toBeGreaterThan(20);
}, 120000);
