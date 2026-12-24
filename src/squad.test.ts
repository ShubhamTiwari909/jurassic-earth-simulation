import { afterEach, beforeAll, expect, it } from "vitest";
import { places } from "./crosstown";
import { ours } from "./gangs";
import { heat } from "./heat";
import { dice, lay, run, start, type Game } from "./heat.kit";
import { corners } from "./hoods";
import { mercy, ranks, vigour } from "./squad";

beforeAll(lay, 60000);
afterEach(() => new Promise<void>((done) => setTimeout(done, 5)));
const crew = (n: number) => ({
  squad: { respect: 80, names: ["Juno", "Marek", "Tavi"].slice(0, n) },
});
const near = (g: Game, r: number) =>
  g.squad.mates.every(
    (q) => Math.hypot(q.x - g.player.x, q.z - g.player.z) < r,
  );

it("lets people at the safe house join once there is respect", () => {
  const g = start({ cash: 200 });
  g.place(places.safe.x + 4.6, places.safe.z + 1.5);
  run(g, 1);
  expect(g.people.some((q) => q.gang === ours)).toBe(false);
  g.squad.earn(ranks[0]);
  expect(g.message).toContain("respect");
  g.place(0, -200);
  run(g, 1);
  g.place(places.safe.x + 4.6, places.safe.z + 1.5);
  run(g, 1);
  const act = g.action()!;
  expect(act.label).toBe("Recruit · 50 credits");
  act.run();
  expect(g.squad.mates.length).toBe(1);
  expect(g.player.cash).toBe(150);
  // There is only one place so far.
  expect(g.action()?.label ?? "").not.toContain("Recruit");
  g.squad.earn(ranks[1]);
  expect(g.squad.room).toBe(2);
  run(g, 0.2);
  g.place(places.safe.x + 6.2, places.safe.z + 1.8);
  expect(g.action()!.label).toContain("Recruit");
});

it("follows round corners, holds a place and catches up", () => {
  const g = start(crew(3));
  g.place(-250, -147);
  run(g, 1);
  expect(g.squad.mates.length).toBe(3);
  run(g, 20, { forward: 1, run: true, yaw: 0 });
  run(g, 8);
  expect(near(g, 9)).toBe(true);
  g.squad.command(1);
  const at = g.squad.mates.map((q) => [q.x, q.z]);
  g.place(g.player.x + 30, g.player.z);
  run(g, 5);
  g.squad.mates.forEach((q, i) =>
    expect(Math.hypot(q.x - at[i][0], q.z - at[i][1])).toBeLessThan(1),
  );
  g.squad.command(0);
  g.place(120, 90);
  run(g, 8);
  expect(near(g, 16)).toBe(true);
});

it("rides along, shoots from the car and gets out again", () => {
  const g = start(crew(2));
  g.place(100, 178);
  run(g, 1);
  const c = g.make({ kind: "car", model: 0, x: 104, z: 178 });
  g.place(101.6, 178);
  run(g, 0.2);
  g.action()!.run();
  expect(g.car).toBe(c);
  expect(run(g, 8, {}, () => g.squad.mates.every((q) => q.seat))).toBe(true);
  const foe = g.person("gang", 104, 160, { gang: 0, mad: 60, state: "fight" });
  expect(run(g, 25, {}, () => foe.state === "down")).toBe(true);
  // Nobody blames the player for that.
  expect(g.law.stars).toBe(0);
  g.action()!.run();
  run(g, 0.5);
  expect(g.squad.mates.every((q) => q.seat === undefined)).toBe(true);
  expect(near(g, 6)).toBe(true);
});

it("fights, falls, and gets up with help or is gone", () => {
  const g = start(crew(2));
  g.place(100, 178);
  run(g, 1);
  const foe = g.person("crew", 100, 158, { state: "fight" });
  expect(
    run(g, 30, {}, () => ((g.player.hp = 100), foe.state === "down")),
  ).toBe(true);
  const [a, b] = g.squad.mates;
  // The player cannot hurt them.
  g.blast(a.x, 1, a.z, 300, 3, true);
  expect(a.state).toBe("fight");
  g.blast(a.x, 1, a.z, 300, 1, false);
  expect(a.state).toBe("down");
  g.player.hp = 100;
  run(g, 0.2);
  g.place(a.x + 1, a.z);
  g.action()!.run();
  expect(a.state).toBe("fight");
  expect(a.hp).toBeGreaterThan(vigour / 2);
  b.hp = 0;
  Object.assign(b, { state: "down", age: 0 });
  run(g, mercy + 1);
  expect(g.squad.mates).toEqual([a]);
});

it("charges on command and comes back by itself", () => {
  // How close somebody gets to an enemy who stays where they are.
  const reach = (order: number) => {
    const g = start(crew(3));
    g.place(100, 178);
    run(g, 1);
    const foe = g.person("gang", 100, 146, { gang: 0, state: "fight" });
    g.squad.command(order);
    let closest = 99;
    run(g, 8, {}, () => {
      g.player.hp = 100;
      Object.assign(foe, { x: 100, z: 146, hp: 80, mad: 60 });
      for (const q of g.squad.mates)
        closest = Math.min(closest, Math.hypot(q.x - foe.x, q.z - foe.z));
      return false;
    });
    foe.state = "down";
    run(g, 7);
    return [closest, g.squad.order];
  };
  const [charge, after] = reach(2),
    [stay] = reach(1);
  expect(charge).toBeLessThan(15);
  expect(after).toBe(0);
  expect(stay).toBeGreaterThan(24);
});

it("keeps respect and names in the save, and reads older ones", () => {
  const g = start(crew(2));
  run(g, 1);
  const again = heat(dice(), JSON.parse(JSON.stringify(g.save())));
  run(again, 1);
  expect(again.squad.mates.map((q) => q.mate)).toEqual(["Juno", "Marek"]);
  expect(again.squad.respect).toBe(80);
  expect(start({ done: 4 }).squad.respect).toBe(40);
  for (const squad of [{}, { respect: "x", names: [1, "nobody"] }]) {
    const h = heat(dice(), { squad } as never);
    run(h, 0.5);
    expect(h.squad.mates).toEqual([]);
    expect(h.squad.respect).toBe(0);
  }
});

it("goes with the player to the hospital", () => {
  const g = start(crew(2));
  const c = corners[0];
  g.place(c.x, c.z + 8);
  run(g, 1);
  g.blast(g.player.x, 1, g.player.z, 900, 0.7, false);
  run(g, 0.2);
  expect(g.down).toBeDefined();
  run(g, 14);
  expect(g.down).toBeUndefined();
  expect(near(g, 18)).toBe(true);
});
