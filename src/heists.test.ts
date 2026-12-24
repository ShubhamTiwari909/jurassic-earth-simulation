import { beforeAll, expect, it } from "vitest";
import { capers } from "./capers";
import { wayTo, type Spot } from "./crosstown";
import { sticky } from "./gear";
import { count, heists, helpers, share, stageOf, table } from "./heists";
import { blocks, dice, free, lay, run, start, type Game } from "./heat.kit";
import { heat } from "./heat";
import { doors, fits, plots } from "./plots";
import { length, projector } from "./scenes";

beforeAll(lay);
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const rich = {
  done: capers.length,
  guns: [1, 4],
  reserve: [0, 300, 0, 0, 300],
};
const at = (n: number, seed = 7) =>
  heat(dice(seed), { ...rich, heists: n }, true);
const skip = (g: Game) => g.film.next(true);
// Goes to the table and starts whatever is next there.
function begin(g: Game, quiet = true, crew: number[] = []) {
  g.place(table.x, table.z);
  run(g, 0.2);
  const rows = g.planning();
  if (rows) {
    if (!quiet) g.choose(0);
    for (const i of crew) g.choose(1 + i);
  }
  g.action()!.run();
  skip(g);
}
const tag = (g: Game, t: string) =>
  g.people.filter((q) => q.tag === t && q.state !== "down");

it("builds rooms with ways to every place of the plan", () => {
  // Spreads over the free floor from the street, step by step.
  const reach = (from: Spot, shut: string[]) => {
    const solid = [
        ...fits,
        ...Object.entries(doors).flatMap(([n, d]) =>
          shut.includes(n) ? [d] : [],
        ),
      ].filter((b) => (b.base ?? 0) < 1.7 && far(b, from) < 90),
      step = 0.3,
      key = (x: number, z: number) => x + "," + z,
      seen = new Set([key(0, 0)]),
      queue = [[0, 0]];
    for (const [i, j] of queue)
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = i + a,
          v = j + b,
          x = from.x + u * step,
          z = from.z + v * step,
          k = key(u, v);
        if (Math.abs(u) > 120 || Math.abs(v) > 220 || seen.has(k)) continue;
        if (
          solid.some(
            (q) =>
              Math.abs(q.x - x) < q.w / 2 + 0.33 &&
              Math.abs(q.z - z) < q.d / 2 + 0.33,
          )
        )
          continue;
        seen.add(k);
        queue.push([u, v]);
      }
    return (q: Spot, r: number) => {
      for (const k of seen) {
        const [u, v] = k.split(",").map(Number);
        if (far({ x: from.x + u * step, z: from.z + v * step }, q) < r)
          return true;
      }
      return false;
    };
  };
  for (const [i, from] of [
    { x: 50, z: -128 },
    { x: -550, z: 312 },
  ].entries())
    for (const quiet of [true, false]) {
      const steps = heists[i].steps({ quiet, crew: [] }),
        open = new Set<string>();
      let ok = reach(from, ["vault", "staff", "count"]);
      for (const s of steps) {
        const spots = [
          ...(s.near ? [s.near] : []),
          ...(s.blow ? [s.blow] : []),
          ...(s.grab ?? []),
          ...(s.go && plots.some((q) => far(q, s.go!) < 45) ? [s.go] : []),
        ];
        for (const q of spots)
          expect(ok(q, s.r ?? 2.2), s.text + JSON.stringify(q)).toBe(true);
        for (const q of s.people ?? [])
          for (const w of [q, q.to ?? q])
            expect(ok(w, 0.6) || s.quiet, s.text).toBeTruthy();
        if (s.door) {
          open.add(s.door);
          ok = reach(
            from,
            Object.keys(doors).filter((d) => !open.has(d)),
          );
        }
      }
      // Without the door, the goods stay out of reach.
      const shut = reach(from, Object.keys(doors));
      expect(shut(steps.find((s) => s.worth)!.grab![0], 1.7)).toBe(false);
    }
});
it("leaves room for guards, markers and cars", () => {
  expect(free(table.x, table.z)).toBe(true);
  for (const h of heists)
    for (const steps of [
      h.prep[0].steps,
      h.prep[1].steps,
      h.steps({ quiet: true, crew: [0] }),
      h.steps({ quiet: false, crew: [0] }),
    ])
      for (const s of steps) {
        for (const q of s.people ?? [])
          for (const w of [q, q.to ?? q])
            if (!q.y)
              expect(free(w.x, w.z), h.name + JSON.stringify(w)).toBe(true);
        for (const c of s.cars ?? [])
          if (!c.craft && !c.y)
            expect(free(c.x, c.z, 1.2), h.name + JSON.stringify(c)).toBe(true);
        for (const w of s.scene?.cast ?? [])
          expect(free(w.x, w.z), h.name + w.who).toBe(true);
        // No camera inside a wall.
        for (const q of s.scene?.shots ?? [])
          for (const [x, y, z] of [q.from, q.to ?? q.from])
            expect(
              blocks.some(
                (b) =>
                  Math.abs(b.x - x) < b.w / 2 &&
                  Math.abs(b.z - z) < b.d / 2 &&
                  y > (b.base ?? 0) &&
                  y < (b.base ?? 0) + (b.h ?? 5.1),
              ),
              h.name + ": " + q.text,
            ).toBe(false);
      }
});
it("plays a scene line by line and stops the world for it", () => {
  const p = projector(),
    shot = (text: string) =>
      ({ from: [0, 0, 0], look: [1, 0, 0], who: "Moss", text }) as const;
  expect(p.now).toBeUndefined();
  p.play({ shots: [shot("One."), shot("Two.")] } as never);
  p.step(1);
  expect(p.now!.shot.text).toBe("One.");
  p.step(2);
  expect(p.now!.shot.text).toBe("Two.");
  p.next();
  expect(p.now).toBeUndefined();
  for (const h of heists)
    for (const c of h.prep)
      for (const s of c.steps)
        for (const q of s.scene?.shots ?? []) expect(length(q)).toBeLessThan(8);
  const g = at(0);
  g.place(table.x, table.z);
  run(g, 0.2);
  g.action()!.run();
  const t = g.time;
  expect(g.film.now).toBeDefined();
  run(g, 1, { forward: 1 });
  expect(g.time).toBe(t);
  run(g, 30, {}, () => !g.film.now);
  expect(g.film.now).toBeUndefined();
  expect(g.job).toBeDefined();
});
it("opens the table after three jobs and keeps the state of the plan", () => {
  const g = start({ done: 2 });
  g.place(table.x, table.z);
  run(g, 0.2);
  expect(g.action()?.label ?? "").not.toMatch("Prepare");
  const h = start({ done: 3, heists: 1 });
  h.place(table.x, table.z);
  run(h, 0.2);
  expect(h.action()!.label).toMatch(heists[0].prep[1].name);
  expect(h.save().heists).toBe(1);
  expect(start({ heists: 99 as never }).save().heists).toBe(count);
  expect(start({ heists: "x" as never }).save().heists).toBe(0);
  expect(stageOf(5)).toEqual({ heist: 1, part: 2 });
  expect(share(1000, [0, 1, 2])).toBe(600);
  expect(share(1000, [])).toBe(1000);
});
it("lets the player choose the plan and the crew", () => {
  const g = at(2);
  g.place(table.x, table.z);
  run(g, 0.2);
  expect(g.planning()!.map((q) => q.name)[0]).toBe("Quiet");
  g.choose(0);
  g.choose(1);
  g.choose(3);
  g.choose(3);
  g.choose(9);
  const rows = g.planning()!;
  expect(rows[0].name).toBe("Loud");
  expect(rows.map((q) => q.on)).toEqual([false, true, false, false]);
  expect(rows).toHaveLength(1 + helpers.length);
  g.action()!.run();
  skip(g);
  expect(g.planning()).toBeUndefined();
  expect(g.stage()!.text).toMatch("Harbour Mutual");
});
it("robs the bank quietly, and pays the crew its share", () => {
  const g = at(2),
    cash = g.player.cash;
  begin(g, true, [1]);
  const { steps } = g.job!.c;
  g.place(steps[0].go!.x, steps[0].go!.z);
  run(g, 0.1);
  skip(g);
  expect(tag(g, "bank").length).toBe(3);
  // Out of sight in the office, behind the back of the guard there.
  for (const q of tag(g, "bank")) {
    q.state = "down";
    q.age = 0;
  }
  g.place(34.2, -164.5);
  run(g, 0.2);
  g.place(29.6, -161);
  expect(run(g, 5, { down: true }, () => g.job!.step > 2)).toBe(true);
  expect(g.opened.has("vault")).toBe(false);
  g.place(46.2, -158.5);
  // The door is shut, and stays shut until the drill is through.
  run(g, 1, { forward: 1, yaw: -Math.PI / 2 });
  expect(g.player.x).toBeLessThan(47.6);
  expect(run(g, 12, {}, () => g.opened.has("vault"))).toBe(true);
  for (const q of steps[4].grab!) {
    g.place(q.x, q.z);
    run(g, 0.1);
  }
  expect(g.job!.loot).toBe(5000);
  expect(g.job!.loud).toBe(false);
  g.place(34.2, -169.5);
  run(g, 0.1);
  expect(g.law.stars).toBe(2);
  g.law.clear();
  run(g, 0.1);
  g.place(-133, 83);
  run(g, 0.1);
  expect(g.job).toBeUndefined();
  expect(g.player.cash - cash).toBe(share(5000, [1]));
  expect(g.heists).toBe(3);
  expect(g.stats.ghosts).toBe(1);
  // The vault is shut again for the next visitor.
  g.place(0, 100);
  run(g, 1);
  expect(g.opened.size).toBe(0);
});
it("turns loud once a guard sees somebody", () => {
  const g = at(2);
  begin(g);
  g.place(50, -117);
  run(g, 0.1);
  skip(g);
  g.place(50, -139);
  expect(run(g, 8, {}, () => g.job!.loud)).toBe(true);
  expect(g.law.stars).toBe(3);
  run(g, 0.5);
  expect(tag(g, "bank").every((q) => q.state === "fight")).toBe(true);
});
it("blows the door of the count room and hands out what that takes", () => {
  const g = at(5);
  begin(g, false);
  g.place(-550, 309);
  run(g, 0.1);
  skip(g);
  g.place(-550, 326);
  run(g, 0.1);
  for (const q of tag(g, "comet")) q.state = "down";
  run(g, 0.1);
  expect(g.opened.has("staff")).toBe(true);
  expect(g.stage()!.blow).toBeDefined();
  run(g, 0.1);
  expect(g.owned.has(sticky)).toBe(true);
  // A bang elsewhere opens nothing.
  g.blast(-530, 1, 330, 10, 2, true);
  run(g, 0.1);
  expect(g.opened.has("count")).toBe(false);
  g.blast(-556.5, 1, 361.5, 10, 2, true);
  run(g, 0.1);
  expect(g.opened.has("count")).toBe(true);
});
it("lifts the van off the freighter and sets it down on the island", () => {
  const g = at(8);
  begin(g, true, [2]);
  g.place(-668, -250);
  run(g, 0.1);
  skip(g);
  const van = g.cars.find((c) => c.tag === "gold")!,
    mule = g.cars.find((c) => c.tag === "mule")!;
  // Both wait where they belong, also while nobody is near.
  g.place(-100, 100);
  run(g, 1);
  g.place(-690, -250);
  run(g, 1);
  expect(van.y).toBeCloseTo(2.4, 1);
  expect(mule.y).toBeLessThan(0.1);
  expect(tag(g, "ship")).toHaveLength(4);
  expect(tag(g, "ship").every((q) => Math.abs(q.y - 2.4) < 0.1)).toBe(true);
  g.place(-714.4, -249.8, 2.4);
  run(g, 0.1);
  for (const q of tag(g, "ship")) q.state = "down";
  run(g, 0.1);
  g.place(mule.x + 3, mule.z);
  run(g, 0.1);
  g.action()!.run();
  run(g, 0.1);
  expect(g.stage()!.hook).toBe("gold");
  Object.assign(mule, { x: van.x, z: van.z, y: van.y + 7 });
  g.player.y = mule.y;
  run(g, 0.4, { trigger: true });
  expect(g.car!.load).toBe(van);
  run(g, 0.1);
  expect(g.stage()!.drop).toBeDefined();
  const { x, z } = g.stage()!.drop!.at;
  Object.assign(mule, { x, z, y: 9 });
  run(g, 1);
  run(g, 0.4, { trigger: true });
  run(g, 4);
  expect(g.stage()!.lose).toBe(true);
  g.law.clear();
  run(g, 0.1);
  expect(g.heists).toBe(count);
});
it("finishes every preparation and lets the player repeat a heist", () => {
  for (let n = 0; n < count; n++) {
    if (n % 3 === 2) continue;
    const g = at(n);
    begin(g);
    expect(g.job!.c.name).toBe(heists[stageOf(n).heist].prep[n % 3].name);
    g.abandon();
    expect(g.job).toBeUndefined();
    expect(g.heists).toBe(n);
  }
  const g = at(count);
  g.place(table.x, table.z);
  run(g, 0.2);
  expect(g.planning()![0].name).toBe(heists[0].name);
  g.choose(0);
  expect(g.planning()![0].name).toBe(heists[1].name);
  g.action()!.run();
  skip(g);
  expect(g.job!.c.name).toBe(heists[1].name);
  expect(wayTo(g.player, g.goal()!).length).toBeGreaterThan(3);
});
it("asks for feet on the deck, and gives the guards there eyes", () => {
  const g = at(8);
  begin(g);
  g.place(-668, -250);
  run(g, 0.1);
  skip(g);
  // In the water below the deck nobody is aboard.
  g.place(-714.4, -249.8, -2.8);
  run(g, 0.1);
  expect(g.stage()!.deck).toBeDefined();
  expect(g.job!.step).toBe(1);
  g.place(-714.4, -249.8, 2.4);
  run(g, 0.1);
  expect(g.job!.step).toBe(2);
  const q = tag(g, "ship").find((q) => far(q, { x: -723, z: -254 }) < 1)!;
  g.place(q.x + 1.2, q.z - 5, 2.4);
  q.yaw = 0;
  expect(run(g, 6, {}, () => g.job!.loud)).toBe(true);
});
it("keeps the police to what the plan expects", () => {
  const g = at(5);
  begin(g);
  g.place(-550, 309);
  run(g, 0.1);
  skip(g);
  g.law.raise(5, -550, 309);
  run(g, 0.1);
  expect(g.job!.loud).toBe(true);
  expect(g.law.stars).toBe(3);
});
it("leaves every guard of a quiet plan a moment to be taken unseen", () => {
  for (const [n, name, from] of [
    [2, "bank", { x: 50, z: -117 }],
    [5, "comet", { x: -550, z: 309 }],
    [8, "ship", { x: -668, z: -250 }],
  ] as const) {
    const g = at(n);
    begin(g);
    g.place(from.x, from.z);
    run(g, 0.1);
    skip(g);
    const all = tag(g, name).length;
    expect(all).toBeGreaterThan(2);
    let i = 0;
    // Waits behind each guard in turn until nobody else looks.
    for (; i < 400 && tag(g, name).length; i++) {
      const list = tag(g, name),
        q = list[i % list.length];
      run(g, 0.4);
      const quiet = !list.some(
        (o) =>
          o !== q &&
          far(o, q) < 15 &&
          Math.abs(q.y - o.y) < 2 &&
          Math.cos(o.yaw - Math.atan2(-(q.x - o.x), -(q.z - o.z))) > 0.2,
      );
      if (!quiet) continue;
      const { x, y, z } = g.player;
      g.place(q.x + Math.sin(q.yaw) * 1.2, q.z + Math.cos(q.yaw) * 1.2, q.y);
      g.ring.takedown();
      run(g, 0.9, { down: true });
      g.place(x, z, y);
    }
    expect(tag(g, name)).toEqual([]);
    expect(g.job!.loud, name).toBe(false);
    expect(g.stats.silent).toBe(all);
  }
});
