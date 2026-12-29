import { beforeAll, describe, expect, it } from "vitest";
import { around, free, idle, lay, run, start, type Game } from "./heat.kit";
import { known, ways } from "./jail";
import { at, coastOf, gateway, rock, rockBed, spots, wall } from "./rock";

beforeAll(lay);
const far = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const day = { dark: 0 },
  night = { dark: 1 };
// Arrested with this many stars, and awake again.
function arrested(stars: number, save = {}) {
  const g = start({ cash: 1000, guns: [1, 2], ...save });
  run(g, 2);
  g.law.raise(stars, g.player.x, g.player.z);
  // An officer right beside a player who stands still.
  const q = g.people.find((q) => q.role === "civil")!;
  const held = () => {
    Object.assign(q, { role: "police", state: "fight", hp: 85, cool: 9 });
    Object.assign(q, { x: g.player.x + 1, z: g.player.z, y: g.player.y });
    g.player.hp = 100;
    return !!g.down;
  };
  if (!g.people.includes(q)) g.people.push(q);
  expect(run(g, 4, {}, held)).toBe(true);
  expect(g.down!.kind).toBe("caught");
  run(g, 4, {}, () => !g.down);
  return g;
}
const go = (g: Game, to: { x: number; z: number }) => {
  Object.assign(g.player, { x: to.x, z: to.z, y: 0, vy: 0 });
};
// Presses the action button once it offers this.
function act(g: Game, label: string, world = day) {
  run(g, 1 / 30, {}, undefined, world);
  expect(g.action()?.label ?? "").toContain(label);
  g.action()!.run();
}
// Nobody looks: the wardens stand in a far corner with their backs turned.
function away(g: Game) {
  for (const q of g.people)
    if (q.tag === "rock" && q.role === "police") {
      const spot = at(42, 32);
      Object.assign(q, { ...spot, post: [spot, spot], yaw: -Math.PI / 2 });
    }
}
describe("Cormorant Rock", () => {
  it("lies in the sea, with dry ground at every place that matters", () => {
    for (const [name, q] of Object.entries(spots)) {
      if (name === "boat") expect(coastOf(q.x, q.z)).toBeGreaterThan(8);
      else expect(rockBed(q.x, q.z), name).toBe(0);
      if (!["boat", "poster", "bunk"].includes(name))
        expect(free(q.x, q.z, 0.3), name).toBe(true);
    }
    expect(rockBed(rock.x - 140, rock.z)).toBeLessThan(-3);
  });
  it("takes nobody with three stars", () => {
    const g = arrested(3);
    expect(g.jail.on).toBe(false);
    expect(g.player.cash).toBe(800);
  });
  it("takes whoever had four, keeps the guns safe and asks for no money", () => {
    const g = arrested(4);
    expect(g.jail.on).toBe(true);
    expect(far(g.player, spots.cell)).toBeLessThan(2);
    expect(g.player.cash).toBe(1000);
    expect([...g.owned]).not.toContain(1);
    // Whoever closes the page there has lost nothing.
    expect(g.save().guns).toEqual(expect.arrayContaining([1, 2]));
  });
  it("lets go at once with one key, for the price of a hospital", () => {
    for (const [cash, left] of [
      [1000, 800],
      [9000, 8750],
      [0, 0],
    ]) {
      const g = arrested(4, { cash });
      g.jail.serve();
      run(g, 0.1);
      expect(g.jail.on).toBe(false);
      expect(g.player.cash).toBe(left);
      expect([...g.owned]).toEqual(expect.arrayContaining([1, 2]));
      expect(g.people.some((q) => q.tag === "rock")).toBe(false);
      expect(g.broke.size).toBe(0);
    }
  });
  it("shuts the gate", () => {
    const g = arrested(4);
    away(g);
    go(g, at(wall.x - 3, gateway.z));
    run(g, 2, { forward: 1, yaw: -Math.PI / 2 });
    expect(g.player.x).toBeLessThan(rock.x + wall.x);
  });
  it("lets a spoon dig a tunnel", () => {
    const g = arrested(4);
    away(g);
    go(g, spots.spoon);
    act(g, "spoon");
    go(g, spots.poster);
    for (let i = 0; i < 3; i++) {
      act(g, "Dig");
      run(g, 3.2, {}, undefined, day);
    }
    expect(g.jail.dug).toBe(3);
    act(g, "tunnel");
    expect(far(g.player, spots.hole)).toBeLessThan(1);
    // Out on the sea nobody follows.
    go(g, at(0, -170));
    run(g, 0.2);
    expect(g.jail.on).toBe(false);
    expect([...g.broke]).toEqual([0]);
    expect(g.player.cash).toBe(1750);
    expect([...g.owned]).toEqual(expect.arrayContaining([1, 2]));
  });
  it("hides somebody with a bag in the van, and nobody without one", () => {
    const g = arrested(4);
    away(g);
    go(g, at(31, gateway.z - 4));
    run(g, 14, {}, () => !!g.jail.van()?.here);
    act(g, "You need a bag");
    expect(g.jail.on).toBe(true);
    go(g, spots.bags);
    act(g, "bag");
    go(g, at(31, gateway.z - 4));
    act(g, "sheets");
    expect(g.jail.on).toBe(false);
    expect([...g.broke]).toEqual([1]);
    expect(far(g.player, { x: -690, z: -152 })).toBeLessThan(1);
  });
  it("starts a riot once three of them agree", () => {
    const g = arrested(4);
    away(g);
    for (const name of ["Bolo", "Ferris", "Wick", "Sal"]) {
      const q = known.find((q) => q.name === name)!;
      go(g, { x: q.x + 1.2, z: q.z });
      act(g, name);
    }
    expect(g.jail.riot).toBeGreaterThan(60);
    expect(g.jail.open()).toBe(true);
    go(g, at(wall.x - 3, gateway.z));
    run(g, 3, { forward: 1, yaw: -Math.PI / 2 });
    expect(g.player.x).toBeGreaterThan(rock.x + wall.x);
    go(g, at(200, 0));
    run(g, 0.2);
    expect([...g.broke]).toEqual([2]);
    expect(g.law.stars).toBe(2);
  });
  it("hangs a rope at night only, and a boat waits", () => {
    const g = arrested(4);
    away(g);
    go(g, spots.rope);
    act(g, "No rope");
    expect(g.jail.out).toBeUndefined();
    go(g, { x: spots.bunk.x, z: spots.bunk.z + 1.2 });
    act(g, "Sleep");
    expect(g.jail.night).toBe(true);
    expect(g.jail.night).toBe(false);
    go(g, spots.rope);
    act(g, "Climb", night);
    expect(g.jail.out).toBe(3);
    go(g, spots.boat);
    act(g, "aboard", night);
    expect([...g.broke]).toEqual([3]);
  });
  it("sends whoever is seen back to the cell, and no further", () => {
    const g = arrested(4);
    away(g);
    go(g, spots.spoon);
    const q = g.people.find((q) => q.tag === "rock" && q.role === "police")!;
    const spot = { x: spots.spoon.x, z: spots.spoon.z + 5 };
    Object.assign(q, { ...spot, post: [spot, spot], yaw: 0 });
    act(g, "spoon");
    expect(far(g.player, spots.cell)).toBeLessThan(2);
    expect(g.player.hp).toBe(100);
    expect(g.player.cash).toBe(1000);
  });
  it("finds people in its lights at night, not in their cell", () => {
    const g = arrested(4);
    away(g);
    run(g, 6, {}, undefined, night);
    expect(g.jail.alarm).toBe(0);
    const caught = () => far(g.player, spots.cell) < 2;
    let was = false;
    for (let i = 0; i < 240 && !was; i++) {
      go(g, g.jail.beam(0));
      g.step(1 / 60, idle, { blocks: around(g.player), rain: 0, ...night });
      was = caught();
    }
    expect(was).toBe(true);
  });
  it("pays for every way out once, and remembers them", () => {
    const g = arrested(4, { breaks: [1, 9, -1] });
    expect([...g.broke]).toEqual([1]);
    away(g);
    go(g, spots.bags);
    act(g, "bag");
    go(g, at(31, gateway.z - 4));
    run(g, 14, {}, () => !!g.jail.van()?.here);
    act(g, "sheets");
    expect(g.player.cash).toBe(1000);
    expect(g.save().breaks).toEqual([1]);
    expect(ways).toHaveLength(4);
  });
});
