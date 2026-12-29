import { beforeAll, expect, it } from "vitest";
import { bays, duties, round, sprints } from "./calls";
import { curbs } from "./firms";
import { around, dice, free, lay, run, start, type Game } from "./heat.kit";
import { inBase } from "./crosstown";
import { coast } from "./hoods";
import { enough, lift, long, ramps } from "./ramps";
import { share } from "./tally";

beforeAll(lay);
const far = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const wait = (g: Game, s: number, more = {}) => run(g, s, {}, undefined, more);
function ride(g: Game, at: { x: number; z: number }, more = {}) {
  g.place(at.x + 1.8, at.z);
  const c = g.make({ x: at.x, z: at.z, ...more });
  g.action()!.run();
  expect(g.car).toBe(c);
  return c;
}
// Rows of the panel, by the start of their name.
const row = (g: Game, name: string) => {
  const i = (g.planning() ?? []).findIndex((r) => r.name.startsWith(name));
  expect(i, name).toBeGreaterThanOrEqual(0);
  g.choose(i);
};

it("stands every ramp on open ground with room to land", () => {
  for (const r of ramps) {
    const f = -Math.cos(r.yaw);
    expect(inBase(r.x, r.z, 6)).toBe(false);
    for (let u = -34; u <= 42; u++)
      for (const w of [-1.8, 0, 1.8])
        expect(free(r.x + w, r.z + f * u, 0.4), [r.x, r.z, u].join()).toBe(
          true,
        );
    expect(lift(r.x, r.z + f * (long / 2 - 0.01))).toBeCloseTo(2.4, 1);
    expect(lift(r.x, r.z + f * (long / 2 + 0.1))).toBe(0);
  }
});
it("flies from a ramp and keeps the jump, once", () => {
  for (const [i, r] of ramps.entries()) {
    const g = start(),
      f = -Math.cos(r.yaw);
    ride(g, { x: r.x, z: r.z - f * 24 }, { model: 6, yaw: r.yaw });
    g.car!.v.speed = 26;
    const cash = g.player.cash;
    let top = 0;
    run(g, 5, { forward: 1 }, () => {
      top = Math.max(top, g.car!.y);
      return g.leaps.done.has(i);
    });
    expect(g.leaps.done.has(i), "ramp " + i).toBe(true);
    expect(top).toBeGreaterThan(2.6);
    expect(g.player.cash).toBeGreaterThanOrEqual(cash + 150);
    expect(g.save().jumps).toEqual([i]);
    expect(start(g.save()).leaps.done.has(i)).toBe(true);
  }
});
it("does not count a slow hop, and stops a car at the back", () => {
  const r = ramps[5],
    g = start();
  ride(g, { x: r.x, z: r.z + 12 }, { model: 6, yaw: 0 });
  g.car!.v.speed = 12;
  run(g, 4, {}, () => g.car!.z < r.z - 8);
  expect(g.leaps.done.size).toBe(0);
  const h = start();
  ride(h, { x: r.x, z: r.z - 16 }, { model: 6, yaw: Math.PI });
  run(h, 3, { forward: 1 });
  expect(h.car!.z).toBeLessThan(r.z);
  expect(h.car!.y).toBeLessThan(0.3);
});
it("lets people walk up a ramp", () => {
  const r = ramps[5],
    g = start();
  g.place(r.x, r.z + 7);
  let top = 0;
  run(g, 5, { forward: 1, yaw: 0 }, () => {
    top = Math.max(top, g.player.y);
    return false;
  });
  expect(top).toBeGreaterThan(1.8);
});
it("keeps ambulance, fire engine and patrol car ready", () => {
  for (const [name, at] of Object.entries(bays)) {
    for (let u = -3; u <= 3; u++) expect(free(at.x, at.z + u, 1.2)).toBe(true);
    const g = start();
    g.place(at.x + 20, at.z + 5);
    wait(g, 0.5);
    const c = g.cars.find((c) => far(c, at) < 1);
    expect(c, name).toBeTruthy();
    expect(c!.livery).toBe(name === "patrol" ? undefined : name);
  }
});
it("offers calls only in the right vehicle at a standstill", () => {
  const g = start();
  ride(g, { x: 200 - 5, z: -150 }, { model: 1 });
  expect(g.planning()).toBeUndefined();
  const h = start();
  ride(h, { x: 200 - 5, z: -150 }, { model: 1, livery: "medic" });
  expect(h.car!.livery).toBe("medic");
  row(h, "Start");
  expect(h.job!.shift).toMatchObject({ n: 0, duty: 0 });
  expect(h.planning()).toBeUndefined();
});
it("plans calls that can be reached in time", () => {
  const random = dice(3);
  for (let duty = 0; duty < duties.length; duty++)
    for (let n = 0; n < 12; n++) {
      const from = curbs()[Math.floor(random() * curbs().length)],
        { steps, pay } = round(duty, from, random, n);
      expect(pay).toBeGreaterThan(60);
      // Whoever has arrived on patrol takes the time it takes.
      expect(steps[0].limit).toBeGreaterThan(25);
      for (const s of steps) {
        if (duty < 2) expect(s.limit).toBeGreaterThan(25);
        for (const q of s.douse ?? []) expect(free(q.x, q.z, 0.2)).toBe(true);
      }
    }
});
it("lets patients reach an ambulance at every kerb", async () => {
  const slow: string[] = [];
  for (const q of curbs()) {
    // The runner wants to hear from long tests.
    await new Promise((done) => setTimeout(done, 1));
    const g = start();
    const c = ride(g, { x: 219, z: -166 }, { model: 1, livery: "medic" });
    row(g, "Start");
    wait(g, 0.1);
    // The same call, somewhere else.
    Object.assign(g.stage()!.pick!, q);
    Object.assign(
      g.people.find((o) => o.tag === g.stage()!.pick!.tag)!,
      { x: q.x, z: q.z },
    );
    const step = g.job!.step;
    c.x = q.x - 12;
    c.z = q.z;
    const ok = run(g, 14, {}, () => {
      // Parked, whatever pushes.
      c.v.speed = 0;
      c.x = q.x - 11.4;
      c.z = q.z;
      return g.job?.step !== step;
    });
    if (!ok) slow.push(q.x + "," + q.z);
  }
  expect(slow).toEqual([]);
}, 60000);
it("brings a patient to the hospital, and goes on", () => {
  const g = start();
  ride(g, { x: 195, z: -150 }, { model: 1, livery: "medic", hp: 320 });
  row(g, "Start");
  for (let n = 0; n < 3; n++) {
    let guard = 0;
    while (g.job!.shift!.n === n && guard++ < 8) {
      const s = g.stage()!;
      if (s.pick) g.place(s.pick.x - 4.6, s.pick.z);
      else g.place(s.bring!.x, s.bring!.z);
      g.car!.v.speed = 0;
      run(g, 9, {}, () => g.stage() !== s);
    }
    expect(g.job!.shift!.n).toBe(n + 1);
  }
  expect(g.calls[0]).toBe(3);
  const cash = g.player.cash;
  g.abandon();
  expect(g.job).toBeUndefined();
  expect(g.player.cash).toBe(cash);
  expect(g.banner!.line).toContain("3 calls");
  expect(g.car!.tag).toBeUndefined();
  expect(start(g.save()).calls[0]).toBe(3);
});
it("puts fires out with the hose", () => {
  const g = start();
  ride(g, { x: 195, z: -150 }, { model: 1, livery: "fire", hp: 480 });
  row(g, "Start");
  const s = g.stage()!,
    { x, z } = s.douse![0];
  // Nothing goes out by itself, or from the wrong side.
  g.place(x - 9, z);
  g.car!.yaw = 0;
  wait(g, 1);
  run(g, 2, { fire: true, yaw: Math.PI / 2, pitch: -0.3 });
  expect(g.job!.heat!.every((n) => n === 1)).toBe(true);
  let guard = 0;
  while (g.stage() === s && guard++ < 20) {
    const i = g.job!.heat!.findIndex((n) => n > 0),
      q = s.douse![i];
    run(
      g,
      3,
      {
        fire: true,
        yaw: Math.atan2(-(q.x - g.car!.x), -(q.z - g.car!.z)),
        pitch: -0.3,
      },
      () => g.stage() !== s || g.job!.heat![i] <= 0,
    );
  }
  expect(g.job!.shift!.n).toBe(1);
  expect(g.events().some((e) => e.type === "water")).toBe(true);
});
it("stops reported cars from a patrol car", () => {
  const g = start();
  ride(g, { x: 195, z: -150 }, { model: 8, hp: 260 });
  row(g, "Start");
  wait(g, 0.2);
  const c = g.cars.find((c) => c.tag === "suspect")!;
  expect(c.driver).toBe("flees");
  c.hp = 50;
  wait(g, 0.2);
  expect(g.calls[2]).toBe(1);
  expect(g.law.stars).toBe(0);
  // The next call is somebody on foot.
  expect(g.cars.filter((c) => c.tag === "suspect")).toHaveLength(0);
  expect(g.people.filter((q) => q.tag === "thief")).toHaveLength(1);
});
it("forgives bumps on patrol, but not hurt people", () => {
  const g = start(),
    ram = () => {
      const c = g.car!,
        o = g.make({ x: c.x + 0.4, z: c.z - 5, model: 8, driver: "police" });
      o.yaw = Math.PI;
      c.yaw = 0;
      c.v.speed = 22;
      run(g, 0.6, { forward: 1 });
      g.cars.splice(g.cars.indexOf(o), 1);
    };
  ride(g, { x: 195, z: -150 }, { model: 8, hp: 900 });
  row(g, "Start");
  wait(g, 0.2);
  ram();
  expect(g.law.stars).toBe(0);
  g.abandon();
  g.car!.x = 195;
  g.car!.z = -150;
  ram();
  ram();
  expect(g.law.stars).toBeGreaterThan(0);
});
it("tells what a shift earned when it ends badly", () => {
  const g = start();
  ride(g, { x: 195, z: -150 }, { model: 8, hp: 260 });
  row(g, "Start");
  wait(g, 0.2);
  g.cars.find((c) => c.tag === "suspect")!.hp = 50;
  wait(g, 0.2);
  g.player.hp = 1;
  for (let i = 0; i < 8; i++)
    g.person("crew", g.car!.x - 9 + i, g.car!.z - 12, { tag: "rust" });
  for (const q of g.people) if (q.tag === "rust") q.state = "fight";
  run(g, 20, {}, () => !!g.down);
  expect(g.down).toBeDefined();
  expect(g.banner!.line).toMatch(/1 arrest · \d+ credits/);
});
it("lets the others finish every race on their own", () => {
  sprints.forEach((s, i) => {
    const g = start({ cash: 1000 });
    ride(g, s.at, { model: 6 });
    g.action()!.run();
    expect(g.job!.race).toBe(i);
    expect(g.player.cash).toBe(1000 - s.stake);
    // The lights are red for three seconds.
    run(g, 2, { forward: 1 });
    expect(g.car!.v.speed).toBe(0);
    expect(g.derby.now!.list.every((r) => r.car.v.speed < 0.1)).toBe(true);
    // Drives beside them without taking part, so that streets are loaded.
    let t = 0;
    const list = g.derby.now!.list;
    while (g.derby.now && g.derby.ahead < 3 && t++ < 400) {
      const r = list.find((r) => !r.done)!;
      Object.assign(g.car!, {
        x: r.car.x + 30,
        z: r.car.z + 30,
        y: 50,
        vy: 0,
      });
      g.car!.hp = 260;
      wait(g, 1);
    }
    expect(g.derby.ahead, s.name).toBe(3);
    expect(t).toBeLessThan(200);
  });
}, 60000);
it("pays the winner, and only the winner", () => {
  const s = sprints[0],
    race = (win: boolean) => {
      const g = start({ cash: 1000 });
      ride(g, s.at, { model: 6 });
      g.action()!.run();
      wait(g, 3.3);
      if (!win) {
        const r = g.derby.now!.list[0];
        r.gate = s.gates.length - 1;
        Object.assign(r.car, { x: s.gates.at(-1)!.x, z: s.gates.at(-1)!.z });
        wait(g, 0.1);
        expect(g.derby.ahead).toBe(1);
      }
      for (const q of s.gates) {
        g.place(q.x, q.z);
        wait(g, 0.05);
      }
      expect(g.job).toBeUndefined();
      expect(g.cars.some((c) => c.tag === "rival")).toBe(false);
      return g;
    };
  const a = race(true);
  expect(a.player.cash).toBe(1000 - s.stake + s.pay);
  expect(a.save().won).toEqual([0]);
  const b = race(false);
  expect(b.player.cash).toBe(1000 - s.stake);
  expect(b.banner!.title).toContain("second");
  expect(b.won.size).toBe(0);
});
it("ends a race for whoever leaves the car", () => {
  const g = start({ cash: 1000 });
  ride(g, sprints[0].at, { model: 6 });
  g.action()!.run();
  wait(g, 3.3);
  g.action()!.run();
  expect(g.car).toBeUndefined();
  wait(g, 13);
  expect(g.job).toBeUndefined();
});
it("sets a mark and drives there by cab", () => {
  const g = start({ cash: 500 });
  g.phone.toggle();
  row(g, "Work");
  row(g, "Fire calls");
  expect(g.phone.open).toBe(false);
  expect(g.goal()).toMatchObject({ x: bays.fire.x, z: bays.fire.z });
  g.phone.toggle();
  row(g, "Call somebody");
  row(g, "Odile");
  expect(g.player.cash).toBe(460);
  expect(far(g.player, bays.fire)).toBeLessThan(60);
  expect(free(g.player.x, g.player.z, 0.3)).toBe(true);
  expect(g.mark).toBeUndefined();
});
it("brings a car to the kerb and talks to the police", () => {
  const g = start({ cash: 1000 });
  g.place(-188.5, 40);
  wait(g, 0.4);
  const before = g.cars.length;
  g.phone.toggle();
  row(g, "Call somebody");
  row(g, "Lantern");
  expect(g.cars).toHaveLength(before + 1);
  expect(far(g.cars.at(-1)!, g.player)).toBeLessThan(40);
  expect(g.player.cash).toBe(940);
  g.law.raise(2, 0, 0);
  g.phone.toggle(true);
  row(g, "Call somebody");
  // No cab with the police about.
  row(g, "Odile");
  expect(g.player.cash).toBe(940);
  row(g, "Moss");
  expect(g.law.stars).toBe(1);
  expect(g.player.cash).toBe(640);
});
it("lets things happen in the street", () => {
  const kinds = ["thief", "hurt", "lift", "spill", "runaway", "party"] as const;
  for (const kind of kinds) {
    const g = start({ cash: 100 });
    g.place(-188.5, 40);
    wait(g, 0.5);
    expect(g.street.start(kind), kind).toBe(kind);
    const { at, who } = g.street.now!;
    if (kind === "thief") {
      g.place(who!.x + 0.8, who!.z);
      wait(g, 0.1);
      expect(g.player.cash).toBe(170);
    } else if (kind === "hurt") {
      g.place(at.x + 1, at.z);
      expect(g.action()!.label).toContain("Help");
      g.action()!.run();
      expect(g.player.cash).toBe(140);
    } else if (kind === "lift") {
      ride(g, { x: at.x - 4.6, z: at.z }, { model: 0 });
      wait(g, 0.2);
      expect(g.job!.favour).toBe(true);
      const s = g.stage()!;
      g.place(s.bring!.x, s.bring!.z);
      g.car!.v.speed = 0;
      wait(g, 0.2);
      expect(g.job).toBeUndefined();
      expect(g.progress).toBe(0);
      expect(g.player.cash).toBeGreaterThan(100);
    } else if (kind === "spill") {
      g.place(at.x, at.z);
      wait(g, 0.2);
    } else if (kind === "runaway") {
      g.street.now!.car!.hp = 40;
      wait(g, 0.1);
      expect(g.player.cash).toBe(280);
    } else {
      expect(g.people.filter((q) => q.act === "dance").length).toBeGreaterThan(
        1,
      );
      g.place(at.x - 2.5, at.z);
      g.action()!.run();
      expect(g.player.cash).toBe(90);
    }
    expect(g.street.count, kind).toBe(1);
    expect(g.street.now).toBeUndefined();
    expect(g.people.some((q) => q.tag === "event")).toBe(false);
  }
});
it("ends an event by itself, and starts the next one later", () => {
  const g = start();
  g.place(-188.5, 40);
  let seen = 0,
    now: unknown;
  run(g, 420, {}, () => {
    if (g.street.now && g.street.now !== now) seen++;
    now = g.street.now;
    return false;
  });
  expect(seen).toBeGreaterThan(2);
  expect(seen).toBeLessThan(8);
}, 60000);
it("counts everything there is to do", () => {
  const g = start();
  expect(g.tally().every((l) => l.have >= 0 && l.of > 0)).toBe(true);
  expect(share(g.tally())).toBe(0);
  expect(share([{ name: "", have: 5, of: 4 }])).toBe(100);
  expect(
    share([
      { name: "", have: 1, of: 2 },
      { name: "", have: 0, of: 2 },
    ]),
  ).toBe(25);
});
it("loads saves from before, and broken ones", () => {
  const g = start({ cash: 5, done: 2 });
  expect(g.calls).toEqual([0, 0, 0]);
  expect(g.leaps.done.size).toBe(0);
  const h = start({
    calls: ["x", -4, 7.8],
    won: [9, 1, "a"],
    jumps: [44, 2, null],
    helped: NaN,
  } as never);
  expect(h.calls).toEqual([0, 0, 7]);
  expect([...h.won]).toEqual([1]);
  expect([...h.leaps.done]).toEqual([2]);
  expect(h.street.count).toBe(0);
});
it("keeps the shore free", () => {
  for (const s of sprints)
    for (const q of [s.at, ...s.gates]) {
      expect(q.x).toBeGreaterThanOrEqual(coast);
      expect(inBase(q.x, q.z, 1)).toBe(false);
      expect(around(q).length).toBeGreaterThan(0);
    }
  expect(enough).toBe(20);
});
