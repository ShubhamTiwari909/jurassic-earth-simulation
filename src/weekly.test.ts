import { beforeAll, describe, expect, it } from "vitest";
import { along, beat, ghosts, pack, unpack, valid, type Pose } from "./ghost";
import { idle, lay, run, start } from "./heat.kit";
import { sprints } from "./calls";
import { trials } from "./country";
import { seconds, tape } from "./tape";
import {
  before,
  groups,
  monday,
  open,
  setOf,
  title,
  weekly,
  whole,
} from "./weekly";

const clock = (at: string) => {
  let now = new Date(at),
    cash = 0;
  const news: string[] = [];
  return {
    set: (s: string) => void (now = new Date(s)),
    get cash() {
      return cash;
    },
    news,
    host: {
      now: () => now,
      pay: (n: number) => void (cash += n),
      say: (s: string) => void news.push(s),
      banner: (a: string, b: string) => void news.push(a + " | " + b),
      sound: () => {},
    },
  };
};
const back = { name: "Back", note: "", on: false, line: "", run: () => {} };
describe("the challenges of the week", () => {
  it("begins on Monday, over months and years", () => {
    expect(monday(new Date(2026, 11, 28, 0, 1))).toBe("2026-12-28");
    expect(monday(new Date(2027, 0, 3, 23, 59))).toBe("2026-12-28");
    expect(monday(new Date(2027, 0, 4))).toBe("2027-01-04");
    expect(before("2027-01-04", 2)).toBe("2026-12-21");
  });
  it("is the same for everyone, and different from week to week", () => {
    expect(setOf("2026-12-28").map(title)).toEqual(
      setOf("2026-12-28").map(title),
    );
    const seen = new Set<string>(),
      weeks = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const set = setOf(before("2030-01-07", i));
      expect(set).toHaveLength(5);
      for (const q of set) seen.add(q.deed);
      weeks.add(set.map(title).join());
    }
    expect(seen.size).toBe(groups.flat().length);
    expect(weeks.size).toBeGreaterThan(180);
  });
  it("pays each one once, and all five on top", () => {
    const c = clock("2026-12-29T12:00:00"),
      w = weekly(c.host);
    for (const q of w.list) {
      w.add(q.deed, q.goal * 0.5);
      if (q.best || q.goal > 1)
        expect(c.news.at(-1) ?? "").not.toContain(title(q));
      w.add(q.deed, q.goal);
      w.add(q.deed, q.goal);
    }
    expect(w.sets).toBe(1);
    expect(w.note).toBe("5 of 5");
    expect(c.cash).toBe(w.list.reduce((a, q) => a + q.pay, whole));
    expect(c.news).toHaveLength(5);
  });
  it("keeps earlier weeks open, and forgets nothing on Monday", () => {
    const c = clock("2026-12-29T12:00:00"),
      w = weekly(c.host),
      q = w.list.find((q) => q.goal > 1 && !q.best)!;
    w.add(q.deed, 1);
    c.set("2027-01-05T12:00:00");
    w.step(30);
    expect(w.week).toBe("2027-01-04");
    expect(c.news.join()).toContain("new week");
    expect(c.cash).toBe(0);
    // Saved, loaded and one page back: still there.
    const again = weekly(c.host, w.save());
    again.rows(back)[5].run();
    expect(again.week).toBe("2026-12-28");
    expect(again.list.find((o) => o.deed === q.deed)!.have).toBe(1);
    for (let i = 1; i < open; i++) again.rows(back)[5].run();
    expect(again.week).toBe("2027-01-04");
    expect(again.rows(back)).toHaveLength(7);
  });
  it("survives a broken save", () => {
    const c = clock("2026-12-29T12:00:00");
    for (const bad of [
      { weeks: "x", sets: "y" },
      { weeks: { "2026-12-28": [NaN, -4, "a", null, 1e9] }, sets: -3 },
      { weeks: { "2026-12-28": 7 } },
    ]) {
      const w = weekly(c.host, bad as never);
      expect(w.sets).toBe(0);
      for (const q of w.list) {
        expect(q.have).toBeGreaterThanOrEqual(0);
        expect(q.have).toBeLessThanOrEqual(q.goal);
      }
      w.save();
    }
  });
});
const pose = (x: number, yaw = 0): Pose => ({
  x,
  y: 0,
  z: -x,
  yaw,
  tilt: 0,
  roll: 0,
});
const body = { kind: "car", model: 6 };
describe("the ghost", () => {
  it("packs a run small and gives it back", () => {
    const list = Array.from({ length: 300 }, (_, i) => ({
      ...pose(i * 7, Math.atan2(Math.sin(i / 9), Math.cos(i / 9))),
      tilt: 0.1,
    }));
    const path = pack(list);
    expect(JSON.stringify(path).length).toBeLessThan(300 * 22);
    unpack(path).forEach((p, i) => {
      expect(p.x).toBeCloseTo(list[i].x, 1);
      expect(Math.cos(p.yaw - list[i].yaw)).toBeGreaterThan(0.999);
    });
    // Halfway between two poses, and never past the end.
    expect(along(list, beat * 10.5).x).toBeCloseTo(73.5, 3);
    expect(along(list, 1e6).x).toBe(299 * 7);
  });
  it("drives the best run again, and only a faster one replaces it", () => {
    const g = ghosts(),
      race = (speed: number) => {
        g.start("race0", body);
        let x = 0,
          split: number | undefined;
        while (x < 200) {
          x += speed / 60;
          g.step(1 / 60, pose(x));
          if (x >= 100 && x - speed / 60 < 100) split = g.gate();
        }
        g.gate();
        return { split, end: g.finish()! };
      };
    const first = race(20);
    expect(first.split).toBeUndefined();
    expect(first.end.gain).toBeUndefined();
    const fast = race(25);
    expect(fast.split).toBeCloseTo(1, 1);
    expect(fast.end.gain).toBeCloseTo(2, 1);
    expect(race(20).end.gain).toBeCloseTo(-2, 1);
    expect(g.best.get("race0")!.time).toBeCloseTo(8, 1);
    // It is where the best run was at the same second.
    g.start("race0", body);
    for (let i = 0; i < 120; i++) g.step(1 / 60, pose(0));
    expect(g.now!.x).toBeCloseTo(50, 0);
    g.on = false;
    expect(g.now).toBeUndefined();
    const next = ghosts();
    next.load(JSON.parse(JSON.stringify(g.save())));
    expect(next.on).toBe(false);
    expect(next.best.get("race0")).toEqual(g.best.get("race0"));
  });
  it("drops broken tracks", () => {
    const g = ghosts();
    for (const bad of [null, 4, { runs: null }, { runs: { a: {}, b: null } }])
      g.load(bad);
    expect(g.best.size).toBe(0);
    expect(valid({ time: 5, gates: [], body, path: [1, "x"] })).toBe(false);
  });
});
describe("the replay", () => {
  it("shows the past and puts everybody back", () => {
    type C = Pose & { v: { speed: number }; hp: number; path: number[] };
    const p = { ...pose(0), cash: 5 } as Pose & {
        cash: number;
        swim?: boolean;
      },
      car: C = { ...pose(0), v: { speed: 9 }, hp: 100, path: [1] },
      late: C = { ...pose(500), v: { speed: 0 }, hp: 50, path: [] },
      people: object[] = [],
      cars: C[] = [car];
    let ride: C | undefined = car;
    const r = tape<object, C>({
      p,
      people,
      cars,
      car: () => ride,
      seat: (c) => void (ride = c),
    });
    expect(r.start()).toBe(false);
    for (let i = 0; i < 60 * 20; i++) {
      p.x = car.x = i / 60;
      r.record(1 / 60);
    }
    expect(r.length).toBeGreaterThan(seconds - 0.3);
    expect(r.length).toBeLessThanOrEqual(seconds);
    // Then something happens.
    ride = undefined;
    p.swim = true;
    p.cash = 80;
    car.hp = 0;
    cars.push(late);
    const [mine] = cars;
    expect(r.start()).toBe(true);
    expect(cars).toEqual([car]);
    expect(ride).toBe(car);
    expect(car.hp).toBe(100);
    expect("swim" in p).toBe(false);
    let was = p.x,
      n = 0;
    while (r.play(1 / 60)) {
      expect(p.x).toBeGreaterThanOrEqual(was - 1e-9);
      was = p.x;
      n++;
    }
    expect(n / 60).toBeCloseTo(r.length, 0);
    r.stop();
    expect(ride).toBeUndefined();
    expect(p).toMatchObject({ swim: true, cash: 80 });
    expect(cars).toEqual([mine, late]);
    expect(car).toMatchObject({ hp: 0, path: [1] });
  });
});
describe("in the city", () => {
  beforeAll(lay, 60000);
  it("counts what is done, in the game and in the save", () => {
    const g = start(),
      had: Record<string, number> = {};
    const add = g.week.add;
    expect(add).toBeTypeOf("function");
    g.place(-100, 150);
    g.make({ x: -103, z: 150, yaw: 0, model: 6 });
    run(g, 0.2);
    g.action()!.run();
    run(g, 6, { ...idle, forward: 1 });
    for (const q of g.week.list) had[q.deed] = q.have;
    if ("drive" in had) expect(had.drive).toBeGreaterThan(50);
    expect(start(g.save()).week.list.map((q) => Math.round(q.have))).toEqual(
      g.week.list.map((q) => Math.round(q.have)),
    );
  });
  it("races a ghost on a timed run", () => {
    const g = start(),
      q = trials[2];
    const lap = (speed: number) => {
      g.place(q.at.x, q.at.z + 3);
      g.cars.length = 0;
      const c = g.make({ x: q.at.x, z: q.at.z, yaw: -1.57, model: 6 });
      run(g, 0.2);
      g.action()!.run();
      run(g, 0.2);
      expect(g.action()!.label).toContain(q.name);
      g.action()!.run();
      expect(g.shade.id).toBe("trial2");
      let at = { x: c.x, z: c.z };
      for (const gate of q.gates) {
        const l = Math.hypot(gate.x - at.x, gate.z - at.z);
        run(g, l / speed);
        Object.assign(c, { x: gate.x, z: gate.z, y: 0 });
        Object.assign(g.player, { x: gate.x, z: gate.z });
        at = gate;
        run(g, 0.05);
      }
      expect(g.land.runs[2]).toBeGreaterThan(0);
      g.action()?.run();
    };
    lap(28);
    expect(g.banner!.line).toContain("from now on");
    expect(g.shade.best.get("trial2")!.gates).toHaveLength(q.gates.length);
    run(g, 7);
    lap(36);
    expect(g.banner!.line).toMatch(/s faster than your ghost/);
    expect(g.beaten).toBe(1);
  });
  it("starts the ghost of a street race with the green light", () => {
    const g = start({ cash: 500 }),
      s = sprints[0];
    g.place(s.at.x, s.at.z + 3);
    g.make({ x: s.at.x, z: s.at.z, yaw: 0, model: 6 });
    run(g, 0.2);
    g.action()!.run();
    run(g, 0.2);
    g.action()!.run();
    expect(g.job?.race).toBe(0);
    run(g, 0.5);
    expect(g.shade.id).toBeUndefined();
    run(g, 6);
    expect(g.shade.id).toBe("race0");
    g.abandon();
    run(g, 0.2);
    expect(g.shade.id).toBeUndefined();
    expect(g.shade.best.size).toBe(0);
  });
  it("plays the last seconds again without changing anything", () => {
    const g = start({ cash: 77 });
    g.place(-88.5, -40);
    run(g, 6, { ...idle, forward: 1 });
    const save = JSON.stringify(g.save()),
      at = { x: g.player.x, z: g.player.z },
      list = [...g.people];
    expect(g.reel.start()).toBe(true);
    expect(Math.hypot(g.player.x - at.x, g.player.z - at.z)).toBeGreaterThan(5);
    while (g.reel.play(1 / 30));
    g.reel.stop();
    expect({ x: g.player.x, z: g.player.z }).toEqual(at);
    expect(g.people).toEqual(list);
    expect(JSON.stringify(g.save())).toBe(save);
  });
});
