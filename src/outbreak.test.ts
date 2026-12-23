import { expect, test } from "vitest";
import { outbreak } from "./outbreak";
test("slow pursuit, unlimited shots, contact and weapon swaps", () => {
  const g = outbreak(() => 0.5),
    e = g.enemies[0];
  // The others wander, so keep them out of the line of fire.
  for (const o of g.enemies.slice(1)) o.x = 20;
  g.step(0.05, 0, 0, false, 0, 0);
  expect(e.z).toBeGreaterThan(-10);
  expect(e.z).toBeLessThan(-9.9);
  for (let i = 0; i < 20; i++) g.step(0.02, 0, 0, true, 0, 0);
  expect(g.player.kills).toBe(1);
  Object.assign(g.player, { x: g.crates[1].x, z: g.crates[1].z });
  g.use();
  expect(g.player.gun).toBeGreaterThan(0);
  expect(g.crates[1].gun).toBe(0);
  Object.assign(g.enemies[2], { x: g.player.x, z: g.player.z });
  g.step(0.02, 0, 0, false, 0, 0);
  expect(g.player.hp).toBe(88);
});
test("ruins block both movement and gunfire", () => {
  const g = outbreak();
  const wall = g.walls.find((b) => b.w === 38)!;
  Object.assign(g.player, { x: wall.x, z: wall.z + 20 });
  const e = g.enemies[0];
  Object.assign(e, { x: wall.x, z: wall.z - 20 });
  for (let i = 0; i < 20; i++) g.step(0.02, 0, -5, true, 0, 0);
  expect(g.player.z).toBeGreaterThan(wall.z + 19);
  expect(e.hp).toBe(80);
});
test("a single tougher pack reinforces each wave from a clear street", () => {
  const g = outbreak(() => 0.5);
  g.enemies.slice(0, 3).forEach((e) => (e.hp = 0));
  const tick = () => g.step(0.02, 0, 0, false, 0, 0);
  tick();
  tick();
  const pack = g.enemies.slice(g.hordeStart);
  expect(pack).toHaveLength(8);
  expect(
    pack.every((e) => g.clear(e.x, e.z) && e.hp > g.enemies[3 + e.kind].hp),
  ).toBe(true);
  g.enemies.forEach((e) => (e.hp = 0));
  tick();
  expect(g.player.wave).toBe(1);
  const boss = g.boss!;
  expect(boss.enemy.hp).toBe(boss.max);
  g.step(0.02, 0, 0, true, 0, 0);
  expect(boss.enemy.hp).toBeLessThan(boss.max);
  expect(g.player.wave).toBe(1);
  boss.enemy.hp = 0;
  tick();
  expect(g.boss).toBeUndefined();
  expect(g.player.wave).toBe(2);
  expect(g.hordeStart).toBe(Infinity);
});
test("hundreds pursue from wave one and emit combat cues", () => {
  const cues: string[] = [];
  const g = outbreak(Math.random, (event) => cues.push(event));
  expect(g.enemies.length).toBe(240);
  g.step(0.02, 0, 0, true, 0, 0);
  expect(cues).toEqual(["shot", "hit"]);
  g.enemies.slice(0, 3).forEach((e) => (e.hp = 0));
  g.step(0.02, 0, 0, false, 0, 0);
  expect(cues).toContain("horde");
});
test.each([6, 7])(
  "pickup %i gives five, refills, stacks and returns to primary when empty",
  (gun) => {
    const g = outbreak(() => 0.5);
    const c = g.crates.find((c) => c.gun === gun && c.z === 0)!;
    Object.assign(g.player, { x: c.x, z: c.z });
    g.use();
    g.use();
    expect(g.ammo[gun]).toBe(5);
    g.step(0.01, 0, 0, true, 0, 0);
    expect(g.shots).toHaveLength(1);
    expect(g.ammo[gun]).toBe(4);
    g.step(15, 0, 0, false, 0, 0);
    g.use();
    expect(g.ammo[gun]).toBe(9);
    g.cycle();
    expect(g.player.gun).toBe(0);
    g.cycle();
    g.ammo[gun] = 1;
    g.step(0.02, 0, 0, true, 0, 0);
    expect(g.player.gun).toBe(0);
    expect(g.ammo[gun]).toBe(0);
  },
);
test("a rocket hits a group and awards kills once", () => {
  const g = outbreak(() => 0.5);
  const c = g.crates.find((c) => c.gun === 7 && c.z === 0)!;
  Object.assign(g.player, { x: c.x, z: 0 });
  g.use();
  for (const e of g.enemies.slice(0, 2)) Object.assign(e, { x: c.x, z: -6 });
  g.step(0.02, 0, 0, true, 0, 0);
  g.step(0.2, 0, 0, false, 0, 0);
  expect(g.player.kills).toBe(2);
  expect(g.blasts).toHaveLength(1);
});
test("successive bosses charge, unleash a pulse, and accelerate when wounded", () => {
  const g = outbreak(() => 0.5);
  const tick = () => g.step(0.02, 0, 0, false, 0, 0);
  for (let wave = 1; wave <= 4; wave++) {
    for (let i = 0; i < 2; i++) {
      g.enemies.forEach((e) => (e.hp = 0));
      tick();
    }
    const b = g.boss!;
    expect(b.max).toBe(900 + wave * 200);
    if (wave === 1) {
      b.age = 5.4;
      tick();
      expect(b.speed).toBe(7);
    }
    if (wave === 2) {
      b.age = 6.49;
      b.enemy.z = -6;
      tick();
      expect(g.player.hp).toBe(72);
    }
    if (wave === 3) {
      b.enemy.hp = 10;
      tick();
      expect(b.speed).toBeGreaterThan(5);
    }
    if (wave === 4) expect(b.name).toContain("Ashen");
    b.enemy.hp = 0;
    tick();
    expect(g.player.wave).toBe(wave + 1);
  }
});
test("seventh night invasion, midnight titan and dawn reward", () => {
  const g = outbreak(() => 0.5);
  const tick = (time: number) => {
    g.player.elapsed = time - 0.01;
    g.step(0.02, 0, 0, false, 0, 0);
  };
  tick(792);
  expect(g.enemies.length).toBe(420);
  tick(816);
  expect(g.boss?.name).toBe("Crimson Titan");
  tick(840);
  expect(g.ammo[7]).toBe(5);
});
test("district car burns fuel and takes collision damage", () => {
  const g = outbreak(() => 0.5);
  Object.assign(g.player, { x: -3, z: 9 });
  g.use();
  expect(g.car).toBeDefined();
  g.car!.z = 331;
  g.engine.speed = -8;
  g.steer(0.1, -1, 0, false);
  expect(g.car!.fuel).toBeLessThan(100);
  expect(g.car!.hull).toBeLessThan(100);
  g.use();
  expect(g.car).toBeUndefined();
});
test("depots have open doors, solid shelving and supply caches", () => {
  const g = outbreak(() => 0.5);
  expect(g.depots.length).toBeGreaterThan(8);
  for (const { x, z } of g.depots) {
    expect(g.clear(x, z - 18)).toBe(true);
    expect(g.clear(x + 7, z)).toBe(false);
  }
  Object.assign(g.player, g.depots[0]);
  g.use();
  expect(g.player.scrap).toBe(14);
});
test("salvage builds solid walls and single use traps", () => {
  const g = outbreak(() => 0.5);
  expect(g.place(0, false)).toBe(true);
  expect(g.clear(0, -3)).toBe(false);
  expect(g.place(Math.PI, true)).toBe(true);
  expect(g.player.scrap).toBe(1);
  Object.assign(g.enemies[0], { x: 0, z: 3 });
  g.step(0.02, 0, 0, false, 0, 0);
  expect(g.defenses.length).toBe(1);
  expect(g.player.kills).toBe(1);
});
test("siren rallies nearby infected and blisters burst once", () => {
  const g = outbreak(() => 0.5);
  g.step(0.01, 0, 0, false, 0, 0);
  g.step(6, 0, 0, false, 0, 0);
  const a = g.enemies.find((e) => e.kind === 3)!,
    b = g.enemies.find((e) => e.kind === 5)!;
  Object.assign(a, { x: 0, z: 6 });
  Object.assign(b, { x: 0, z: 2 });
  g.step(0.02, 0, 0, false, 0, 0);
  expect(g.rally).toBeGreaterThan(0);
  expect(b.hp).toBe(0);
});
test("a saved run preserves the boss identity, inventory and defenses", () => {
  const g = outbreak(() => 0.5);
  g.place(0, false);
  g.ammo[7] = 9;
  for (let i = 0; i < 2; i++) {
    g.enemies.forEach((e) => (e.hp = 0));
    g.step(0.02, 0, 0, false, 0, 0);
  }
  const other = outbreak();
  expect(other.resume("bad")).toBeUndefined();
  expect(other.resume(g.snapshot(0.2, 0))).toEqual({ yaw: 0.2, pitch: 0 });
  expect(other.boss!.enemy).toBe(other.enemies[0]);
  expect(other.ammo[7]).toBe(9);
  expect(other.defenses).toHaveLength(1);
});
test("the first barricade has room across crate jitter extremes", () => {
  for (const r of [0.01, 0.5, 0.99])
    expect(outbreak(() => r).place(0, false)).toBe(true);
});
import { bounds, obstructed } from "./driving";
test("all district intersections have accessible vehicles clear of wrecks and other cars", () => {
  const g = outbreak(() => 0.5);
  expect(g.cars).toHaveLength(173);
  for (let x = -336; x <= 336; x += 56)
    for (let z = -336; z <= 336; z += 56)
      expect(g.cars.some((c) => Math.hypot(c.x - x, c.z - z) < 12)).toBe(true);
  // The last three stand on the bridge and the far shore.
  for (const c of g.cars.slice(0, 170)) {
    expect(
      obstructed(
        c,
        c.model,
        [
          ...g.walls,
          ...g.cars.filter((a) => a !== c).map((a) => bounds(a, a.model)),
        ],
        true,
      ),
    ).toBe(false);
    const x = c.x + 2;
    expect(g.clear(x, c.z)).toBe(true);
    Object.assign(g.player, { x, z: c.z });
    expect(g.motorAction()).toBe("Drive car");
    g.use();
    expect(g.car).toBe(c);
    g.use();
  }
});
test("seven-car saves gain new bays without losing the active vehicle or covering defenses", () => {
  const g = outbreak(() => 0.5);
  const old = JSON.parse(g.snapshot(0.4, 0));
  old.version = 1;
  old.cars.length = 7;
  old.active = 2;
  Object.assign(old.cars[2], { x: -10, z: -2, fuel: 28, hull: 62 });
  // Older saves have no crates above the street.
  old.crates = old.crates.filter((c: { y: number }) => !c.y);
  Object.assign(old.player, { x: -10, z: -2 });
  old.defenses.push({ x: -4, z: -10, w: 4, d: 0.6, h: 1, trap: false, hp: 65 });
  expect(g.resume(JSON.stringify(old))).toBeDefined();
  expect(g.car).toEqual(old.cars[2]);
  expect(g.cars).toHaveLength(172);
  expect(g.cars.some((c) => c.x === -4 && c.z === -10)).toBe(false);
  const next = outbreak();
  expect(next.resume(g.snapshot(0, 0))).toBeDefined();
  expect(next.cars).toEqual(g.cars);
  expect(next.car).toEqual(g.car);
});
test("a boss takes only one speed-limited hit until the car separates", () => {
  const g = outbreak(() => 0.5);
  Object.assign(g.player, { x: -3, z: 9 });
  g.use();
  const tick = () => g.step(0.02, 0, 0, false, 0, 0);
  for (let i = 0; i < 2; i++) {
    g.enemies.forEach((e) => (e.hp = 0));
    tick();
  }
  const b = g.boss!;
  Object.assign(b.enemy, { x: g.player.x, z: g.player.z - 2 });
  g.engine.speed = 55;
  for (let i = 0; i < 20; i++) tick();
  expect(b.enemy.hp).toBe(b.max - 150);
  b.enemy.z -= 4;
  tick();
  b.enemy.z = g.player.z - 2;
  tick();
  expect(b.enemy.hp).toBeLessThan(b.max - 150);
});
test("a high-speed collision and stalled throttle preserve fuel and leave the car usable", () => {
  const g = outbreak(() => 0.5);
  Object.assign(g.player, { x: -3, z: 9 });
  g.use();
  g.car!.z = -331;
  g.engine.speed = 60;
  for (let i = 0; i < 100; i++) g.steer(0.02, 1, 0, false);
  expect(g.engine.speed).toBe(0);
  expect(g.car!.fuel).toBeGreaterThan(99.9);
  expect(g.car!.hull).toBe(75);
  g.steer(0.02, -1, 0, false);
  expect(g.engine.speed).toBeLessThan(0);
});
test.each([Math.PI / 4, -Math.PI / 4, (Math.PI * 3) / 4])(
  "walk away from a damaged car at yaw %f",
  (yaw) => {
    const g = outbreak(() => 0.5);
    Object.assign(g.player, { x: -3, z: 9 });
    g.use();
    Object.assign(g.car!, { yaw, hull: 0 });
    g.use();
    expect(g.car).toBeUndefined();
    const { x, z } = g.player;
    for (let i = 0; i < 10; i++)
      g.step(0.02, 3 * Math.cos(yaw), -3 * Math.sin(yaw), false, yaw, 0);
    expect(Math.hypot(g.player.x - x, g.player.z - z)).toBeCloseTo(0.6);
  },
);
test("headshots hurt far more and leg hits leave a crawler", () => {
  const strikes: string[] = [],
    falls: string[] = [];
  const setup = (pitch: number) => {
    const g = outbreak(
      () => 0.5,
      undefined,
      undefined,
      (_, b) => strikes.push(b.zone),
      (_, b) => falls.push(b.zone + " " + b.cause),
    );
    g.enemies.forEach((e, i) => i && (e.hp = 0));
    Object.assign(g.enemies[0], { x: 0, z: -10, hp: 80 });
    Object.assign(g.player, { x: 0, z: 0, gun: 0 });
    const shot = () => {
      for (let i = 0; i < 40; i++) g.step(0.02, 0, 0, i === 0, 0, pitch);
    };
    return { g, e: g.enemies[0], shot };
  };
  const head = setup(0.012);
  head.shot();
  expect(head.e.hp).toBeLessThanOrEqual(0);
  expect(falls).toEqual(["head bullet"]);
  expect(head.g.player.kills).toBe(1);
  const body = setup(-0.05);
  body.shot();
  expect(body.e.hp).toBe(80 - 42);
  const legs = setup(-0.12);
  legs.shot();
  expect(legs.e.crawl).toBeUndefined();
  legs.shot();
  expect(legs.e).toMatchObject({ crawl: true });
  expect(legs.e.hp).toBeGreaterThan(0);
  expect(strikes).toEqual(["body", "leg", "leg"]);
  // Crawlers are slower, and shots at standing height pass over them.
  const { z } = legs.e,
    { hp } = legs.e;
  legs.g.step(0.05, 0, 0, true, 0, 0);
  expect(legs.e.hp).toBe(hp);
  expect(legs.e.z - z).toBeLessThan(0.03);
  expect(legs.e.z - z).toBeGreaterThan(0);
});
test("saves keep crawlers and refuse damaged ones", () => {
  const g = outbreak(() => 0.5);
  Object.assign(g.enemies[0], { crawl: true, legs: 40 });
  const raw = g.snapshot(0, 0),
    next = outbreak(() => 0.5);
  expect(next.resume(raw)).toBeDefined();
  expect(next.enemies[0]).toMatchObject({ crawl: true, legs: 40 });
  const bad = JSON.parse(raw);
  bad.enemies[0].crawl = "yes";
  expect(outbreak(() => 0.5).resume(JSON.stringify(bad))).toBeUndefined();
});
