import { afterEach, beforeAll, expect, it } from "vitest";
import { bribes, outfits } from "./chase-map";
import { places } from "./crosstown";
import { heat } from "./heat";
import { dice, free, lay, run, start, type Game } from "./heat.kit";

beforeAll(lay, 60000);
afterEach(() => new Promise<void>((done) => setTimeout(done, 5)));
const wheel = (g: Game, x: number, z: number, yaw = 0) => {
  g.place(x, z);
  const c = g.make({ x: x + 2.2, z, yaw });
  run(g, 1 / 60);
  g.action()!.run();
  Object.assign(c, { x, z, yaw });
  g.people.length = 0;
  return c;
};
it("puts every badge and the clothes shop in the open", () => {
  expect([...bribes, places.threads].filter((q) => !free(q.x, q.z))).toEqual(
    [],
  );
});
it("blocks the road ahead, and the spikes take a tyre", () => {
  const g = start(),
    c = wheel(g, 102, 330);
  g.law.raise(3, 0, 0);
  run(g, 14, { forward: 1, yaw: 0 }, () => {
    g.player.hp = 100;
    c.hp = 220;
    // Straight ahead on a free lane.
    if (Math.abs(c.x - 102) > 3) Object.assign(c, { x: 102, yaw: 0 });
    return g.hunters.blocks.length > 0;
  });
  const [b] = g.hunters.blocks;
  expect(b).toBeDefined();
  expect(b.vertical).toBe(true);
  expect(b.z).toBeLessThan(c.z - 60);
  const wall = g.cars.filter((q) => q.hold);
  expect(wall.length).toBe(2);
  // The gap is where the spikes are.
  for (const q of wall) expect(Math.abs(q.x - b.x)).toBeGreaterThan(4);
  Object.assign(c, { x: b.x, z: b.z + 25, yaw: 0 });
  c.v.speed = 20;
  run(g, 4, { forward: 1, yaw: 0 }, () => c.z < b.z - 9);
  expect(c.flat).toBeTruthy();
  expect(g.hunters.broken).toBe(1);
  // No more than a limp home.
  run(g, 5, { forward: 1, yaw: 0 }, () => {
    c.hp = 220;
    return false;
  });
  expect(c.v.speed).toBeLessThan(15);
});
it("sends cars to the sides and in front of a fleeing player", () => {
  const g = start(),
    c = wheel(g, 102, 330);
  g.law.raise(2, 0, 0);
  c.v.speed = 18;
  const pack = [0, 1, 2, 3].map((i) =>
    g.make({
      x: 98 + i * 2,
      z: 345 + i * 6,
      model: 8,
      driver: "police",
      crew: 2,
    }),
  );
  expect(g.hunters.slot(pack[0])).toBeUndefined();
  const [a, b, front] = pack.slice(1).map((q) => g.hunters.slot(q)!);
  expect(Math.sign(a.way.x - c.x)).toBe(-Math.sign(b.way.x - c.x));
  expect(front.way.z).toBeLessThan(a.way.z - 4);
  // In place it brakes.
  pack[3].z = c.z - 20;
  expect(g.hunters.slot(pack[3])!.limit).toBeLessThan(18);
  // Nobody boxes a tank in.
  c.kind = "tank";
  expect(g.hunters.slot(pack[3])).toBeUndefined();
});
it("loses the light of a helicopter at night, not by day", () => {
  const caught = (dark: number) => {
    const g = start();
    g.place(100, 178);
    g.law.raise(4, 100, 178);
    const c = g.make({
      kind: "heli",
      driver: "police",
      crew: 1,
      x: 100,
      y: 40,
      z: 190,
    });
    let n = 0;
    run(
      g,
      12,
      { forward: 1, run: true, yaw: 0 },
      () => {
        g.player.hp = 100;
        for (let i = g.cars.length - 1; i >= 0; i--)
          if (g.cars[i] !== c) g.cars.splice(i, 1);
        g.people.length = 0;
        if (g.seen) n++;
        return false;
      },
      { dark },
    );
    return n;
  };
  const day = caught(0),
    night = caught(1);
  expect(day).toBeGreaterThan(500);
  expect(night).toBeLessThan(day * 0.7);
});
it("sends vans with four heavily armed people at four stars", () => {
  const g = start();
  g.place(100, 178);
  let van;
  run(g, 60, {}, () => {
    g.law.raise(4, 100, 178);
    g.player.hp = 100;
    van ??= g.cars.find((c) => c.van);
    return g.people.some((q) => q.elite);
  });
  expect(van).toBeDefined();
  expect(g.people.filter((q) => q.elite).length).toBe(4);
});
it("takes a star away for a badge, once in four minutes", () => {
  const g = start();
  g.place(bribes[0].x, bribes[0].z);
  run(g, 0.1);
  expect(g.hunters.back[0]).toBe(0);
  g.law.raise(3, 0, 0);
  run(g, 0.05);
  expect(g.law.stars).toBe(2);
  run(g, 0.5);
  expect(g.law.stars).toBe(2);
});
it("hides in new clothes, but not while somebody watches", () => {
  const g = start({ cash: 100 });
  g.place(places.safe.x, places.safe.z);
  run(g, 0.1);
  g.people.length = 0;
  g.law.raise(3, 500, 500);
  run(g, 0.5);
  expect(g.action()!.label).toBe("Change clothes");
  g.action()!.run();
  expect(g.law.stars).toBe(3);
  run(g, 1.5, {}, () => {
    g.people.length = 0;
    g.cars.length = 0;
    return false;
  });
  g.action()!.run();
  expect(g.law.stars).toBe(0);
  expect(g.outfit).toBe(1);
  const h = heat(dice(), JSON.parse(JSON.stringify(g.save())));
  expect(h.outfit).toBe(1);
  // The shop takes money and knows every outfit.
  h.place(places.threads.x, places.threads.z);
  run(h, 0.1);
  h.action()!.run();
  expect([h.outfit, h.player.cash]).toEqual([2, 40]);
  expect(heat(dice(), { outfit: outfits.length }).outfit).toBe(0);
});
it("shortens the search for whoever changes cars unseen", () => {
  const g = start();
  g.place(100, 178);
  g.law.raise(2, 600, 600);
  run(g, 2, {}, () => {
    g.people.length = 0;
    g.cars.length = 0;
    return false;
  });
  const before = g.law.unseen;
  g.make({ x: 102.2, z: 178 });
  run(g, 1 / 60);
  g.action()!.run();
  expect(g.law.unseen).toBeGreaterThan(before + 5);
});
it("lets the guards lose the player when the lights of the base go out", () => {
  const g = start({ done: 5 });
  g.place(288.5, 288.5);
  run(g, 0.1);
  g.action()!.run();
  const boxes = g.stage()!.grab!;
  g.place(boxes[0].x + 20, boxes[0].z);
  run(g, 0.1);
  g.law.raise(4, g.player.x, g.player.z);
  const near = g.person("army", g.player.x + 6, g.player.z, { state: "fight" }),
    away = g.person("army", g.player.x + 30, g.player.z, { state: "fight" });
  for (const [i] of boxes.entries()) g.job!.got.add(i);
  run(g, 1 / 60);
  expect(g.job!.step).toBe(1);
  expect(g.law.stars).toBeLessThan(2);
  expect(near.state).toBe("fight");
  expect(away.state).toBe("post");
});
it("offers to skip a job after three failed tries", () => {
  const g = start({ done: 3, cash: 50 });
  g.begin();
  g.skip();
  expect(g.progress).toBe(3);
  for (let i = 0; i < 3; i++) {
    expect(g.stuck).toBe(false);
    if (!g.job) g.begin();
    g.abandon();
  }
  expect(g.stuck).toBe(true);
  g.skip();
  expect([g.progress, g.stuck, g.player.cash]).toEqual([4, false, 50]);
  expect(g.save().done).toBe(4);
});
