import * as T from "three";
import { beforeAll, expect, it } from "vitest";
import { capers } from "./capers";
import { create } from "./city";
import {
  cases,
  fence,
  gap,
  gate,
  inBase,
  places,
  posts,
  props,
  roadPath,
  wayTo,
  tills,
  helipad,
  armoury,
} from "./crosstown";
import { heat, order, stock, type Input } from "./heat";
import { Law, patience, starsOf } from "./law";
import type { Block } from "./types";

const blocks: Block[] = [...props];
beforeAll(() => {
  const city = create(new T.Scene(), (x, z) => inBase(x, z));
  for (let x = -450; x <= 650; x += 100)
    for (let z = -350; z <= 650; z += 100)
      blocks.push(...city.tile(x, z, true).blocks);
}, 60000);
const idle: Input = {
  forward: 0,
  right: 0,
  up: false,
  down: false,
  run: false,
  fire: false,
  aim: false,
  boost: false,
  yaw: 0,
  pitch: 0,
};
// The same numbers every time.
function dice(seed = 7) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const start = (save = {}) => heat(dice(), save, true);
type Game = ReturnType<typeof heat>;
function run(
  g: Game,
  seconds: number,
  input: Partial<Input> = {},
  stop?: () => boolean,
) {
  for (let i = 0; i < seconds * 60; i++) {
    g.step(1 / 60, { ...idle, ...input }, { blocks, rain: 0 });
    if (stop?.()) return true;
  }
  return false;
}
const free = (x: number, z: number, r = 0.34) =>
  !blocks.some(
    (b) =>
      Math.abs(b.x - x) < b.w / 2 + r &&
      Math.abs(b.z - z) < b.d / 2 + r &&
      (b.base ?? 0) < 1.7 &&
      (b.base ?? 0) + (b.h ?? 5.1) > 0.42,
  );

it("adds stars by deeds and forgets them out of sight", () => {
  expect([0, 9, 10, 40, 95, 170, 280].map(starsOf)).toEqual([
    0, 0, 1, 2, 3, 4, 5,
  ]);
  const law = new Law();
  law.crime(500, 0, 0);
  expect(law.stars).toBe(2);
  const need = patience(2);
  law.update(need - 0.1, false, 0, 0);
  expect(law.stars).toBe(2);
  law.update(0.1, true, 0, 0);
  law.update(need - 0.1, false, 0, 0);
  expect(law.stars).toBe(2);
  expect(law.update(0.2, false, 0, 0)).toBe(true);
  expect(law.stars).toBe(0);
});
it("leaves every marker, guard and hidden case in the open", () => {
  const spots = [
    ...Object.values(places),
    ...tills,
    ...cases,
    ...posts.flatMap((p) => p.filter((q) => q !== undefined)),
    ...capers.flatMap((c) => [
      c.at,
      ...c.steps.flatMap((s) => [
        ...(s.go && !s.car ? [s.go] : []),
        ...(s.grab ?? []),
        ...(s.people ?? []),
      ]),
    ]),
  ];
  expect(spots.filter((q) => !free(q.x, q.z))).toEqual([]);
  // Cars need room for doors.
  const cars = capers.flatMap((c) => c.steps.flatMap((s) => s.cars ?? []));
  expect(cars.filter((q) => !free(q.x, q.z, 2.5))).toEqual([]);
});
it("finds a way by road round the base and the conservatory", () => {
  const way = roadPath({ x: 300, z: 450 }, { x: 600, z: 450 });
  expect(way.length).toBeGreaterThan(4);
  for (const q of way) expect(inBase(q.x, q.z, 1)).toBe(false);
  const west = roadPath({ x: -100, z: 0 }, { x: 100, z: 0 });
  expect(west.some((q) => !q.x && !q.z)).toBe(false);
  expect(west.at(-1)).toEqual({ x: 100, z: 0 });
  // Neither end of a drawn way turns back.
  const goal = { x: 95, z: -60 };
  expect(wayTo({ x: 99, z: -90 }, goal)).toEqual([{ x: 99, z: -90 }, goal]);
  expect(wayTo({ x: 100, z: 60 }, goal)).toHaveLength(3);
  expect(wayTo({ x: 43, z: 99 }, goal)[1]).toEqual({ x: 100, z: 100 });
  // Into the base and out again only where the fence is open.
  const box = { x: 497, z: 463.6 },
    camp = { x: 288, z: 288 };
  expect(wayTo(camp, box).at(-2)).toEqual({ x: gap.x - 7, z: gap.z });
  expect(wayTo(camp, box, "gate").at(-2)).toEqual({ x: gate.x, z: 326 });
  expect(wayTo(box, camp, "gate")[2]).toEqual({ x: gate.x, z: 300 });
  expect(wayTo({ x: 592, z: 536 }, box)).toHaveLength(3);
  for (const by of ["gap", "gate"] as const)
    for (const q of wayTo(camp, box, by).slice(1, -2))
      expect(inBase(q.x, q.z, 14)).toBe(false);
});
it("closes the base except for the gate and a gap for walkers", () => {
  const holes: number[][] = [];
  const g = start();
  for (const [x, z, yaw] of [
    [380, 306, Math.PI],
    [gate.x, 306, Math.PI],
    [594, 450, Math.PI / 2],
    [594, gap.z, Math.PI / 2],
  ]) {
    g.place(x, z);
    run(g, 3, { forward: 1, yaw });
    holes.push([x, z, Number(inBase(g.player.x, g.player.z, 15))]);
  }
  expect(holes.map((h) => h[2])).toEqual([0, 0, 0, 1]);
  expect(fence.tall).toBeGreaterThan(4);
});
it("takes a car, knocks somebody over and draws the police", () => {
  const g = start();
  g.place(104, -60);
  const c = g.make({ model: 0, x: 102.2, z: -60, crew: 1 });
  run(g, 0.1);
  g.action()!.run();
  expect(g.car).toBe(c);
  expect(g.law.heat).toBeGreaterThan(5);
  expect(g.people.some((q) => q.state === "flee")).toBe(true);
  g.law.raise(2, 102, -80);
  const chased = run(g, 25, {}, () =>
    g.people.some((q) => q.role === "police"),
  );
  expect(chased).toBe(true);
  // Standing still with officers next to the car ends in an arrest.
  expect(run(g, 40, {}, () => !!g.down)).toBe(true);
  run(g, 5);
  expect(g.law.stars).toBe(0);
  expect(g.player.hp).toBe(100);
});
it("shoots what the crosshair covers and runs dry", () => {
  const g = start({ guns: [1], reserve: [0, 30] });
  g.place(100, -240);
  g.gun(1);
  const q = g.person("crew", 100, -255, {
    state: "post",
    post: [{ x: 100, z: -255 }],
    yaw: 0,
    hp: 30,
  });
  run(g, 1.5, { fire: true }, () => q.state === "down");
  expect(q.state).toBe("down");
  run(g, 12, { fire: true });
  expect(g.reserve[1]).toBe(0);
  expect(g.mag[1]).toBe(0);
});
it("blows up a car after a warning", () => {
  const g = start();
  g.place(100, -240);
  const c = g.make({ model: 1, x: 100, z: -260 });
  g.blast(100, 0.5, -258, 420, 7.5, true);
  run(g, 1);
  expect(c.dead).toBe(false);
  expect(c.burning).toBeGreaterThan(0);
  run(g, 3);
  expect(c.dead).toBe(true);
});
it("raises the alarm for a visitor in the open, but not for an army jeep", () => {
  const g = start();
  g.place(446, 326);
  run(g, 3, {}, () => g.law.stars > 0);
  expect(g.law.stars).toBe(4);
  const h = start();
  h.place(450, 300);
  const jeep = h.make({ kind: "jeep", x: 450, z: 300, yaw: Math.PI });
  run(h, 0.1);
  h.action()!.run();
  expect(h.car).toBe(jeep);
  run(h, 1.6, { forward: 0.35 });
  expect(h.law.stars).toBe(0);
  expect(h.broken).toBe(false);
});
it("drives a tank over cars and flies a helicopter onto a roof", () => {
  const g = start();
  g.place(100, -240);
  g.make({ kind: "tank", x: 103, z: -240, yaw: 0 });
  const c = g.make({ model: 0, x: 103, z: -256, yaw: 1 });
  run(g, 0.1);
  g.action()!.run();
  run(g, 5, { forward: 1 });
  expect(c.hp).toBeLessThan(60);
  const h = start();
  h.place(100, 178);
  const heli = h.make({ kind: "heli", x: 103, z: 178 });
  run(h, 0.1);
  h.action()!.run();
  expect(h.car).toBe(heli);
  run(h, 24, { up: true });
  expect(heli.y).toBeGreaterThan(265);
  run(h, 12, { forward: 0.3, right: 0.3 }, () => heli.z < 140);
  run(h, 25, { down: true, forward: 0 }, () => heli.y <= 260.5);
  expect(heli.y).toBeCloseTo(260, 0);
});
it("sells guns, keeps them in the save and restores them", () => {
  const g = start({ cash: 1000 });
  g.place(places.arms.x, places.arms.z);
  run(g, 0.1);
  expect(g.buy(stock.findIndex((s) => s.gun === 2))).toBe(true);
  expect(g.buy(stock.findIndex((s) => s.gun === 7))).toBe(false);
  expect(g.player.cash).toBe(200);
  const h = start(JSON.parse(JSON.stringify(g.save())));
  expect(h.owned.has(2)).toBe(true);
  expect(h.reserve[2]).toBe(36);
  // Broken saves start fresh.
  const odd = heat(dice(), { cash: NaN, done: 99, guns: [77], cases: [50] });
  expect(odd.player.cash).toBe(0);
  expect([...odd.owned]).toEqual([0]);
  expect(odd.found.size).toBe(0);
  expect(order).toContain(0);
});
it("plays every job from the marker to the pay", () => {
  const g = start();
  for (const c of capers) {
    g.law.clear();
    g.place(c.at.x, c.at.z);
    run(g, 0.4);
    if (g.car) g.action()!.run();
    g.place(c.at.x, c.at.z);
    run(g, 0.1);
    g.action()!.run();
    expect(g.job, c.name).toBeDefined();
    for (let n = 0; g.job && n < 60; n++) {
      const s = g.stage()!,
        to = g.goal();
      g.player.hp = 100;
      g.player.armour = 100;
      if (g.car) Object.assign(g.car, { hp: 250, burning: undefined });
      if (s.lose) g.law.clear();
      if (s.fight)
        for (const q of g.people) if (q.tag === s.fight) q.state = "down";
      if (s.wreck) for (const w of g.cars) if (w.tag === s.wreck) w.hp = 10;
      if (s.take) {
        g.place(to!.x, to!.z);
        run(g, 0.3);
        const w = g.cars.find((w) => w.tag === s.take)!;
        if (g.car && g.car !== w) g.action()!.run();
        g.place(w.x + 2.4, w.z);
        run(g, 0.05);
        g.action()?.run();
      } else if (to) {
        // On foot for things to pick up.
        if (s.grab && g.car) g.action()!.run();
        g.place(to.x, to.z, g.car?.kind === "heli" && s.bring ? 260 : 0);
      }
      if (g.car) {
        g.car.v.speed = g.car.vx = g.car.vz = 0;
      }
      run(g, s.hold ? 2 : 0.4);
    }
    expect(g.job, c.name).toBeUndefined();
    expect(g.progress, c.name).toBe(capers.indexOf(c) + 1);
  }
  expect(g.player.cash).toBe(capers.reduce((n, c) => n + c.pay, 0));
});
it("hands out guns at the armoury once a visit", () => {
  const g = start();
  g.place(armoury.x, armoury.z);
  run(g, 0.1);
  expect(g.action()?.label).toBe("Take army weapons");
  g.action()!.run();
  expect([...g.owned].sort()).toEqual([0, 1, 7]);
  expect(g.player).toMatchObject({ armour: 100, gun: 1 });
  expect(g.action()?.label).not.toBe("Take army weapons");
  // The shelves are full again after some time away.
  g.place(-88, 100);
  run(g, 0.1);
  g.place(armoury.x, armoury.z);
  run(g, 0.1);
  expect(g.action()?.label).toBe("Take army weapons");
});
it("replaces a lost helicopter, but not in plain sight", () => {
  const g = start({ done: 7 });
  g.place(helipad.x, helipad.z + 20);
  run(g, 0.2);
  const heli = () =>
    g.cars.find((c) => c.kind === "heli" && c.tag === "heli" && !c.dead);
  const old = heli()!;
  g.cars.splice(g.cars.indexOf(old), 1);
  run(g, 1);
  expect(heli()).toBeUndefined();
  g.place(armoury.x, armoury.z);
  run(g, 0.2);
  expect(heli()).toMatchObject({ x: helipad.x, z: helipad.z });
  expect(g.cars.filter((c) => c.tag === "tank")).toHaveLength(2);
});
it("lets helicopters pass over cars and people without a crash", () => {
  const g = start();
  g.place(103, 178);
  const heli = g.make({ kind: "heli", x: 100, z: 178 });
  run(g, 0.1);
  g.action()!.run();
  expect(g.car).toBe(heli);
  heli.y = 40;
  const below = g.make({ model: 0, x: 100, z: 160 }),
    q = g.person("civil", 100, 166, {
      state: "post",
      post: [{ x: 100, z: 166 }],
    }),
    { hp } = heli,
    whole = below.hp;
  run(g, 5, { forward: 1, yaw: 0 }, () => heli.z < 145);
  expect(heli.z).toBeLessThan(150);
  expect([heli.hp, below.hp, below.vx]).toEqual([hp, whole, 0]);
  expect(q.state).not.toBe("down");
  // At the same height they do meet.
  const other = g.make({ kind: "heli", x: 100, y: heli.y, z: heli.z - 14 }),
    before = other.hp;
  run(g, 2, { forward: 1, yaw: 0 });
  expect(other.hp).toBeLessThan(before);
});
it("is not run over by a police helicopter overhead", () => {
  const g = start();
  g.place(100, -240);
  g.law.raise(4, 100, -240);
  g.make({ kind: "heli", driver: "police", crew: 0, x: 100, y: 34, z: -236 });
  g.cars.at(-1)!.idle = 9;
  let least = 100;
  run(g, 5, {}, () => {
    // Only the machines overhead, and without their guns.
    g.people.length = 0;
    for (const c of g.cars) {
      if (c.kind !== "heli") c.x = 900;
      c.idle = 9;
    }
    least = Math.min(least, g.player.hp);
    return false;
  });
  expect(least).toBe(100);
});
it("goes on when a shot ends the job and clears its people and cars", () => {
  // Everyone the job brought goes at once, while they all move.
  const done = capers.findIndex((c) =>
    c.steps.some((s) => s.people?.some((q) => q.tag === "rust")),
  );
  let ends = 0;
  for (let seed = 1; seed < 7; seed++) {
    const g = heat(dice(seed), { done }, true);
    g.place(-300, -204);
    g.begin();
    for (let i = 0; g.job && i < 8 && !g.goal(); i++) run(g, 0.1);
    while (g.job && !g.people.some((q) => q.tag === "rust")) {
      const at = g.goal()!;
      g.place(at.x, at.z);
      if (!run(g, 5, {}, () => g.people.some((q) => q.tag === "rust"))) break;
    }
    g.place(-300, -204);
    for (let i = 0; i < 12; i++)
      g.person("crew", -306 + i, -214, { tag: "rust" });
    for (const q of g.people) q.state = "fight";
    g.player.hp = 1;
    if (run(g, 20, {}, () => !!g.down)) ends++;
    run(g, 5);
    expect(g.people.some((q) => q.tag === "rust")).toBe(false);
  }
  expect(ends).toBe(6);
});
it("survives half an hour of random play without a broken number", () => {
  const roll = dice(99),
    g = start({
      cash: 9000,
      guns: [1, 2, 3, 4, 6, 7],
      reserve: Array(10).fill(500),
    });
  const spots = [
    ...Object.values(places),
    ...tills,
    ...cases,
    gate,
    gap,
    { x: 392, z: 520 },
  ];
  let input: Partial<Input> = {},
    rides = 0,
    downs = 0,
    was = false;
  for (let i = 0; i < 30 * 60 * 30; i++) {
    if (i % 30 === 0) {
      input = {
        forward: roll() < 0.8 ? 1 : -1,
        right: roll() * 2 - 1,
        up: roll() < 0.2,
        down: roll() < 0.1,
        run: roll() < 0.6,
        fire: roll() < 0.35,
        aim: roll() < 0.3,
        boost: roll() < 0.3,
        yaw: (input.yaw ?? 0) + roll() - 0.5,
        pitch: roll() * 0.8 - 0.5,
      };
      if (roll() < 0.12) g.action()?.run();
      if (roll() < 0.1) g.cycle();
      if (roll() < 0.02) g.reload();
      if (roll() < 0.05) g.buy(Math.floor(roll() * stock.length));
      if (roll() < 0.004) g.abandon();
    }
    // Now and then somewhere else, so that every place gets its turn.
    if (i % 2400 === 0) {
      const q = spots[Math.floor(roll() * spots.length)];
      if (!g.car) g.place(q.x, q.z);
    }
    g.step(
      1 / 30,
      { ...idle, ...input },
      { blocks, rain: roll() < 0.5 ? 0 : 1 },
    );
    g.events();
    if (g.car) rides++;
    if (!!g.down && !was) downs++;
    was = !!g.down;
    if (i % 60) continue;
    const { x, y, z, hp } = g.player;
    expect([x, y, z, hp].every(Number.isFinite)).toBe(true);
    expect(Math.abs(x)).toBeLessThan(5100);
    expect(y).toBeGreaterThan(-0.01);
    for (const c of g.cars)
      expect(Number.isFinite(c.x + c.y + c.z + c.yaw + c.hp)).toBe(true);
    for (const q of g.people)
      expect(Number.isFinite(q.x + q.z + q.yaw + q.phase)).toBe(true);
    // Nothing piles up.
    expect(g.cars.length).toBeLessThan(70);
    expect(g.people.length).toBeLessThan(90);
  }
  expect(rides).toBeGreaterThan(1000);
  expect(downs).toBeGreaterThan(2);
}, 180000);
