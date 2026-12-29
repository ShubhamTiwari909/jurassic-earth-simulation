import { afterEach, beforeAll, expect, it } from "vitest";
import { capers, first } from "./capers";
import {
  cases,
  fence,
  gap,
  gate,
  inBase,
  places,
  posts,
  roadPath,
  wayTo,
  tills,
  helipad,
  armoury,
} from "./crosstown";
import {
  blocks,
  dice,
  free,
  idle,
  lay,
  run,
  start,
  type Game,
} from "./heat.kit";
import { heat, order, stock, type Input } from "./heat";
import { Law, patience, starsOf } from "./law";
import { gangs, moodOf, Standing } from "./gangs";
import {
  bays,
  bed,
  contacts,
  corners,
  districtAt,
  districts,
  props as hoodProps,
  sea,
  ship,
} from "./hoods";
import type { Block } from "./types";

beforeAll(lay, 60000);
// Lets the runner report between long tests.
afterEach(() => new Promise<void>((done) => setTimeout(done, 5)));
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
it("earns a single star for noise, and more for victims", () => {
  const law = new Law();
  for (let i = 0; i < 200; i++) law.noise(0, 0);
  expect(law.stars).toBe(1);
  law.crime(26, 0, 0);
  expect(law.stars).toBe(2);
  const heat = law.heat;
  law.noise(5, 6);
  expect(law.heat).toBe(heat);
  expect(law.last).toEqual({ x: 5, z: 6 });
});
it("makes a pack of gunmen take turns", () => {
  // How much a still player loses to one, and to six of them.
  const loss = (n: number) => {
    const g = start();
    g.place(-88, 112);
    for (let i = 0; i < n; i++)
      g.person("crew", -96 + i * 3, 98, { state: "fight" });
    let lost = 0;
    run(g, 20, {}, () => {
      lost += 100 - g.player.hp;
      g.player.hp = 100;
      return false;
    });
    return lost;
  };
  const one = loss(1),
    six = loss(6);
  expect(one).toBeGreaterThan(10);
  expect(six).toBeGreaterThan(one);
  expect(six).toBeLessThan(one * 4);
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
  expect([...odd.owned]).toEqual([0, 10]);
  expect(odd.found.size).toBe(0);
  expect(order).toContain(0);
});
it("plays every job from the marker to the pay", () => {
  const g = start(),
    old = capers.slice(0, first);
  for (const c of old) {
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
  expect(g.player.cash).toBe(old.reduce((n, c) => n + c.pay, 0));
});
it("hands out guns at the armoury once a visit", () => {
  const g = start();
  g.place(armoury.x, armoury.z);
  run(g, 0.1);
  expect(g.action()?.label).toBe("Take army weapons");
  g.action()!.run();
  expect([...g.owned].sort()).toEqual([0, 1, 10, 7]);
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
it("gives every gang a district with room to stand, park and talk", () => {
  districts.forEach((d, g) => {
    const own = corners.filter((c) => c.gang === g);
    expect(own.length).toBeGreaterThanOrEqual(5);
    for (const c of own) expect(districtAt(c.x, c.z)).toBe(g);
    expect(districtAt(contacts[g].x, contacts[g].z)).toBe(g);
  });
  // Terraces are ground to stand on. Anything taller is in the way.
  const height = (x: number, z: number) =>
    Math.max(
      bed(x, z),
      ...hoodProps
        .filter(
          (b) =>
            ["terrace", "pier", "step"].includes(b.look) &&
            Math.abs(b.x - x) < b.w / 2 &&
            Math.abs(b.z - z) < b.d / 2,
        )
        .map((b) => (b.base ?? 0) + b.h),
    );
  const stands = (x: number, z: number) => {
    const y = height(x, z);
    return !blocks.some(
      (b) =>
        Math.abs(b.x - x) < b.w / 2 + 0.34 &&
        Math.abs(b.z - z) < b.d / 2 + 0.34 &&
        (b.base ?? 0) < y + 1.7 &&
        (b.base ?? 0) + (b.h ?? 5.1) > y + 0.45,
    );
  };
  for (const c of corners)
    for (let k = 0; k < c.n; k++) {
      const a = (k / c.n) * 6.28 + corners.indexOf(c);
      expect([
        c,
        k,
        stands(c.x + Math.cos(a) * 1.7, c.z + Math.sin(a) * 1.7),
      ]).toEqual([c, k, true]);
    }
  for (const q of contacts) expect([q, stands(q.x, q.z)]).toEqual([q, true]);
  for (const b of bays)
    for (const s of [-2, 0, 2])
      expect([
        b,
        stands(b.x + Math.sin(b.yaw) * s, b.z + Math.cos(b.yaw) * s),
      ]).toEqual([b, true]);
});

it("keeps score with the gangs and never forgets an old save", () => {
  expect([-100, -60, -59, -20, -19, 39, 40].map(moodOf)).toEqual([
    "hostile",
    "hostile",
    "wary",
    "wary",
    "neutral",
    "neutral",
    "friendly",
  ]);
  expect(new Standing().score).toEqual(gangs.map((g) => g.start));
  expect(new Standing([5, "x", null, 900]).score).toEqual([5, 10, 0, 100]);
  const s = new Standing();
  s.add(0, -40);
  expect(s.mood(0)).toBe("wary");
  expect(s.score[gangs[0].rival]).toBeCloseTo(14);
  for (let i = 0; i < 1000; i++) s.calm(1);
  expect(s.score[0]).toBe(gangs[0].start);
  const g = start({ cash: 400 });
  g.place(contacts[0].x, contacts[0].z);
  run(g, 0.5);
  const act = g.action()!;
  expect(act.label).toContain("Pay respect");
  act.run();
  expect(g.player.cash).toBe(150);
  expect(g.save().standing[0]).toBe(10);
  expect(heat(dice(), g.save()).life.standing.score[0]).toBe(10);
});

it("has the corner filled for a player who wakes up beside it", () => {
  const g = start();
  g.place(corners[0].x, corners[0].z + 8);
  run(g, 1.5);
  expect(g.people.filter((q) => q.corner === 0).length).toBe(2);
});

it("fills the corners, and members strike back together", () => {
  const g = start();
  g.place(-250, -100);
  run(g, 3);
  const court = g.people.filter((q) => q.corner === 0);
  expect(court.length).toBe(2);
  expect(court.every((q) => q.gang === 0 && q.state === "post")).toBe(true);
  // Nobody minds a visitor.
  g.place(-250, -147);
  run(g, 8);
  expect(g.player.hp).toBe(100);
  g.blast(court[0].x, 1, court[0].z + 3, 60, 5, true);
  run(g, 0.2);
  expect(court.some((q) => q.state === "fight" && q.mad)).toBe(true);
  expect(g.life.standing.score[0]).toBeLessThan(-10);
  expect(run(g, 14, {}, () => g.player.hp < 100)).toBe(true);
});

it("sends the rival gang on a raid that ends in a street fight", () => {
  let fights = 0;
  for (const seed of [3, 5, 9]) {
    const g = heat(dice(seed), {}, true);
    g.place(-250, -118);
    run(g, 3);
    g.life.provoke();
    let met = false;
    run(g, 60, {}, () => {
      g.player.hp = 100;
      const raiders = g.people.filter((q) => q.raid);
      met ||= raiders.some((q) => q.foe);
      return (
        met && g.people.some((q) => q.gang !== undefined && q.state === "down")
      );
    });
    if (met) fights++;
    for (const q of g.people)
      expect([Number.isFinite(q.x), Number.isFinite(q.y)]).toEqual([
        true,
        true,
      ]);
  }
  expect(fights).toBe(3);
}, 40000);

it("lets the player swim, climb out and lose a car to the sea", () => {
  const g = start();
  // Down the beach on foot.
  g.place(-630, 60);
  run(g, 0.2);
  expect(
    run(g, 40, { forward: 1, yaw: Math.PI / 2 }, () => g.player.swim),
  ).toBe(true);
  expect(g.player.y).toBeLessThan(sea - 0.8);
  run(g, 3, { forward: 1, yaw: Math.PI / 2 });
  expect(g.player.y).toBeCloseTo(sea - 1.32, 1);
  // Guns stay dry.
  const rounds = g.mag[0];
  run(g, 1, { fire: true, yaw: Math.PI / 2 });
  expect(g.mag[0]).toBe(rounds);
  expect(
    run(g, 60, { forward: 1, yaw: -Math.PI / 2 }, () => g.player.x > -625),
  ).toBe(true);
  expect(g.player.swim).toBe(false);
  expect(g.player.y).toBeCloseTo(bed(g.player.x, g.player.z), 0);
  // Over the edge of the docks, and up again.
  g.place(-697, -378);
  expect(run(g, 8, { forward: 1, yaw: Math.PI / 2 }, () => g.player.swim)).toBe(
    true,
  );
  expect(g.player.hp).toBe(100);
  expect(
    run(g, 20, { forward: 1, yaw: -Math.PI / 2 }, () => g.player.x > -698.5),
  ).toBe(true);
  run(g, 1);
  expect(g.player.y).toBe(0);
  const car = g.make({ model: 0, x: -690, z: -378, yaw: Math.PI / 2 });
  g.place(-690, -375.5);
  run(g, 0.3);
  g.action()!.run();
  expect(g.car).toBe(car);
  expect(run(g, 15, { forward: 1, yaw: Math.PI / 2 }, () => car.dead)).toBe(
    true,
  );
  expect(g.car).toBeUndefined();
  expect(g.player.swim).toBe(true);
});

it("leads up the gangway of the freighter and onto the terraces", () => {
  const g = start();
  g.place(-697, ship.z);
  run(g, 6, { forward: 1, yaw: Math.PI / 2 }, () => g.player.x < -713);
  expect(g.player.y).toBeCloseTo(ship.deck, 1);
  g.place(150, -510);
  run(g, 9, { forward: 1, yaw: 0 }, () => g.player.z < -545);
  expect(g.player.y).toBeCloseTo(2.4, 1);
  run(g, 9, { forward: 1, yaw: 0 }, () => g.player.z < -560);
  expect(g.player.y).toBeCloseTo(4.8, 1);
});

it("lets the courier get away by road instead of through a block", () => {
  for (const seed of [2, 5, 8, 13, 21, 34]) {
    const g = heat(dice(seed), { done: 3 }, false),
      { at } = capers[3];
    g.place(at.x, at.z);
    run(g, 0.2);
    g.action()!.run();
    const c = g.cars.find((q) => q.tag === "courier")!;
    // It leaves as soon as somebody comes close.
    g.place(c.x - 14, c.z);
    const near = (n: number) => Math.abs(n - Math.round(n / 100) * 100);
    let off = 0,
      moved = 0;
    run(g, 14, {}, () => {
      if (Math.min(near(c.x), near(c.z)) > 13) off++;
      moved += Math.abs(c.v.speed) / 60;
      return false;
    });
    expect([seed, off]).toEqual([seed, 0]);
    expect(moved).toBeGreaterThan(90);
  }
}, 40000);

it("counts any way out of the base", () => {
  const n = capers.findIndex((c) => c.name === "Lights Out"),
    g = start({ done: n });
  g.place(capers[n].at.x, capers[n].at.z);
  run(g, 0.2);
  g.action()!.run();
  for (const q of capers[n].steps[0].grab!) {
    g.place(q.x, q.z);
    g.player.hp = 100;
    run(g, 0.1);
  }
  expect(g.job!.step).toBe(1);
  // Still inside, by the gate, then out in the street.
  g.place(gate.x, gate.z + 12);
  run(g, 0.1);
  expect(g.job!.step).toBe(1);
  g.law.raise(4, gate.x, gate.z);
  g.place(gate.x, gate.z - 25);
  run(g, 0.1);
  expect(g.job!.step).toBe(2);
  // Moss jams the radios.
  expect(g.law.stars).toBe(1);
});

it("turns the traffic round at the shore", () => {
  const g = start();
  g.place(-570, -8);
  run(g, 40);
  expect(g.traffic.length).toBeGreaterThan(4);
  for (const b of g.traffic) expect(b.x).toBeGreaterThan(-612);
});
