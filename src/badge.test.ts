import { beforeAll, expect, it } from "vitest";
import { beats, call, desk, files, open, rankOf, ranks } from "./badge";
import { uniform } from "./chase-map";
import { curbs } from "./firms";
import {
  around,
  dice,
  free,
  idle,
  lay,
  run,
  start,
  type Game,
} from "./heat.kit";
import { far } from "./story.kit";

beforeAll(lay);
const row = (g: Game, name: string) => {
  const i = g.planning()!.findIndex((r) => r.name.startsWith(name));
  expect(i, name).toBeGreaterThanOrEqual(0);
  g.choose(i);
};
const patrol = (g: Game, x = 104.6, z = 240) => {
  const c = g.make({ x, z, model: 8, hp: 900 });
  g.place(x, z + 3.4);
  run(g, 0.1);
  g.action()!.run();
  expect(g.car).toBe(c);
  row(g, "Start");
  return c;
};
// Gives the patrol a call of this kind right away.
const send = (g: Game, kind: (typeof beats)[number], n = 1) => {
  const q = curbs().reduce((a, b) =>
      Math.abs(far(b, g.player) - 160) < Math.abs(far(a, g.player) - 160)
        ? b
        : a,
    ),
    next = call(kind, q, g.player, 200, dice(n), n);
  for (const s of next.steps) if (s.wreck || s.pull) s.car = "duty";
  Object.assign(g.job!, {
    c: { ...g.job!.c, steps: [...g.job!.c.steps, ...next.steps] },
  });
  g.cars.find((c) => c.tag === "suspect")!.hp = 50;
  run(g, 0.1);
  return next.steps;
};
it("puts the desk, scenes, clues and hiding places in the open", () => {
  const bad: string[] = [];
  const check = (name: string, q: { x: number; z: number }, r = 0.34) => {
    if (!free(q.x, q.z, r)) bad.push(name + " " + q.x + "," + q.z);
  };
  check("desk", desk);
  check("clerk", { x: desk.x - 1.3, z: desk.z });
  for (const f of files)
    for (const s of f.steps) {
      for (const q of [...(s.clues ?? []), ...(s.people ?? [])])
        check(f.name, q);
      for (const q of s.cars ?? []) check(f.name + " car", q, 2.2);
    }
  for (let i = -5; i < 6; i++)
    for (let j = -6; j < 6; j++)
      if (open(i, j))
        for (const e of [-1, 1])
          for (const s of [-1, 1])
            check("corner", { x: i * 100 + e * 11.5, z: j * 100 + s * 11.5 });
  expect(bad).toEqual([]);
});
it("has exactly one suspect for the clues of every case", () => {
  for (const f of files) {
    const a = f.steps.find((s) => s.accuse)!.accuse!;
    expect(a.options).toHaveLength(3);
    expect(a.options[a.right]).toBeDefined();
    // The buttons are small.
    for (const o of a.options) expect(o.line.length).toBeLessThan(48);
  }
  expect(files.map((f) => f.need)).toEqual(
    files.map((f) => f.need).sort((a, b) => a - b),
  );
});
it("solves every case from the desk to the arrest", () => {
  const g = start({ duty: { points: 60, closed: [] }, cash: 0 });
  for (const [i, f] of files.entries()) {
    if (g.car) g.action()!.run();
    g.place(desk.x, desk.z);
    run(g, 0.2);
    row(g, f.name);
    expect(g.job!.file).toBe(i);
    g.film.next(true);
    const wrong = f.steps.find((s) => s.accuse)!.accuse!;
    for (let n = 0; g.job && n < 40; n++) {
      const s = g.stage()!;
      g.film.next(true);
      g.player.hp = 100;
      if (s.clues) {
        const k = s.clues.findIndex((_, k) => !g.job!.got.has(k));
        g.place(s.clues[k].x, s.clues[k].z);
        run(g, 0.1);
        expect(g.action()!.label).toBe("Look closer");
        g.action()!.run();
      } else if (s.accuse) {
        if (i === 1 && !g.job.wrong) {
          g.choose((wrong.right + 1) % 3);
          expect(g.stage()).toBe(s);
          expect(g.planning()![(wrong.right + 1) % 3].on).toBe(true);
        }
        g.choose(wrong.right);
      } else if (s.wreck) g.cars.find((c) => c.tag === s.wreck)!.hp = 10;
      else if (s.cuff) {
        const q = g.people.find((q) => q.tag === s.cuff)!;
        expect(q, f.name).toBeDefined();
        g.place(q.x + 1, q.z);
        g.step(1 / 60, idle, { blocks: around(g.player), rain: 0 });
        expect(g.action()!.label).toBe("Arrest");
        g.action()!.run();
      } else g.place(s.go!.x, s.go!.z);
      run(g, 0.2);
    }
    expect(g.job, f.name).toBeUndefined();
    expect(g.station.closed.has(i), f.name).toBe(true);
    expect(g.law.stars, f.name).toBe(0);
  }
  const all = files.reduce((n, f) => n + f.pay, 0);
  // One wrong answer cost a quarter of the second case.
  expect(g.player.cash).toBeGreaterThanOrEqual(all - files[1].pay / 4);
  expect(g.station.points).toBe(60 + 4 * files.length);
  expect(g.save().duty.closed).toHaveLength(files.length);
}, 60000);
it("lets somebody run, get tired and be caught by a runner", () => {
  const times: number[] = [];
  for (const seed of [1, 2, 3, 4, 5]) {
    const g = start();
    patrol(g);
    const steps = send(g, "thief", seed);
    g.car!.v.speed = 0;
    g.action()!.run();
    const at = steps[0].go!;
    g.place(at.x + 14, at.z);
    run(g, 0.2);
    expect(g.stage()!.cuff).toBe("thief");
    const q = g.people.find((q) => q.tag === "thief")!;
    let t = 0,
      went = 0,
      last = { x: q.x, z: q.z };
    while (t < 90 && far(q, g.player) > 2) {
      const yaw = Math.atan2(-(q.x - g.player.x), -(q.z - g.player.z));
      run(g, 0.1, { forward: 1, run: true, yaw });
      went += far(last, q);
      last = { x: q.x, z: q.z };
      t += 0.1;
    }
    expect(went / t, "runs").toBeGreaterThan(2);
    times.push(t);
    expect(t, "seed " + seed).toBeLessThan(90);
    g.action()!.run();
    run(g, 0.1);
    expect(g.job!.shift!.n).toBe(1);
    expect(g.station.points).toBe(1);
    expect(g.law.stars).toBe(0);
  }
  // Neither at once nor never.
  expect(Math.min(...times)).toBeGreaterThan(8);
}, 30000);
it("closes a road, and the spikes end the chase", () => {
  let burst = 0,
    closed = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const g = start();
    patrol(g, 104.6, -240 + seed * 3);
    run(g, 0.2);
    const c = g.cars.find((c) => c.tag === "suspect")!;
    expect(g.roads).toBe(1);
    run(g, 0.05, { trigger: true });
    expect(g.roads).toBe(0);
    let t = 0;
    while (t < 40 && !c.flat) {
      // Stays in sight without touching.
      g.place(c.x + 60, c.z);
      Object.assign(g.car!, { vx: 0, vz: 0, y: 40 });
      run(g, 0.1);
      if (g.hunters.blocks.length) closed++;
      t += 0.1;
      if (!g.job || g.stage()?.wreck !== "suspect") break;
    }
    if (!c.flat) continue;
    burst++;
    for (let k = 0; k < 24 && !g.job!.shift!.n; k++) {
      g.place(c.x + 6, c.z);
      run(g, 0.1);
    }
    expect(g.job!.shift!.n, "seed " + seed).toBe(1);
    // Nothing of the closed road stays behind.
    expect(g.cars.filter((c) => c.tag === "road")).toHaveLength(0);
    expect(g.people.filter((q) => q.tag === "road")).toHaveLength(0);
  }
  expect(closed).toBeGreaterThan(0);
  expect(burst).toBeGreaterThanOrEqual(4);
});
it("pulls a fast car over", () => {
  for (const seed of [1, 2, 3, 4]) {
    const g = start();
    patrol(g);
    send(g, "speeder", seed);
    const c = g.cars.find((c) => c.tag === "speeder")!,
      from = { x: c.x, z: c.z };
    run(g, 6);
    expect(far(c, from), "drives").toBeGreaterThan(40);
    const trail: { x: number; z: number }[] = [];
    for (let t = 0; t < 14 && g.stage()?.pull; t += 0.1) {
      trail.push({ x: c.x, z: c.z });
      const at = trail.findLast((q) => far(q, c) > 14) ?? {
        x: c.x,
        z: c.z + 14,
      };
      g.place(at.x, at.z);
      g.car!.v.speed = 0;
      run(g, 0.1);
    }
    expect(g.job!.shift!.n, "seed " + seed).toBe(1);
    expect(c.driver).toBeUndefined();
  }
});
it("goes on from one kind of call to the next", () => {
  const g = start();
  patrol(g);
  const kinds: string[] = [];
  for (let n = 0; n < 7; n++) {
    const from = g.job!.shift!.n;
    for (let k = 0; g.job && g.job.shift!.n === from && k < 9; k++) {
      const s = g.stage()!;
      if (!k)
        kinds.push(
          s.pull
            ? "speeder"
            : s.bails
              ? "getaway"
              : s.wreck
                ? "car"
                : s.people![0].tag,
        );
      if (s.wreck) g.cars.find((c) => c.tag === s.wreck)!.hp = 10;
      else if (s.pull) g.cars.find((c) => c.tag === s.pull)!.there = true;
      else if (s.fight)
        for (const q of g.people)
          q.state = q.tag === s.fight ? "down" : q.state;
      else if (s.cuff) {
        const own = g.car!;
        own.v.speed = 0;
        g.action()!.run();
        const q = g.people.find((q) => q.tag === s.cuff)!;
        Object.assign(g.player, { x: q.x + 1, z: q.z });
        g.action()!.run();
        g.place(own.x + 3, own.z);
        run(g, 0.1);
        g.action()!.run();
      } else {
        g.place(s.go!.x, s.go!.z);
        g.car!.v.speed = 0;
      }
      run(g, 1, {}, () => g.stage() !== s);
    }
  }
  expect(kinds).toEqual([
    "car",
    "thief",
    "speeder",
    "brawl",
    "getaway",
    "car",
    "thief",
  ]);
  expect(g.calls[2]).toBe(7);
  expect(g.station.rank).toBe(1);
});
it("promotes, opens files and lends a uniform", () => {
  expect(ranks.map((r) => rankOf(r.need))).toEqual([0, 1, 2, 3, 4]);
  const g = start({ duty: { points: 1.5, closed: [9, "x", 0] } });
  expect(g.station.points).toBe(1);
  expect([...g.station.closed]).toEqual([0]);
  g.place(desk.x, desk.z);
  run(g, 0.2);
  const rows = g.planning()!;
  expect(rows).toHaveLength(7);
  expect(rows[1].name).toBe("Sealed file");
  g.choose(1);
  expect(g.job).toBeUndefined();
  g.choose(6);
  expect(g.outfit).toBe(uniform);
  g.choose(6);
  expect(g.outfit).toBe(0);
  // Older saves know nothing about the police.
  expect(start({ duty: undefined }).station.rank).toBe(0);
  expect(start({ duty: { points: "many", closed: 3 } }).station.points).toBe(0);
  // Whoever is let go does not stand in the files.
  const h = start();
  h.law.raise(1, 0, 0);
  h.place(-211.5, -88.5);
  expect(h.planning()).toBeUndefined();
});
