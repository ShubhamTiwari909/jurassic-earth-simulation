import { beforeAll, expect, it } from "vitest";
import { drive, motion } from "./driving";
import { around, idle, lay, run, start } from "./heat.kit";
import { drags, drifts, goalOf, meets, quarter } from "./meets";
import { places } from "./crosstown";
import { works } from "./rooms";
import { factory, parts, tidy, tune, tuned, type Mods } from "./mods";

beforeAll(lay);
const all = (n: number): Mods => ({
  engine: n,
  brakes: n,
  tyres: n,
  armour: n,
  glow: 0,
  plate: 0,
});
// Seconds for the quarter mile on an empty road.
const alone = (model: number, mods?: Mods) => {
  const p = { x: 0, z: 300, yaw: 0 },
    v = motion();
  let t = 0;
  while (p.z > 300 - quarter && t < 60) {
    drive(
      p,
      model,
      v,
      1,
      0,
      false,
      0,
      1 / 60,
      [],
      1e9,
      false,
      false,
      false,
      tune(mods),
    );
    t += 1 / 60;
  }
  return t;
};
const sit = (
  g: ReturnType<typeof start>,
  i: number,
  model: number,
  mods?: Mods,
) => {
  const m = meets[i];
  g.cars.length = 0;
  g.place(m.at.x, m.at.z);
  const c = g.make({ ...m.at, yaw: m.yaw, model, mods });
  g.action()!.run();
  expect(g.car).toBe(c);
  return c;
};
it("makes a car better with every part", () => {
  for (const model of [0, 5, 6]) {
    const t = [0, 1, 2, 3].map((n) => alone(model, all(n)));
    for (let n = 1; n < 4; n++) expect(t[n]).toBeLessThan(t[n - 1]);
  }
  // Nothing changes without parts.
  expect(alone(0, factory())).toBeCloseTo(alone(0), 5);
  const stop = (mods?: Mods) => {
    const p = { x: 0, z: 300, yaw: 0 },
      v = motion();
    v.speed = 30;
    while (v.speed > 0.1)
      drive(
        p,
        0,
        v,
        0,
        0,
        true,
        0,
        1 / 60,
        [],
        1e9,
        false,
        false,
        false,
        tune(mods),
      );
    return 300 - p.z;
  };
  expect(stop(all(3))).toBeLessThan(stop() * 0.75);
});
it("reads parts from broken saves", () => {
  for (const raw of [undefined, null, 4, "x"])
    expect(tidy(raw)).toBeUndefined();
  expect(
    tidy({ engine: 99, tyres: -4, armour: "2", glow: 77, plate: 1.5 }),
  ).toEqual({ ...factory(), engine: 3, glow: 4 });
  expect(tuned(all(3))).toBe(true);
  expect(tuned({ ...all(3), brakes: 2 })).toBe(false);
});
it("sells parts, paint, neon and plates at Quick coat", () => {
  const g = start({ cash: 3000 });
  g.place(places.spray.x, places.spray.z);
  g.cars.length = 0;
  const c = g.make({ ...g.player, model: 0 }),
    pick = (name: string) => {
      const i = g.planning()!.findIndex((r) => r.name === name);
      expect(i, name).toBeGreaterThanOrEqual(0);
      g.choose(i);
    };
  expect(g.planning()).toBeUndefined();
  g.action()!.run();
  expect(g.car).toBe(c);
  expect(g.planning()!.length).toBeLessThanOrEqual(8);
  pick("Engine");
  expect(c.mods!.engine).toBe(1);
  expect(g.player.cash).toBe(2600);
  pick("Paint");
  expect(g.planning()!.length).toBe(8);
  pick("Grape");
  pick("Grape");
  expect(g.player.cash).toBe(2500);
  pick("Back");
  pick("Neon");
  pick("Rose glow");
  pick("Back");
  pick("Plates");
  pick("SEA DOG");
  expect(c.mods).toMatchObject({ engine: 1, glow: 4, plate: 2 });
  pick("Back");
  pick("Engine");
  // Not enough left for the last step.
  g.player.cash = 100;
  pick("Engine");
  expect(c.mods!.engine).toBe(2);
  expect(g.changed()).toBe(true);
  // A bus has no use for any of it.
  c.model = 4;
  expect(g.planning()).toBeUndefined();
});
it("keeps the parts of a parked car", () => {
  const save = {
      owned: ["lockup"],
      cars: [{ model: 5, paint: 0x5b1f8a, mods: all(2) }],
    },
    g = start({ estate: save as never });
  g.place(works.bays[0].x, works.bays[0].z - 12);
  g.cars.length = 0;
  run(g, 0.5);
  const c = g.cars.find((c) => c.model === 5)!;
  expect(c.mods).toEqual(all(2));
  g.place(c.x, c.z - 3.2);
  g.action()!.run();
  expect(g.car).toBe(c);
  g.choose(g.planning()!.findIndex((r) => r.name === "Armour"));
  expect(c.mods!.armour).toBe(2);
  g.player.cash = 5000;
  g.choose(g.planning()!.findIndex((r) => r.name === "Armour"));
  expect(c.mods!.armour).toBe(3);
  run(g, 0.2);
  expect(start(g.save()).save().estate.cars[0]!.mods!.armour).toBe(3);
});
it("lets the better car win on the strip", () => {
  const race = (i: number, model: number, n: number, early = false) => {
    const g = start({ cash: 5000, drags: i });
    sit(g, i, model, all(n));
    g.action()!.run();
    expect(g.meet.now).toBeTruthy();
    expect(g.traffic.length).toBe(0);
    run(g, 3.15, early ? { forward: 1 } : {});
    run(g, 40, { forward: 1, boost: true }, () => !g.meet.now);
    expect(g.job).toBeUndefined();
    return g;
  };
  // A cab is not enough, a sports car is.
  expect(race(0, 7, 0).dragged).toBe(0);
  const won = race(0, 0, 0);
  expect(won.dragged).toBe(1);
  expect(won.player.cash).toBe(5000 - 50 + 250);
  expect(won.save().drags).toBe(1);
  expect(race(1, 0, 0).dragged).toBe(1);
  expect(race(1, 0, 1).dragged).toBe(2);
  expect(race(2, 6, 1).dragged).toBe(2);
  expect(race(2, 6, 3).dragged).toBe(3);
  // Gas before green costs more than the lead.
  expect(race(2, 6, 3, true).dragged).toBe(2);
});
// Drives round one block, with or without swinging from side to side.
const slide = (d: number, weave: boolean) => {
  const g = start({ cash: 500 }),
    c = sit(g, drags.length + d, 0),
    m = [
      { x: -250, z: 50 },
      { x: -450, z: -250 },
      { x: 150, z: -450 },
    ][d],
    ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => ({ x: m.x + a * 50, z: m.z + b * 50 }));
  g.action()!.run();
  let k = ring
      .map((q, i) => ({ i, d: Math.hypot(q.x - c.x, q.z - c.z) }))
      .filter(
        ({ i }) =>
          (ring[i].x - c.x) * -Math.sin(c.yaw) -
            (ring[i].z - c.z) * Math.cos(c.yaw) >
          0,
      )
      .sort((a, b) => a.d - b.d)[0].i,
    t = 0;
  const far = (i: number) =>
      Math.abs(ring[i % 4].x - c.x) + Math.abs(ring[i % 4].z - c.z),
    way = far(k + 1) > far(k + 3) ? 1 : 3;
  while (g.meet.now && t < 70) {
    t += 1 / 60;
    const q = ring[k],
      v = c.v.speed;
    if (Math.hypot(q.x - c.x, q.z - c.z) < 14 + v * 0.35) k = (k + way) % 4;
    const want = Math.atan2(-(ring[k].x - c.x), -(ring[k].z - c.z)),
      off = Math.atan2(Math.sin(want - c.yaw), Math.cos(want - c.yaw)),
      swing = weave && Math.abs(off) < 0.5 ? Math.sin(t * 2.4) * 0.9 : 0;
    g.step(
      1 / 60,
      {
        ...idle,
        forward: v > 17 ? 0 : 1,
        right: Math.max(-1, Math.min(1, swing - off * 2)),
        up: v > 9 && (Math.abs(off) > 0.35 || !!swing),
      },
      { blocks: around(g.player), rain: 0 },
    );
  }
  return g;
};
it("pays for long slides, not for a few corners", () => {
  for (const d of [0, 1, 2]) {
    const poor = slide(d, false),
      good = slide(d, true);
    expect(poor.slides[d]).toBeGreaterThan(300);
    expect(poor.slides[d]).toBeLessThan(drifts[d].points!);
    expect(good.slides[d]).toBeGreaterThan(drifts[d].points! * 1.2);
    expect(good.player.cash).toBe(500 + drifts[d].pay);
    expect(good.save().drifts[d]).toBe(good.slides[d]);
  }
}, 30000);
it("gets bored of circles on one spot", () => {
  const g = start({}),
    c = sit(g, drags.length, 1);
  g.action()!.run();
  run(g, 70, { forward: 1, right: 1, up: true }, () => !g.meet.now);
  expect(g.job).toBeUndefined();
  expect(g.slides[0]).toBeLessThan(drifts[0].points!);
  expect(c.dead).toBe(false);
});
it("ends a meet when the player walks or drives away", () => {
  const g = start({ cash: 500 });
  sit(g, drags.length, 0);
  g.action()!.run();
  run(g, 4);
  g.place(meets[drags.length].at.x, meets[drags.length].at.z + 250);
  run(g, 0.1);
  expect(g.job).toBeUndefined();
  expect(g.meet.now).toBeUndefined();
  expect(goalOf(drags[0]).x).toBeCloseTo(drags[0].at.x + quarter);
  expect(parts.length).toBe(4);
});
