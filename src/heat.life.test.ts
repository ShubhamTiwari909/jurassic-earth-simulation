// Long random play through city life. See heat.long.test.ts.
import { beforeAll, expect, it } from "vitest";
import { order, type Input } from "./heat";
import { around, dice, idle, lay, start } from "./heat.kit";
import { bays as ranks, sprints } from "./calls";
import { ramps } from "./ramps";

beforeAll(lay, 60000);
it("survives a random day in the living city without a broken number", async () => {
  const roll = dice(57),
    seen = new Set<string>(),
    met = new Set<string>();
  let flights = 0,
    looks = 0;
  for (let n = 0; n < 24; n++) {
    await new Promise((done) => setTimeout(done, 5));
    const g = start({
      cash: n % 4 ? 5000 : 0,
      guns: order,
      reserve: Array(16).fill(500),
    });
    let input: Partial<Input> = {};
    for (let i = 0; i < 90 * 30; i++) {
      if (i % 15 === 0) {
        input = {
          forward: roll() < 0.8 ? 1 : -1,
          right: roll() * 2 - 1,
          run: roll() < 0.5,
          fire: roll() < 0.4,
          boost: roll() < 0.3,
          yaw: (input.yaw ?? 0) + roll() - 0.5,
          pitch: roll() * 0.8 - 0.5,
        };
        if (roll() < 0.3) g.phone.toggle();
        g.choose(Math.floor(roll() * 7));
        if (g.screen) looks++;
        if (roll() < 0.2) g.action()?.run();
        if (roll() < 0.02) g.abandon();
        if (roll() < 0.3) g.law.clear();
        if (roll() < 0.05)
          g.mark = { x: roll() * 1200 - 600, z: roll() * 1200 - 600 };
      }
      if (i % 150 === 0 && !g.down) {
        const pick = Math.floor(roll() * 4),
          goal = g.goal();
        if (g.job && goal) {
          if (g.car?.kind === "car") {
            g.car.x = goal.x - 5;
            g.car.z = goal.z;
          }
        } else if (pick === 0) {
          const { x, z } = Object.values(ranks)[Math.floor(roll() * 3)];
          if (g.car?.kind === "car" && !g.job) g.action()?.run();
          if (!g.car) {
            g.place(x + 2, z);
            g.phone.toggle(false);
            g.action()?.run();
            g.choose(0);
          }
        } else if (pick === 1) {
          const { at } = sprints[Math.floor(roll() * 3)];
          if (g.car?.kind === "car") Object.assign(g.car, { x: at.x, z: at.z });
          else {
            g.make({ x: at.x, z: at.z });
            g.place(at.x + 2, at.z);
            g.action()?.run();
          }
          g.action()?.run();
        } else if (pick === 2 && g.car?.kind === "car") {
          const r = ramps[Math.floor(roll() * ramps.length)];
          g.car.x = r.x;
          g.car.z = r.z + Math.cos(r.yaw) * 14;
          g.car.yaw = r.yaw;
          g.car.v.speed = 26;
        } else {
          g.street.start();
          const at = g.street.now?.at;
          if (at && !g.car) g.place(at.x + 1.5, at.z);
        }
      }
      if (g.job) seen.add(g.job.c.name);
      if (g.street.now) met.add(g.street.now.kind);
      if (g.leaps.air) flights++;
      g.step(
        1 / 30,
        { ...idle, ...input },
        { blocks: around(g.player), rain: 0, dark: n % 2 },
      );
      g.events();
      if (i % 30) continue;
      const { x, y, z, hp, cash } = g.player;
      expect([x, y, z, hp, cash].every(Number.isFinite)).toBe(true);
      expect(cash).toBeGreaterThanOrEqual(0);
      for (const q of [...g.people, ...g.cars])
        expect(Number.isFinite(q.x + q.y + q.z + q.yaw)).toBe(true);
      expect(g.people.length).toBeLessThan(90);
      expect(g.cars.length).toBeLessThan(75);
    }
    const saved = JSON.parse(JSON.stringify(g.save()));
    const again = start(saved).save();
    expect([again.calls, again.won, again.jumps, again.helped]).toEqual([
      saved.calls,
      saved.won,
      saved.jumps,
      saved.helped,
    ]);
  }
  expect(seen.size).toBeGreaterThan(5);
  expect(met.size).toBeGreaterThan(4);
  expect(flights).toBeGreaterThan(8);
  expect(looks).toBeGreaterThan(5);
}, 120000);
