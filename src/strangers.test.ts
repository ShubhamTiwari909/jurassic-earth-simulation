import { beforeAll, expect, it } from "vitest";
import { free, idle, lay, run, start, around, type Game } from "./heat.kit";
import { capers } from "./capers";
import { wet } from "./hoods";
import { play } from "./story.kit";
import { legends, sights, strangers, told, treasures } from "./strangers";

beforeAll(lay);
const pages = (g: Game) => {
  g.phone.toggle(true);
  g.choose(g.planning()!.findIndex((r) => r.name === "Strangers"));
  return g.planning()!;
};
it("lets every stranger tell every story", () => {
  const g = start({ done: capers.length, cash: 0 });
  let pay = 0;
  for (const [i, s] of strangers.entries()) {
    for (const [n, c] of s.stories.entries()) {
      g.law.clear();
      if (g.car) g.action()!.run();
      g.place(s.at.x, s.at.z + 1.5);
      run(g, 0.2);
      expect(g.action()!.label).toBe("Talk to " + s.name);
      g.action()!.run();
      expect(g.job!.c.name).toBe(c.name);
      expect(g.film.now?.cast[0].who, c.name).toBe(s.name);
      const steps = play(g, {});
      expect(g.job, c.name + ": " + steps.at(-1)).toBeUndefined();
      expect(g.odd.met[i], c.name + ": " + g.banner?.line).toBe(n + 1);
      pay += c.pay;
    }
    g.law.clear();
    if (g.car) g.action()!.run();
    g.place(s.at.x, s.at.z + 1.5);
    run(g, 0.2);
    g.action()!.run();
    expect(g.job).toBeUndefined();
  }
  expect(g.odd.count).toBe(told);
  expect(told).toBe(23);
  expect(strangers).toHaveLength(10);
  expect(g.player.cash).toBeGreaterThanOrEqual(pay);
  expect(g.progress).toBe(capers.length);
}, 60000);
it("puts strangers, their people and their things in the open", () => {
  const bad: string[] = [];
  for (const s of strangers)
    for (const c of s.stories)
      for (const t of c.steps) {
        const spots = [
          s.at,
          t.near,
          t.snap,
          ...(t.go && !wet(t.go.x, t.go.z) ? [t.go] : []),
          ...(t.grab ?? []),
          ...(t.people ?? []).flatMap((q) => [q, q.to]),
        ];
        for (const q of spots)
          if (q && !free(q.x, q.z)) bad.push(c.name + " " + q.x + "," + q.z);
        for (const w of t.cars ?? [])
          if (w.kind !== "boat" && !free(w.x, w.z, 2.2))
            bad.push(c.name + " car " + w.x + "," + w.z);
      }
  for (const [i, s] of strangers.entries())
    for (const q of [
      ...capers.map((c) => c.at),
      ...strangers.slice(i + 1).map((o) => o.at),
    ])
      if (Math.hypot(q.x - s.at.x, q.z - s.at.z) < 6)
        bad.push(s.name + " stands in the way at " + q.x + "," + q.z);
  for (const x of treasures)
    if (!free(x.x, x.z, 0.8)) bad.push("treasure " + x.x + "," + x.z);
  expect(bad).toEqual([]);
});
it("digs up one map after the other", () => {
  const g = start({ cash: 0 });
  // The second place gives nothing before the first.
  g.place(treasures[1].x, treasures[1].z);
  run(g, 0.2);
  expect(g.action()?.label).not.toBe("Dig here");
  for (const [i, x] of treasures.entries()) {
    g.place(x.x, x.z);
    run(g, 0.2);
    expect(g.action()?.label, x.clue).toBe("Dig here");
    g.action()!.run();
    // Whoever walks away has to begin again.
    if (!i) {
      g.place(x.x + 2, x.z);
      run(g, 0.2);
      expect(g.odd.digging).toBe(0);
      expect(g.odd.dug).toBe(0);
      g.action()!.run();
    }
    run(g, 3.2);
    expect(g.odd.dug).toBe(i + 1);
  }
  expect(g.player.cash).toBe(treasures.reduce((n, x) => n + x.pay, 0));
  expect(pages(g)[1].note).toBe("6 of 6");
});
it("counts sights once, and only from close enough", () => {
  const g = start({ cash: 0 }),
    q = sights[5],
    eye = { x: q.x, y: 3, z: q.z + 24 };
  expect(g.odd.snapped([5], { ...eye, z: q.z + 400 })).toBe("");
  expect(g.odd.snapped([5], eye)).toContain("Quick coat");
  expect(g.odd.snapped([5], eye)).toBe("");
  expect(g.player.cash).toBe(150);
  for (let i = 0; i < sights.length; i++)
    g.odd.snapped([i], { ...sights[i], z: sights[i].z + sights[i].size });
  expect(g.odd.seen.size).toBe(10);
  expect(g.player.cash).toBe(150 * 10 + 2000);
});
it("shows legends only in their weather, and never up close", () => {
  const g = start({ cash: 0 });
  const live = (dark: number, rain: number) => {
    for (let i = 0; i < 3; i++)
      g.step(1 / 60, idle, { blocks: around(g.player), rain, dark });
    return g.odd.about().map((l) => l.look);
  };
  g.place(-100, 100);
  expect(live(0, 0)).toEqual(["kite"]);
  expect(live(1, 0)).toEqual(["keeper", "lights", "cab"]);
  expect(live(0, 1)).toEqual(["nessa"]);
  // By day a photo of the empty pier proves nothing.
  const pier = legends[0],
    eye = { x: pier.x, y: 1.6, z: pier.z - 16 };
  live(0, 0);
  expect(g.odd.snapped([100], eye)).toBe("");
  live(1, 0);
  expect(g.odd.snapped([100], eye)).toContain("Proof!");
  // It leaves when somebody comes, and is back later.
  g.place(pier.x, pier.z - 5);
  expect(live(1, 0)).not.toContain("keeper");
  g.place(pier.x + 40, pier.z);
  expect(live(1, 0)).not.toContain("keeper");
  g.place(pier.x + 120, pier.z);
  expect(live(1, 0)).toContain("keeper");
});
it("keeps everything in the save, and survives a broken one", () => {
  const g = start({ met: [2, 1], dug: 3, seen: [0, 4], proof: [2] });
  expect(g.odd.met.slice(0, 3)).toEqual([2, 1, 0]);
  const again = start(g.save());
  expect(again.odd.dug).toBe(3);
  expect([...again.odd.seen]).toEqual([0, 4]);
  expect([...again.odd.proof]).toEqual([2]);
  const bad = start({ met: "x", dug: -4, seen: [99, "a", 1], proof: {} });
  expect(bad.odd.count).toBe(0);
  expect(bad.odd.dug).toBe(0);
  expect([...bad.odd.seen]).toEqual([1]);
  expect(bad.odd.proof.size).toBe(0);
});
it("shows the way to a stranger and opens the old map", () => {
  const g = start({});
  g.place(-190, 300);
  let rows = pages(g);
  expect(rows.map((r) => r.note)).toEqual([
    "0 of 23",
    "0 of 6",
    "0 of 10",
    "0 of 5",
    "",
  ]);
  g.choose(0);
  expect(g.planning()).toBeUndefined();
  expect(g.mark).toEqual(strangers[0].at);
  rows = pages(g);
  g.choose(1);
  expect(g.screen).toBe("treasure");
  expect(g.planning()).toBeUndefined();
});
