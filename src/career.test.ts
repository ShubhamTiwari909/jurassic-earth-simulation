import { beforeEach, expect, it, vi } from "vitest";
import {
  bonus,
  career,
  contracts,
  locker,
  pool,
  rankOf,
  wages,
} from "./career";
import { outbreak } from "./outbreak";

vi.setConfig({ testTimeout: 40000 });
let store: Record<string, string> = {};
beforeEach(() => {
  store = {};
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => (store[k] = v),
    removeItem: (k: string) => delete store[k],
  });
});
const days = Array.from({ length: 60 }, (_, i) =>
  new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
);

it("draws three different contracts for each day", () => {
  const seen = new Set<number>();
  for (const day of days) {
    const list = contracts(day);
    expect(contracts(day)).toEqual(list);
    expect(new Set(list.map((i) => pool[i].fact)).size).toBe(3);
    list.forEach((i) => seen.add(i));
  }
  expect(seen.size).toBe(pool.length);
});
it("pays each contract once, and extra for all three", () => {
  const said: string[] = [],
    c = career(days[3], (t) => said.push(t));
  for (const job of c.today) {
    if (job.sum) for (let i = 0; i < job.goal; i++) c.note(job.fact);
    else c.note(job.fact, job.goal);
    c.note(job.fact, 999);
  }
  const all = c.today.reduce((n, j) => n + j.pay, 0) + bonus;
  expect(c.state.tags).toBe(all);
  expect(said).toHaveLength(3);
  // The same day goes on; the next day starts again and keeps the tags.
  expect(career(days[3]).state.paid).toEqual([true, true, true]);
  const next = career(days[9]);
  expect(next.state.paid).toEqual([false, false, false]);
  expect(next.state.tags).toBe(all);
});
it("sells, uses and puts away items", () => {
  const c = career(days[0]);
  expect(c.use("shotgun")).toBe(false);
  c.pay(200);
  expect(c.use("shotgun")).toBe(true);
  expect(c.use("carbine")).toBe(true);
  // One gun at a time, and spending does not lower the rank.
  expect(c.items.map((i) => i.id)).toEqual(["carbine"]);
  expect(c.state.tags).toBe(90);
  expect(rankOf(c.state.earned).name).toBe("Survivor");
  c.use("carbine");
  expect(career(days[0]).items).toEqual([]);
  expect(career(days[0]).state.owned).toEqual(["shotgun", "carbine"]);
});
it("starts afresh from broken data", () => {
  for (const bad of [
    "{",
    "[]",
    '{"tags":-4,"owned":["nope"],"used":7}',
    "null",
  ]) {
    store["wb-career"] = bad;
    const { state } = career(days[0]);
    expect(state.tags).toBe(0);
    expect(state.owned).toEqual([]);
  }
});
it("pays for points, waves and an escape", () => {
  expect(wages({ points: 1000, wave: 3, out: false })).toBe(25);
  expect(wages({ points: 0, wave: 1, out: true })).toBe(40);
  expect(locker.every((i) => i.cost > 0)).toBe(true);
});
it("brings the locker into a new run and takes it out again", () => {
  const g = outbreak(() => 0.5),
    dog = { ...g.pal!.dog };
  g.outfit({ scrap: true, gun: 9, dog: true, car: true, perk: true });
  expect(g.player.scrap).toBe(12);
  expect(g.player.gun).toBe(9);
  expect(g.pal!.dog.tame).toBe(true);
  expect(
    Math.hypot(g.pal!.dog.x - g.player.x, g.pal!.dog.z - g.player.z),
  ).toBeLessThan(3);
  expect(g.cars[0].fit).toBe(3);
  expect(g.rise.state.offer).toHaveLength(3);
  expect(outbreak(() => 0.5).resume(g.snapshot(0, 0))).toBeTruthy();
  // The other way to play keeps it, a daily run does not.
  g.choose(true);
  expect(g.player.gun).toBe(9);
  g.choose(false, days[2]);
  expect(g.pal!.dog.tame).toBe(false);
  expect(g.rise.state.offer).toHaveLength(0);
  expect(g.cars[0].fit).toBeUndefined();
  g.choose(false);
  expect(g.player.gun).toBe(9);
  g.outfit({});
  expect(g.pal!.dog).toMatchObject({ x: dog.x, z: dog.z, tame: false });
  expect(g.player.gun).toBe(0);
});
it("counts how zombies fall and keeps the count in a save", () => {
  const g = outbreak(() => 0.5);
  g.enemies.splice(
    0,
    g.enemies.length,
    { x: 0, z: -24, y: 0, kind: 0, hp: 5, calm: true },
    // The last dozen of a wave always wake up, so leave more than that.
    ...Array.from({ length: 16 }, (_, i) => ({
      x: -224 + i,
      z: 112,
      y: 0,
      kind: 1,
      hp: 1e6,
      calm: true,
    })),
  );
  g.player.gun = 9;
  g.step(0.02, 0, 0, true, 0, 0);
  for (let i = 0; i < 30; i++) g.step(0.02, 0, 0, false, 0, 0);
  expect(g.player.kills).toBe(1);
  expect(g.feats.head).toBe(1);
  expect(g.feats.quiet).toBe(1);
  g.feats.paid = 7;
  const other = outbreak(() => 0.5);
  other.resume(g.snapshot(0, 0));
  expect(other.feats).toEqual(g.feats);
});
