import { expect, it } from "vitest";
import { Scene } from "three";
import { create } from "./city";
import { safe, worlds } from "./navigation";
import { apart } from "./outing";
import { addresses, front, goods, inside, places, spots } from "./places";
import { tunes } from "./music";
import type { Block } from "./types";

const city = create(new Scene());
const solid = new Map<string, Block[]>();
for (const p of places) {
  const blocks: Block[] = [];
  for (const x of new Set(
    [p.x - p.half, p.x, p.x + p.half].map(
      (n) => Math.floor(n / 100) * 100 + 50,
    ),
  ))
    blocks.push(...city.tile(x, 50, true).blocks);
  solid.set(p.key, blocks);
}
// Every spot that can be walked to from the street, on a grid of 25 cm.
function reach(key: string) {
  const p = places.find((q) => q.key === key)!,
    blocks = solid.get(key)!,
    seen = new Set<string>(),
    todo = [[0, 68]];
  const free = (a: number, b: number) =>
    safe("city", p.x + a / 4, p.z + b / 4, blocks);
  while (todo.length) {
    const [a, b] = todo.pop()!,
      id = a + "," + b;
    if (seen.has(id) || Math.abs(a / 4) > p.half || b > 68 || b / 4 < -p.back)
      continue;
    if (!free(a, b)) continue;
    seen.add(id);
    todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
  }
  return [...seen].map((s) => s.split(",").map((n) => Number(n) / 4));
}
it.each(places.map((p) => p.key))(
  "lets visitors reach everything in %s",
  (key) => {
    const p = places.find((q) => q.key === key)!,
      ground = reach(key);
    expect(ground.length).toBeGreaterThan(500);
    for (const s of spots.filter((q) => q.at === key))
      expect(
        ground.some(([u, v]) => Math.hypot(s.u - u, s.v - v) < s.r * 0.8),
        s.id,
      ).toBe(true);
    if (key === "market")
      for (const g of goods)
        expect(
          ground.some(([u, v]) => Math.hypot(g.u - u, g.v - v) < 1.5),
          g.name,
        ).toBe(true);
    // Nobody can walk through the walls or down the shooting lanes.
    if (key === "range") expect(ground.every(([, v]) => v > 0.7)).toBe(true);
    expect(
      ground.every(([u, v]) => v > front - 0.6 || Math.abs(u) < p.half),
    ).toBe(true);
  },
);
it("shows the places on the map and knows who is inside", () => {
  for (const [name, [x, z]] of Object.entries(addresses)) {
    expect(worlds.city.places).toHaveProperty(name);
    expect(inside(x, z)).toBeUndefined();
    expect(inside(x, z - 17)?.name).toBe(name);
  }
  const club = places.find((p) => p.key === "club")!;
  expect(apart({ x: club.x, z: club.z }, club)).toBe(0);
  expect(apart({ x: club.x, z: club.z + front + 5 }, club)).toBeCloseTo(5);
});
it("writes tunes with sensible notes for at least a minute", () => {
  for (const tune of tunes) {
    let count = 0;
    const fine = (...n: number[]) => {
      count++;
      for (const v of n) expect(Number.isFinite(v)).toBe(true);
    };
    const note = (n: number, long: number, level = 1) => {
      fine(n, long, level);
      expect(n).toBeGreaterThan(24);
      expect(n).toBeLessThan(100);
      expect(long).toBeGreaterThan(0);
    };
    for (let i = 0; i < 1024; i++)
      tune.play(i, {
        kick: (l = 1) => fine(l),
        snare: (l = 1) => fine(l),
        hat: (l = 1, g = 1) => fine(l, g),
        bass: note,
        chord: (all, long, level) => all.forEach((n) => note(n, long, level)),
        lead: note,
      });
    expect(count, tune.name).toBeGreaterThan(800);
  }
});
