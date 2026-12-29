import { beforeAll, describe, expect, it } from "vitest";
import { reads, second } from "./duo";
import { leash, nap, still, sturdy, type Turn } from "./guest";
import { lay, run, start, type Game } from "./heat.kit";
import { sprints } from "./calls";

const act = (
  g: Game,
  seconds: number,
  turn: Partial<Turn> = {},
  input = {},
  stop?: () => boolean,
) => run(g, seconds, input, stop, { second: { ...still, ...turn } });
// A button that goes down and up again.
const press = (g: Game, what: "use" | "next") => {
  act(g, 0.05, { [what]: true });
  act(g, 0.05);
};
const far = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const street = (save = {}) => {
  const g = start(save);
  Object.assign(g.player, { x: 0, z: 60, y: 0 });
  act(g, 0.5);
  g.friend.start();
  act(g, 0.1);
  return g;
};
// A free car next to somebody.
const park = (g: Game, q: { x: number; z: number }, dx = 2.6) => {
  const c = g.cars.find((c) => c.kind === "car" && !c.crew && !c.dead)!;
  Object.assign(c, { x: q.x + dx, y: 0, z: q.z, yaw: 0, vx: 0, vz: 0 });
  c.v.speed = 0;
  return c;
};
const pad = (buttons: Record<number, number>, axes = [0, 0, 0, 0]) => ({
  axes,
  buttons: Array.from({ length: 17 }, (_, i) => ({
    pressed: (buttons[i] ?? 0) > 0.5,
    value: buttons[i] ?? 0,
  })),
});
describe("two players", () => {
  beforeAll(lay, 60000);
  it("changes nothing for one", () => {
    const g = start();
    run(g, 3);
    expect(g.friend.body).toBeUndefined();
    expect(g.people.some((q) => q.guest)).toBe(false);
  });
  it("walks, runs and jumps on its own", () => {
    const g = street(),
      q = g.friend.body!,
      from = { x: q.x, z: q.z },
      mine = { x: g.player.x, z: g.player.z };
    act(g, 2, { forward: 1 });
    const walked = far(q, from);
    expect(walked).toBeGreaterThan(4);
    expect(far(g.player, mine)).toBeLessThan(0.1);
    const mid = { x: q.x, z: q.z };
    act(g, 2, { forward: 1, run: true });
    expect(far(q, mid)).toBeGreaterThan(walked * 1.3);
    act(g, 0.25, { up: true });
    expect(q.y).toBeGreaterThan(0.4);
    act(g, 2);
    expect(q.y).toBeLessThan(0.3);
  });
  it("is no member of the crew and takes no orders", () => {
    const g = street();
    expect(g.squad.mates).toHaveLength(0);
    expect(g.save()).toEqual(expect.not.objectContaining({ guest: true }));
  });
  it("drives a car of its own, and gets out again", () => {
    const g = street(),
      q = g.friend.body!,
      c = park(g, q);
    act(g, 0.1);
    expect(g.friend.label).toBe("Take the wheel");
    press(g, "use");
    expect(g.friend.car).toBe(c);
    expect(g.car).toBeUndefined();
    const from = { x: c.x, z: c.z };
    act(g, 3, { forward: 1 });
    expect(far(c, from)).toBeGreaterThan(15);
    expect(far(q, c)).toBeLessThan(2);
    // The first player cannot take it away.
    Object.assign(g.player, { x: c.x + 1.8, z: c.z });
    act(g, 0.05);
    expect(g.action()?.label ?? "").not.toMatch(/drive|take/i);
    act(g, 6, { forward: -1 }, {}, () => Math.abs(c.v.speed) < 1);
    press(g, "use");
    expect(g.friend.car).toBeUndefined();
    expect(c.crew).toBe(0);
  });
  it("rides along with the first player", () => {
    const g = street(),
      q = g.friend.body!,
      c = park(g, g.player);
    act(g, 0.05);
    g.action()!.run();
    expect(g.car).toBe(c);
    Object.assign(q, { x: c.x + 2, z: c.z, y: 0 });
    act(g, 0.05);
    expect(g.friend.label).toBe("Ride along");
    press(g, "use");
    expect(g.friend.riding).toBe(true);
    act(g, 3, {}, { forward: 1 });
    expect(far(q, c)).toBeLessThan(2);
  });
  it("shoots, reloads by itself, and changes only to guns they own", () => {
    const g = street();
    expect(g.friend.gun).toBe(0);
    press(g, "next");
    expect(g.friend.gun).toBe(0);
    g.owned.add(1);
    press(g, "next");
    expect(g.friend.gun).toBe(1);
    act(g, 4, { fire: true }, {}, () => g.friend.rounds === undefined);
    expect(g.friend.rounds).toBeUndefined();
    act(g, 3);
    expect(g.friend.rounds).toBe(30);
  });
  it("gets up with help, or alone after a while", () => {
    const g = street(),
      q = g.friend.body!;
    g.friend.hurt(999);
    expect(q.state).toBe("down");
    Object.assign(q, { x: g.player.x + 1, z: g.player.z });
    act(g, 0.05);
    expect(g.action()?.label).toMatch(/Help Player 2/);
    g.action()!.run();
    expect(q.state).toBe("fight");
    g.friend.hurt(999);
    act(g, nap + 1);
    expect(q.state).toBe("fight");
    expect(q.hp).toBeGreaterThan(0);
    expect(q.hp).toBeLessThan(sturdy);
  });
  it("is brought back from too far away", () => {
    const g = street(),
      q = g.friend.body!;
    q.z += leash + 40;
    act(g, 4);
    expect(far(q, g.player)).toBeLessThan(6);
  });
  it("is fished out of the river", () => {
    const g = street(),
      q = g.friend.body!;
    Object.assign(q, { x: -700, z: 60, y: -3 });
    act(g, 1);
    expect(far(q, g.player)).toBeLessThan(6);
    expect(g.friend.text).toMatch(/Fished/);
  });
  it("starts beside the others in a race, and may win it for both", () => {
    const s = sprints[0],
      g = start({ cash: 5000 });
    Object.assign(g.player, { x: s.at.x, z: s.at.z, y: 0 });
    act(g, 0.3);
    g.friend.start();
    const q = g.friend.body!,
      [mine, theirs] = g.cars.filter((c) => c.kind === "car" && !c.crew);
    Object.assign(mine, { x: s.at.x + 1.9, z: s.at.z, y: 0 });
    act(g, 0.05);
    Object.assign(g.player, { x: s.at.x, z: s.at.z });
    act(g, 0.05);
    g.action()!.run();
    expect(g.car).toBeDefined();
    Object.assign(g.car!, { x: s.at.x, z: s.at.z });
    q.seat = undefined;
    Object.assign(q, { x: s.at.x + 9, z: s.at.z, y: 0 });
    Object.assign(theirs, { x: s.at.x + 11, z: s.at.z, y: 0 });
    act(g, 0.05);
    press(g, "use");
    expect(g.friend.car).toBeDefined();
    const cash = g.player.cash;
    expect(g.action()?.label).toMatch(/^Race: /);
    g.action()!.run();
    act(g, 1, { forward: 1 });
    // Nobody leaves before the green light.
    expect(g.friend.car!.v.speed).toBe(0);
    act(g, 2.5);
    for (const at of s.gates) {
      Object.assign(g.friend.car!, { x: at.x, z: at.z });
      act(g, 0.05);
    }
    for (const at of s.gates) {
      Object.assign(g.car!, { x: at.x, z: at.z });
      act(g, 0.05);
    }
    expect(g.job).toBeUndefined();
    expect(g.player.cash).toBeGreaterThan(cash);
  });
  it("leaves without a trace", () => {
    const g = street(),
      c = park(g, g.friend.body!);
    act(g, 0.05);
    press(g, "use");
    g.friend.end();
    act(g, 1);
    expect(g.friend.body).toBeUndefined();
    expect(g.people.some((q) => q.guest)).toBe(false);
    expect(c.crew).toBe(0);
  });
});
describe("the second controller", () => {
  it("has pedals in a car and a gun on foot", () => {
    const right = pad({ 7: 1 });
    expect(reads(right, false)).toMatchObject({ fire: true, forward: 0 });
    expect(reads(right, true)).toMatchObject({ fire: false, forward: 1 });
    expect(reads(pad({ 6: 1 }), false).aim).toBe(true);
    expect(reads(pad({ 6: 1 }), true)).toMatchObject({
      aim: false,
      forward: -1,
    });
    expect(reads(pad({}, [0, -1, 0, 0]), false)).toMatchObject({
      forward: 1,
      run: true,
    });
    expect(reads(pad({}, [0.1, 0.05, 0.1, 0]), false)).toMatchObject({
      right: 0,
      look: [0, 0],
    });
  });
  it("belongs to whoever does not have the first one", () => {
    expect(second([])).toBeUndefined();
    expect(second([2])).toBe(2);
    expect(second([0, 1])).toBe(1);
    expect(second([0, 1], 1)).toBe(0);
  });
});
