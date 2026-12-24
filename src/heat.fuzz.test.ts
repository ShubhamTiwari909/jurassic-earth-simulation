import { afterAll, beforeAll, expect, it } from "vitest";
import { bribes } from "./chase-map";
import { crafts, type Craft } from "./craft";
import { cases, gap, gate, places, tills } from "./crosstown";
import { order, stock, type Input } from "./heat";
import { around, dice, idle, lay, start } from "./heat.kit";
import { ours } from "./gangs";
import { bays, contacts, corners, sea } from "./hoods";
import { refuge } from "./isle";
import { capers } from "./capers";
import { count, table } from "./heists";
import { holdings } from "./estate";
import { bays as ranks, sprints } from "./calls";
import { ramps } from "./ramps";

beforeAll(lay, 60000);
// Moments with somebody of the crew in the car, over all runs.
let along = 0,
  air = 0,
  water = 0;
afterAll(() => {
  expect(along).toBeGreaterThan(0);
  expect(air).toBeGreaterThan(300);
  expect(water).toBeGreaterThan(300);
});
it.each([99, 7, 41])(
  "survives ten minutes of random play without a broken number (%i)",
  async (seed) => {
    const roll = dice(seed),
      g = start({
        cash: 9000,
        guns: order,
        reserve: Array(16).fill(500),
        kit: [0, 1, 2],
        squad: { respect: 90, names: ["Juno", "Bram"] },
      });
    const spots = [
      ...Object.values(places),
      ...bribes,
      ...tills,
      ...cases,
      gate,
      gap,
      refuge,
      { x: 392, z: 520 },
      ...corners,
      ...contacts,
      // Beside parked gang cars.
      ...[...bays, ...bays].map((b) => ({ x: b.x + 1.8, z: b.z + 1.8 })),
    ];
    let input: Partial<Input> = {},
      wars = 0,
      rides = 0,
      flights = 0,
      trips = 0,
      downs = 0,
      was = false;
    for (let i = 0; i < 10 * 60 * 30; i++) {
      // Lets the runner breathe.
      if (i % 300 === 0) await new Promise((done) => setTimeout(done, 5));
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
          roll: roll() < 0.1,
          trigger: roll() < 0.1,
          yaw: (input.yaw ?? 0) + roll() - 0.5,
          pitch: roll() * 0.8 - 0.5,
        };
        if (roll() < 0.2) g.action()?.run();
        if (roll() < 0.1) g.cycle();
        if (roll() < 0.02) g.reload();
        if (roll() < 0.05) g.buy(Math.floor(roll() * stock.length));
        if (roll() < 0.004) g.abandon();
        if (roll() < 0.02) g.life.provoke();
        if (roll() < 0.01) g.turf.provoke();
        if (roll() < 0.06) g.squad.command();
        if (roll() < 0.3) g.pick(Math.floor(roll() * 7));
        if (roll() < 0.1) g.ring.takedown();
        if (roll() < 0.01)
          g.law.raise(3 + Math.floor(roll() * 3), g.player.x, g.player.z);
        if (roll() < 0.02) g.skip();
        const i = g.life.here?.i;
        if (i !== undefined && roll() < 0.05 && !g.turf.war && !g.job) {
          wars++;
          const lord = g.turf.owner[i];
          // Half of the districts belong to the player already.
          if (roll() < 0.5) g.turf.owner[i] = ours;
          g.turf.start(i, lord === ours ? i : lord, g.turf.owner[i] === ours);
        }
      }
      // Now and then somewhere else, so that every place gets its turn.
      if (i % 1200 === 0) {
        const q = spots[Math.floor(roll() * spots.length)];
        if (!g.car) g.place(q.x, q.z);
        // Somebody new when the crew is gone.
        if (!g.squad.mates.length && !g.car) {
          g.player.cash += 50;
          const { x, z } = g.player;
          g.person("gang", x + 1, z, { gang: ours, state: "post" });
          g.squad.recruit()?.run();
        }
        // Every third time a car waits right here, on open road.
        if (i % 3600 === 1200 && !g.car) {
          g.place(100, 178);
          g.make({ x: 102.2, z: 178 });
          g.action()?.run();
        }
      }
      // A plane, a boat or the transport helicopter, on or over the water.
      if (i % 3600 === 2400 && !g.car && !g.down) {
        const list = Object.keys(crafts) as Craft[],
          craft = list[Math.floor(roll() * list.length)],
          { kind } = crafts[craft],
          y = kind === "boat" ? sea : 60;
        g.place(-950, 100, y);
        const c = g.make({ kind, craft, x: -950, z: 100, y });
        g.action()?.run();
        if (g.player.y > 40 && kind === "plane") c.v.speed = 45;
        if (roll() < 0.6) g.law.raise(4, -950, 100);
      }
      if (g.car?.kind === "boat") trips++;
      else if (g.car?.craft) flights++;
      g.step(
        1 / 30,
        { ...idle, ...input },
        {
          blocks: around(g.player),
          rain: roll() < 0.5 ? 0 : 1,
          dark: i % 6000 < 3000 ? 0 : 1,
        },
      );
      g.events();
      if (g.car) rides++;
      if (g.squad.mates.some((q) => q.seat)) along++;
      expect(g.squad.mates.length).toBeLessThan(4);
      if (!!g.down && !was) downs++;
      was = !!g.down;
      if (i % 60) continue;
      const { x, y, z, hp } = g.player;
      expect([x, y, z, hp].every(Number.isFinite)).toBe(true);
      expect(Math.abs(x)).toBeLessThan(5100);
      expect(y).toBeGreaterThan(-6.1);
      for (const c of g.cars)
        expect(Number.isFinite(c.x + c.y + c.z + c.yaw + c.hp)).toBe(true);
      for (const q of g.people)
        expect(Number.isFinite(q.x + q.y + q.z + q.yaw + q.phase)).toBe(true);
      // Nothing piles up.
      expect(g.cars.length).toBeLessThan(75);
      expect(g.people.length).toBeLessThan(90);
    }
    expect(rides).toBeGreaterThan(200);
    air += flights;
    water += trips;
    expect(wars).toBeGreaterThan(0);
    expect(downs).toBeGreaterThan(0);
  },
  120000,
);

it("survives random heists without a broken number", async () => {
  const roll = dice(23),
    steps = new Set<string>();
  let loud = 0,
    scenes = 0;
  for (let n = 0; n < 24; n++) {
    await new Promise((done) => setTimeout(done, 5));
    const at = n % count,
      g = start({
        done: capers.length,
        heists: at,
        guns: order,
        reserve: Array(16).fill(500),
        armour: 100,
      });
    g.place(table.x, table.z);
    let input: Partial<Input> = {};
    for (let i = 0; i < 90 * 30; i++) {
      if (i % 15 === 0) {
        input = {
          forward: roll() < 0.6 ? 1 : 0,
          right: roll() * 2 - 1,
          up: roll() < 0.2,
          down: roll() < 0.3,
          run: roll() < 0.5,
          fire: roll() < 0.2,
          boost: roll() < 0.3,
          trigger: roll() < 0.1,
          yaw: (input.yaw ?? 0) + roll() - 0.5,
          pitch: roll() * 0.8 - 0.5,
        };
        g.choose(Math.floor(roll() * 5));
        if (roll() < 0.4) g.action()?.run();
        if (roll() < 0.2) g.cycle();
        if (roll() < 0.01) g.abandon();
        if (roll() < 0.3) g.film.next(roll() < 0.3);
        if (roll() < 0.1) g.law.clear();
      }
      // Jumps to wherever the plan goes next.
      if (i % 150 === 0 && !g.down) {
        const goal = g.job ? g.goal() : table;
        if (goal && !g.car) g.place(goal.x, goal.z);
        else if (goal && g.car && g.car.kind !== "heli") {
          g.car.x = goal.x;
          g.car.z = goal.z;
        }
      }
      if (g.job) {
        steps.add(at + ":" + g.job.step);
        if (g.job.loud) loud++;
      }
      if (g.film.now) scenes++;
      g.step(
        1 / 30,
        { ...idle, ...input },
        { blocks: around(g.player), rain: 0 },
      );
      g.events();
      if (i % 30) continue;
      const { x, y, z, hp, cash } = g.player;
      expect([x, y, z, hp, cash].every(Number.isFinite)).toBe(true);
      expect(cash).toBeGreaterThanOrEqual(0);
      for (const q of [...g.people, ...g.cars])
        expect(Number.isFinite(q.x + q.y + q.z + q.yaw)).toBe(true);
      expect(g.people.length).toBeLessThan(90);
    }
  }
  expect(loud).toBeGreaterThan(0);
  expect(scenes).toBeGreaterThan(0);
  expect(steps.size).toBeGreaterThan(20);
}, 120000);

it("survives a random life of business without a broken number", async () => {
  const roll = dice(31),
    seen = new Set<string>();
  let rides = 0;
  for (let n = 0; n < 24; n++) {
    await new Promise((done) => setTimeout(done, 5));
    const g = start({
      cash: n % 3 ? 40000 : 900,
      guns: order,
      reserve: Array(16).fill(500),
      armour: 100,
    });
    let input: Partial<Input> = {};
    for (let i = 0; i < 90 * 30; i++) {
      if (i % 15 === 0) {
        input = {
          forward: roll() < 0.6 ? 1 : 0,
          right: roll() * 2 - 1,
          run: roll() < 0.5,
          fire: roll() < 0.1,
          boost: roll() < 0.3,
          yaw: (input.yaw ?? 0) + roll() - 0.5,
          pitch: roll() * 0.8 - 0.5,
        };
        g.choose(Math.floor(roll() * 6));
        // Passengers need a driver who waits for them.
        const busy = g.car && (g.stage()?.pick || g.stage()?.alight);
        if (roll() < 0.4 && !busy) g.action()?.run();
        if (roll() < 0.01) g.abandon();
        if (roll() < 0.2) g.law.clear();
      }
      if (i % 120 === 0 && !g.down) {
        const goal = g.job
          ? g.goal()
          : holdings[Math.floor(roll() * holdings.length)].at;
        if (g.car?.kind === "car" && goal) {
          g.car.x = goal.x - (g.stage()?.pick ? 6.7 : 0);
          g.car.z = goal.z;
          if (g.stage()?.pick) g.car.v.speed = 0;
        } else if (goal && !g.car) g.place(goal.x, goal.z);
      }
      if (g.stage()?.pick && g.car) input.forward = 0;
      if (g.job) seen.add(g.job.c.name);
      rides = Math.max(rides, g.estate.rides);
      g.step(
        1 / 30,
        { ...idle, ...input },
        { blocks: around(g.player), rain: 0 },
      );
      g.events();
      if (i % 30) continue;
      const { x, y, z, hp, cash } = g.player;
      expect([x, y, z, hp, cash, ...g.estate.till].every(Number.isFinite)).toBe(
        true,
      );
      expect(cash).toBeGreaterThanOrEqual(0);
      for (const q of [...g.people, ...g.cars])
        expect(Number.isFinite(q.x + q.y + q.z + q.yaw)).toBe(true);
      expect(g.people.length).toBeLessThan(90);
      expect(g.cars.length).toBeLessThan(75);
    }
    const saved = JSON.parse(JSON.stringify(g.save()));
    expect(start(saved).save().estate).toEqual(saved.estate);
  }
  expect(seen.size).toBeGreaterThan(4);
  expect(rides).toBeGreaterThan(0);
}, 120000);

it("survives a random day in the living city without a broken number", async () => {
  const roll = dice(57),
    seen = new Set<string>(),
    met = new Set<string>();
  let flights = 0,
    looks = 0;
  for (let n = 0; n < 24; n++) {
    await new Promise((done) => setTimeout(done, 5));
    const g = start({
      cash: n % 4 ? 5000 : 0,
      guns: order,
      reserve: Array(16).fill(500),
    });
    let input: Partial<Input> = {};
    for (let i = 0; i < 90 * 30; i++) {
      if (i % 15 === 0) {
        input = {
          forward: roll() < 0.8 ? 1 : -1,
          right: roll() * 2 - 1,
          run: roll() < 0.5,
          fire: roll() < 0.4,
          boost: roll() < 0.3,
          yaw: (input.yaw ?? 0) + roll() - 0.5,
          pitch: roll() * 0.8 - 0.5,
        };
        if (roll() < 0.3) g.phone.toggle();
        g.choose(Math.floor(roll() * 7));
        if (g.screen) looks++;
        if (roll() < 0.2) g.action()?.run();
        if (roll() < 0.02) g.abandon();
        if (roll() < 0.3) g.law.clear();
        if (roll() < 0.05)
          g.mark = { x: roll() * 1200 - 600, z: roll() * 1200 - 600 };
      }
      if (i % 150 === 0 && !g.down) {
        const pick = Math.floor(roll() * 4),
          goal = g.goal();
        if (g.job && goal) {
          if (g.car?.kind === "car") {
            g.car.x = goal.x - 5;
            g.car.z = goal.z;
          }
        } else if (pick === 0) {
          const { x, z } = Object.values(ranks)[Math.floor(roll() * 3)];
          if (g.car?.kind === "car" && !g.job) g.action()?.run();
          if (!g.car) {
            g.place(x + 2, z);
            g.phone.toggle(false);
            g.action()?.run();
            g.choose(0);
          }
        } else if (pick === 1) {
          const { at } = sprints[Math.floor(roll() * 3)];
          if (g.car?.kind === "car") Object.assign(g.car, { x: at.x, z: at.z });
          else {
            g.make({ x: at.x, z: at.z });
            g.place(at.x + 2, at.z);
            g.action()?.run();
          }
          g.action()?.run();
        } else if (pick === 2 && g.car?.kind === "car") {
          const r = ramps[Math.floor(roll() * ramps.length)];
          g.car.x = r.x;
          g.car.z = r.z + Math.cos(r.yaw) * 14;
          g.car.yaw = r.yaw;
          g.car.v.speed = 26;
        } else {
          g.street.start();
          const at = g.street.now?.at;
          if (at && !g.car) g.place(at.x + 1.5, at.z);
        }
      }
      if (g.job) seen.add(g.job.c.name);
      if (g.street.now) met.add(g.street.now.kind);
      if (g.leaps.air) flights++;
      g.step(
        1 / 30,
        { ...idle, ...input },
        { blocks: around(g.player), rain: 0, dark: n % 2 },
      );
      g.events();
      if (i % 30) continue;
      const { x, y, z, hp, cash } = g.player;
      expect([x, y, z, hp, cash].every(Number.isFinite)).toBe(true);
      expect(cash).toBeGreaterThanOrEqual(0);
      for (const q of [...g.people, ...g.cars])
        expect(Number.isFinite(q.x + q.y + q.z + q.yaw)).toBe(true);
      expect(g.people.length).toBeLessThan(90);
      expect(g.cars.length).toBeLessThan(75);
    }
    const saved = JSON.parse(JSON.stringify(g.save()));
    const again = start(saved).save();
    expect([again.calls, again.won, again.jumps, again.helped]).toEqual([
      saved.calls,
      saved.won,
      saved.jumps,
      saved.helped,
    ]);
  }
  expect(seen.size).toBeGreaterThan(5);
  expect(met.size).toBeGreaterThan(4);
  expect(flights).toBeGreaterThan(8);
  expect(looks).toBeGreaterThan(5);
}, 120000);
