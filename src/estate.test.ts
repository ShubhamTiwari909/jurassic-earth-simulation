import { beforeAll, expect, it } from "vitest";
import type { Spot } from "./crosstown";
import { models } from "./driving";
import { bays, holdings, keeps, rate, wishes } from "./estate";
import { curbs, firms, ride } from "./firms";
import { heat } from "./heat";
import { blocks, dice, free, lay, run, start, type Game } from "./heat.kit";
import { fits, plots } from "./plots";
import { club, counters, sites, villa, works } from "./rooms";

beforeAll(lay);
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z),
  at = (id: string) => holdings.find((h) => h.id === id)!.at,
  has = (owned: string[], more = {}) => ({ ...none, owned, ...more }),
  none = {
    owned: [] as string[],
    done: [0, 0, 0],
    till: [0, 0, 0],
    cars: [],
    home: "",
    list: 0,
    got: [],
    rides: 0,
  };
const click = (g: Game, like: RegExp) => {
  const a = g.action();
  expect(a?.label).toMatch(like);
  a!.run();
};

it("has a way in to every counter, desk, home and parking place", () => {
  const step = 0.3,
    reach = (from: Spot, r = 0.34) => {
      const solid = blocks.filter(
          (b) =>
            (b.base ?? 0) < 1.7 &&
            (b.base ?? 0) + (b.h ?? 5) > 0.42 &&
            far(b, from) < 160,
        ),
        key = (i: number, j: number) => i + "," + j,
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
          if (
            seen.has(k) ||
            Math.abs(u * step) > 52 ||
            v * step > 90 ||
            v * step < -4 ||
            solid.some(
              (b) =>
                Math.abs(b.x - x) < b.w / 2 + r &&
                Math.abs(b.z - z) < b.d / 2 + r,
            )
          )
            continue;
          seen.add(k);
          queue.push([u, v]);
        }
      return (q: Spot) => {
        const i = Math.round((q.x - from.x) / step),
          j = Math.round((q.z - from.z) / step);
        return [0, 1, -1].some((a) =>
          [0, 1, -1].some((b) => seen.has(key(i + a, j + b))),
        );
      };
    };
  const court = reach({ x: 50, z: 107 });
  for (const q of Object.values(counters)) expect(court(q)).toBe(true);
  const night = reach({ x: -150, z: 207 });
  for (const q of [club.desk, club.floor, { x: -136.4, z: 248 }])
    expect(night(q)).toBe(true);
  const yard = reach({ x: 250, z: 107 });
  for (const q of [works.lockup, works.cabs, works.yard, works.stand])
    expect(yard(q)).toBe(true);
  const home = reach({ x: -444, z: 7 });
  expect(home(villa.door)).toBe(true);
  expect(home({ x: -457, z: 51 })).toBe(true);
  // Cars are wider. They get in as well.
  const lane = reach({ x: 250, z: 107 }, 1.1);
  for (const q of [...works.bays, works.sale]) expect(lane(q)).toBe(true);
  const drive = reach({ x: -444, z: 7 }, 1.1);
  for (const q of villa.bays) expect(drive(q)).toBe(true);
}, 20000);
it("keeps every building on its own part of a block without towers", () => {
  for (const q of sites) {
    const own = fits.filter((f) => f.site === q.name);
    expect(own.length).toBeGreaterThan(5);
    for (const f of own.filter((f) => !/roof|canopy|pillar/.test(f.look))) {
      expect(Math.abs(f.x - q.x) - q.w / 2).toBeLessThan(0.6);
      expect(Math.abs(f.z - q.z) - q.d / 2).toBeLessThan(0.6);
    }
    // Nothing of the city stands in it.
    const strange = blocks.filter(
      (b) =>
        !(fits as object[]).includes(b) &&
        Math.abs(b.x - q.x) < (b.w + q.w) / 2 &&
        Math.abs(b.z - q.z) < (b.d + q.d) / 2,
    );
    expect(strange).toEqual([]);
  }
  expect(plots.length).toBe(2 + sites.length);
});
it("sells a place once, for its price, and remembers it", () => {
  const g = start({ cash: 1300 }),
    q = at("loft");
  g.place(q.x, q.z);
  click(g, /Buy Dock loft · 1,200/);
  expect(g.player.cash).toBe(100);
  click(g, /Rest/);
  const again = start(JSON.parse(JSON.stringify(g.save())));
  expect(again.estate.owned.has("loft")).toBe(true);
  // That is where the player wakes up.
  expect(far(again.player, q)).toBeLessThan(1);
  // Too expensive for what is left.
  const v = at("villa");
  g.place(v.x, v.z);
  click(g, /Buy Villa/);
  expect(g.player.cash).toBe(100);
  expect(g.estate.owned.has("villa")).toBe(false);
});
it("loads saves from before anybody could buy a house, and broken ones", () => {
  expect(start({ cash: 5 }).estate.owned.size).toBe(0);
  const g = start({
    estate: {
      owned: ["club", "castle"],
      done: [99, -1, NaN],
      till: [1e9, NaN, 50],
      cars: [{ model: 77 }, { model: 0, paint: "red" }, null],
      home: "villa",
      list: -4,
      got: [44],
      rides: "x",
    },
  } as never);
  run(g, 1);
  expect([...g.estate.owned]).toEqual(["club"]);
  expect(g.estate.done).toEqual([3, 0, 0]);
  expect(g.estate.kept[0]).toBeUndefined();
  expect(g.estate.home).toBeUndefined();
  expect(g.estate.save().list).toBe(0);
});
it("earns while the game runs, up to a full till", () => {
  const g = start({ estate: has(["club"]) });
  run(g, 10);
  expect(g.estate.till[2]).toBeCloseTo(rate("club", 0) * 10, 0);
  // Nobody pays for a firm that somebody else owns.
  expect(g.estate.till[0]).toBe(0);
  g.estate.step(1e5);
  expect(g.estate.till[2]).toBe(rate("club", 0) * keeps * 60);
  g.place(club.desk.x, club.desk.z);
  run(g, 0.1);
  const cash = g.player.cash;
  click(g, /Collect 720/);
  expect(g.player.cash - cash).toBe(720);
  expect(g.planning()!.map((q) => q.name)).toEqual(["Collect", "House Rules"]);
  expect(rate("club", 3)).toBeCloseTo(3);
});
it("keeps a parked car for good and forgets one that is driven away", () => {
  const g = start({ estate: has(["lockup"]) }),
    q = bays[1].at;
  g.place(q.x, q.z - 12);
  const c = g.make({ model: 6, paint: 0x123456, ...q });
  run(g, 1);
  expect(g.estate.kept[1]).toEqual({ model: 6, paint: 0x123456 });
  // Far away it is put away, and stands there again later.
  g.place(-100, 0);
  run(g, 1);
  g.place(q.x, q.z - 400);
  run(g, 1);
  expect(g.cars.includes(c)).toBe(false);
  g.place(q.x, q.z - 12);
  run(g, 1);
  const back = g.cars.find((c) => far(c, q) < 1)!;
  expect([back.model, back.paint]).toEqual([6, 0x123456]);
  const later = start(JSON.parse(JSON.stringify(g.save())));
  later.place(q.x, q.z - 12);
  run(later, 1);
  expect(later.cars.some((c) => c.model === 6 && far(c, q) < 1)).toBe(true);
  // Out it goes.
  back.z -= 9;
  run(g, 1);
  expect(g.estate.kept[1]).toBeUndefined();
});
it("does not keep cars of others in a garage nobody bought", () => {
  const g = start(),
    q = bays[0].at;
  g.place(q.x, q.z - 12);
  g.make({ model: 6, ...q });
  run(g, 1);
  expect(g.estate.kept[0]).toBeUndefined();
});
it("buys cars at the yard, best those on the list, but never its own", () => {
  const g = start({ estate: has(["yard"]) }),
    want = g.estate.wants;
  expect(new Set(want).size).toBe(3);
  g.place(works.stand.x, works.stand.z);
  run(g, 0.5);
  let cash = 0;
  want.forEach((model, i) => {
    g.make({ model, ...works.sale });
    cash = g.player.cash;
    click(g, new RegExp("Sell the " + models[model].name));
    expect(g.player.cash).toBeGreaterThan(cash + 150);
    if (i < 2) expect(g.estate.wants).toHaveLength(2 - i);
  });
  // The third one completes the list, and a new one is up.
  expect(g.player.cash - cash).toBeGreaterThan(600);
  expect(g.estate.wants).toHaveLength(3);
  expect(g.cars.some((c) => far(c, works.sale) < 3)).toBe(false);
  // A cab from the rank is no goods.
  const cab = g.cars.find((c) => c.model === 7)!;
  Object.assign(cab, works.sale);
  cash = g.player.cash;
  click(g, /Sell/);
  expect(g.player.cash).toBe(cash);
  for (let n = 0; n < 200; n++) {
    expect(new Set(wishes(n)).size).toBe(3);
    expect(wishes(n)).not.toContain(4);
  }
});
it("drives passengers until the driver stops", () => {
  const g = start({ estate: has(["cabs"], { done: [3, 0, 0] }) });
  g.place(works.cabs.x, works.cabs.z);
  run(g, 0.5);
  click(g, /Collect|shift/);
  if (!g.job) click(g, /shift/);
  expect(g.stage()!.model).toBe(7);
  const cab = g.cars.find((c) => c.model === 7)!;
  g.place(cab.x - 1.9, cab.z);
  click(g, /Take the City cab/);
  run(g, 0.1);
  let cash = g.player.cash;
  for (let i = 0; i < 3; i++) {
    const { pick } = g.stage()!;
    expect(pick).toBeDefined();
    g.place(pick!.x - 6.7, pick!.z);
    g.car!.v.speed = 0;
    // The passenger walks over and gets in.
    expect(run(g, 8, {}, () => !!g.stage()!.bring)).toBe(true);
    expect(g.people.some((q) => q.tag === "fare")).toBe(false);
    const { bring } = g.stage()!;
    g.place(bring!.x, bring!.z);
    g.car!.v.speed = 0;
    run(g, 0.1);
    expect(g.player.cash).toBeGreaterThan(cash + 60);
    cash = g.player.cash;
  }
  expect(g.estate.rides).toBe(3);
  g.abandon();
  expect(g.job).toBeUndefined();
  expect(g.banner!.title).toBe("Shift over");
  expect(g.people.some((q) => q.tag === "fare")).toBe(false);
});
it("sends passengers only where a cab gets to, in a fair time", () => {
  const list = curbs();
  expect(list.length).toBeGreaterThan(40);
  for (const q of list) expect(free(q.x, q.z), JSON.stringify(q)).toBe(true);
  const roll = dice(3);
  let from: Spot = works.rank[0];
  for (let n = 0; n < 300; n++) {
    const r = ride(from, roll, n),
      [a, b] = r.steps;
    expect(far(a.pick!, r.end)).toBeGreaterThan(200);
    // Nobody has to be faster than sixty kilometres an hour.
    expect(far(a.pick!, r.end) / b.limit!).toBeLessThan(13);
    expect(r.pay).toBeLessThan(400);
    from = r.end;
  }
});
it("pays for the jobs of a firm, and they raise its income", () => {
  const g = start({ estate: has(["club"]) });
  g.place(club.desk.x, club.desk.z);
  run(g, 0.1);
  g.choose(1);
  expect(g.job!.c.name).toBe("House Rules");
  g.place(club.door.x, club.door.z);
  for (const q of g.people) if (q.tag === "rowdy") q.state = "down";
  run(g, 0.1);
  const cash = g.player.cash;
  g.place(club.desk.x, club.desk.z);
  run(g, 0.1);
  expect(g.job).toBeUndefined();
  expect(g.player.cash - cash).toBe(500);
  expect(g.estate.done[2]).toBe(1);
  // A job of the story is not touched by it.
  expect(g.progress).toBe(0);
});
it("puts every job of a firm on open ground", () => {
  for (const f of Object.values(firms)) {
    expect(f.jobs).toHaveLength(3);
    for (const c of f.jobs)
      for (const s of c.steps) {
        for (const q of [
          ...(s.people ?? []),
          ...(s.cars ?? []),
          ...(s.pick ? [s.pick] : []),
          ...(s.wave?.at ?? []),
          ...(s.go ? [s.go] : []),
        ])
          expect(
            free(q.x, q.z, "model" in q || "van" in q ? 1.2 : 0.34),
            c.name + JSON.stringify(q),
          ).toBe(true);
        if (s.bring) expect(free(s.bring.x, s.bring.z, 1.2), c.name).toBe(true);
      }
  }
});
it("feeds, dresses and arms people in the walk-in shops", () => {
  const g = start({ cash: 5000 });
  g.place(counters.noodles.x, counters.noodles.z);
  g.player.hp = 40;
  run(g, 0.1);
  click(g, /noodles/);
  expect(g.player.hp).toBe(100);
  g.place(counters.arms.x, counters.arms.z);
  expect(g.shopping()).toBe(true);
  expect(g.buy(0)).toBe(true);
  g.place(counters.threads.x, counters.threads.z);
  const { outfit } = g;
  click(g, /New clothes/);
  expect(g.outfit).not.toBe(outfit);
});
it("fills the club with guests who run when it gets loud", () => {
  const g = heat(dice(5), {}, false);
  g.place(-150, 240);
  const guests = () => g.people.filter((q) => q.act === "dance" && !q.calm);
  // Half as many come by day.
  run(g, 5);
  expect(guests().length).toBe(6);
  run(g, 5, {}, undefined, { dark: 1 });
  expect(guests().length).toBe(12);
  g.owned.add(1);
  g.reserve[1] = 60;
  g.gun(1);
  run(g, 1, { fire: true, pitch: 1.2 });
  expect(guests().length).toBeLessThan(4);
  g.place(100, 0);
  run(g, 1);
  expect(g.people.some((q) => q.tag === "guest" || q.tag === "clerk")).toBe(
    false,
  );
});
it("lets passers-by get up again after a fall", () => {
  const g = start();
  const q = g.person("civil", -88, 105);
  Object.assign(q, { hp: 0, state: "down", age: 0 });
  expect(run(g, 9, {}, () => q.state === "flee")).toBe(true);
});
it("lets a fleeing car start far away, and escape only once it was close", () => {
  const g = start({ estate: has(["cabs"], { done: [1, 0, 0] }) });
  g.place(works.cabs.x, works.cabs.z);
  run(g, 0.1);
  g.choose(1);
  expect(g.job!.c.name).toBe("Bad Neighbours");
  const prey = () => g.cars.find((c) => c.tag === g.stage()!.wreck)!;
  g.place(-400, 100);
  run(g, 1);
  expect(g.job).toBeDefined();
  g.place(prey().x + 9, prey().z);
  run(g, 0.5);
  g.place(-400, 100);
  run(g, 0.5);
  expect(g.job).toBeUndefined();
});
