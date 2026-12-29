// Long random play outside the city: on foot, on wheels and on the train.
import { beforeAll, expect, it } from "vitest";
import { edge, hill, inland, land, rail, spots, trials } from "./country";
import { order, type Input } from "./heat";
import { around, dice, idle, lay, start } from "./heat.kit";

beforeAll(lay, 60000);
it("survives a random life in the country", async () => {
  const roll = dice(57),
    seen = new Set<string>();
  const targets = [
    ...trials.map((q) => q.at),
    ...Object.values(spots),
    { x: rail.x + 5, z: 120 },
    { x: 1250, z: 20 },
  ];
  for (let n = 0; n < 20; n++) {
    await new Promise((done) => setTimeout(done, 5));
    const g = start({
      cash: 500,
      guns: order,
      reserve: Array(16).fill(500),
      armour: 100,
    });
    let input: Partial<Input> = {};
    g.land.clock = roll() * 300;
    for (let i = 0; i < 70 * 30; i++) {
      // A boat stays on the water.
      if (i % 300 === 0 && !g.down && g.car?.kind !== "boat") {
        const at = targets[Math.floor(roll() * targets.length)];
        if (g.car) Object.assign(g.car, { x: at.x, z: at.z });
        else {
          g.place(at.x, at.z);
          if (roll() < 0.6)
            g.make({
              x: at.x + 3,
              z: at.z,
              yaw: roll() * 6,
              model: [0, 1, 2, 5][Math.floor(roll() * 4)],
            });
        }
        if (roll() < 0.2) g.law.raise(1 + Math.floor(roll() * 5), at.x, at.z);
      }
      if (i % 15 === 0) {
        input = {
          forward: roll() < 0.7 ? 1 : roll() < 0.5 ? 0 : -1,
          right: roll() * 2 - 1,
          up: roll() < 0.2,
          run: roll() < 0.5,
          fire: roll() < 0.15,
          boost: roll() < 0.3,
          yaw: (input.yaw ?? 0) + roll() - 0.5,
          pitch: roll() * 0.8 - 0.5,
        };
        if (roll() < 0.4) g.action()?.run();
        if (roll() < 0.1) g.law.clear();
      }
      if (g.land.line) seen.add("line");
      if (g.land.run) seen.add("run");
      if (g.land.peak) seen.add("peak");
      if (g.car) seen.add(g.car.kind);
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
      // Never through the ground, and never out of the country at the back.
      if (inland(x, z)) expect(y).toBeGreaterThan(hill(x, z) - 0.8);
      if (x > edge && Math.abs(z) < 900) expect(x).toBeLessThan(land.x1);
      for (const q of [...g.people, ...g.cars]) {
        expect(Number.isFinite(q.x + q.y + q.z + q.yaw)).toBe(true);
        if (inland(q.x, q.z)) expect(q.y).toBeGreaterThan(hill(q.x, q.z) - 3.5);
      }
      expect(g.people.length).toBeLessThan(90);
      expect(g.cars.length).toBeLessThan(90);
    }
  }
  expect([...seen]).toEqual(
    expect.arrayContaining(["line", "run", "peak", "car", "boat"]),
  );
}, 120000);
