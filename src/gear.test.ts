import { afterEach, beforeAll, expect, it } from "vitest";
import { places } from "./crosstown";
import {
  bat,
  drums,
  fists,
  flamer,
  knife,
  minigun,
  order,
  silencer,
  slots,
  sticky,
  stock,
  twins,
  weapons,
} from "./gear";
import { heat, order as sold } from "./heat";
import { dice, lay, run, start, type Game } from "./heat.kit";

beforeAll(lay, 60000);
afterEach(() => new Promise<void>((done) => setTimeout(done, 5)));
const alone = (g: Game) => {
  g.people.length = 0;
  g.cars.length = 0;
};
// A quiet street, looking north.
const street = (save = {}) => {
  const g = start({
    guns: order.slice(),
    reserve: Array(16).fill(600),
    ...save,
  });
  g.place(100, 178);
  run(g, 0.1);
  alone(g);
  return g;
};
it("keeps one key for each kind of weapon", () => {
  expect(new Set(order).size).toBe(order.length);
  expect(order.every((i) => weapons[i].name)).toBe(true);
  expect(sold).toBe(order);
  for (const s of stock)
    expect(s.gun < 0 || order.includes(s.gun), s.name).toBe(true);
  const g = street();
  g.pick(0);
  expect(g.player.gun).toBe(slots[0][0]);
  g.pick(0);
  g.pick(0);
  expect(g.player.gun).toBe(knife);
  g.pick(1);
  g.pick(1);
  expect(g.player.gun).toBe(twins);
  // Nothing happens for a kind that nobody has.
  const h = start();
  h.pick(5);
  expect(h.player.gun).toBe(0);
  h.pick(0);
  expect(h.player.gun).toBe(fists);
});
it("knocks somebody down with bare hands, faster with a bat", () => {
  const blows = (gun: number) => {
    const g = street(),
      q = g.person("gang", 100, 176.8, { gang: 0, state: "fight", mad: 60 });
    g.player.gun = gun;
    let t = 0;
    run(g, 8, { fire: true, yaw: 0 }, () => {
      g.player.hp = 100;
      if (q.state !== "down") Object.assign(q, { x: 100, z: 176.8, yaw: 0 });
      t += 1 / 60;
      return q.state === "down";
    });
    return t;
  };
  const [a, b] = [blows(fists), blows(bat)];
  expect(a).toBeLessThan(2.5);
  expect(b).toBeLessThan(a);
});
it("takes a guard down from behind without a sound", () => {
  const g = street(),
    guard = g.person("army", 100, 176.8, { state: "post", yaw: 0 });
  run(g, 0.05, { down: true });
  expect(g.action()!.label).toBe("Take down");
  g.action()!.run();
  run(g, 1.2, { down: true }, () => {
    guard.notice = 0;
    return false;
  });
  expect(guard.state).toBe("down");
  expect(g.law.stars).toBe(0);
  // Not from the front, and not after they noticed.
  const h = street(),
    other = h.person("army", 100, 176.8, { state: "post", yaw: Math.PI });
  run(h, 0.02);
  expect(h.ring.mark()).toBeUndefined();
  other.yaw = 0;
  other.state = "fight";
  expect(h.ring.mark()).toBeUndefined();
});
it("is seen when somebody else watches the takedown", () => {
  const g = street();
  g.person("army", 100, 176.8, { state: "post", yaw: 0 });
  // Looks at the victim from the side, but too far away for the player.
  const watch = g.person("army", 100, 160, { state: "post", yaw: Math.PI });
  run(g, 0.02, { down: true });
  g.action()!.run();
  run(g, 0.6, { down: true }, () => {
    watch.notice = 0;
    return false;
  });
  expect(g.law.stars).toBeGreaterThan(3);
});
it("rolls out of the way and needs a moment for the next one", () => {
  const g = street(),
    x = g.player.x;
  run(g, 1 / 60, { right: 1, roll: true, yaw: 0 });
  expect(g.ring.roll).toBeDefined();
  expect(g.ring.shelter({ x, z: 100 })).toBeLessThan(0.5);
  run(g, 0.6, { yaw: 0 });
  expect(g.ring.roll).toBeUndefined();
  expect(g.player.x - x).toBeGreaterThan(3);
  run(g, 1 / 60, { right: 1, roll: true });
  expect(g.ring.roll).toBeUndefined();
  run(g, 0.6);
  run(g, 1 / 60, { right: 1, roll: true });
  expect(g.ring.roll).toBeDefined();
});
it("hides behind a car, but only from the far side", () => {
  // Wounds from one gunman who stands north.
  const loss = (z: number, down: boolean) => {
    const g = street();
    g.make({ x: 100, z, yaw: Math.PI / 2, model: 0 });
    const q = g.person("crew", 100, 158, { state: "fight" });
    let lost = 0;
    run(g, 25, { down, yaw: 0 }, () => {
      Object.assign(q, { x: 100, z: 158, hp: 99 });
      lost += 100 - g.player.hp;
      g.player.hp = 100;
      return false;
    });
    return lost;
  };
  const open = loss(181, true),
    behind = loss(176.4, true);
  expect(open).toBeGreaterThan(40);
  expect(behind).toBeLessThan(open * 0.5);
});
it("sets people on fire, who fall later", () => {
  const g = street(),
    q = g.person("crew", 100, 173, { state: "fight" }),
    out = g.person("crew", 100, 158, { state: "post" });
  g.player.gun = flamer;
  run(g, 0.3, { fire: true, yaw: 0 });
  expect(g.fire.burning.has(q)).toBe(true);
  expect(g.fire.burning.has(out)).toBe(false);
  run(g, 4, { yaw: 0 }, () => {
    g.player.hp = 100;
    return q.state === "down";
  });
  expect(q.state).toBe("down");
  run(g, 0.1);
  expect(g.fire.burning.size).toBe(0);
});
it("sticks bombs to a car that carries them along", () => {
  const g = street(),
    c = g.make({ x: 100, z: 168, yaw: 0, model: 0 });
  g.player.gun = sticky;
  run(g, 0.1, { fire: true, yaw: 0, pitch: -0.08 });
  run(g, 2, { yaw: 0 }, () => !!g.shells[0]?.stuck);
  expect(g.shells[0].on).toBe(c);
  c.x += 30;
  c.yaw = 1;
  run(g, 1 / 60);
  expect(Math.hypot(g.shells[0].x - c.x, g.shells[0].z - c.z)).toBeLessThan(3);
  run(g, 5);
  expect(g.shells.length).toBe(1);
  run(g, 1 / 60, { trigger: true });
  run(g, 3);
  expect(g.shells.length).toBe(0);
  expect(c.hp).toBeLessThan(100);
});
it("turns the barrels of the minigun before it fires", () => {
  const g = street();
  g.player.gun = minigun;
  run(g, 0.3, { fire: true });
  expect(g.mag[minigun]).toBe(200);
  run(g, 1.2, { fire: true });
  expect(g.mag[minigun]).toBeLessThan(190);
});
it("sells each extra once and keeps it", () => {
  const g = start({ cash: 3000 });
  g.place(places.arms.x, places.arms.z);
  run(g, 0.1);
  const ware = (extra: number) => stock.findIndex((s) => s.extra === extra);
  expect(g.buy(ware(drums))).toBe(true);
  expect(g.buy(ware(silencer))).toBe(true);
  const cash = g.player.cash;
  expect(g.buy(ware(silencer))).toBe(false);
  expect(g.player.cash).toBe(cash);
  const h = heat(dice(), JSON.parse(JSON.stringify(g.save())));
  expect([...h.kit].sort()).toEqual([silencer, drums]);
  expect(h.mag[0]).toBe(18);
  // Old saves know neither the extras nor the new weapons.
  const old = heat(dice(), { guns: [1], reserve: [0, 30] });
  expect(old.reserve[twins]).toBe(0);
  expect([...old.kit]).toEqual([]);
});
it("shoots quietly with a silencer", () => {
  const shots = (kit: number[]) => {
    const g = street({ kit }),
      near = g.person("civil", 100, 190),
      cop = g.person("police", 130, 178, { state: "post" });
    for (let i = 0; i < 30; i++) {
      run(g, 0.4, { fire: i % 2 > 0, yaw: 0, pitch: 0.3 });
      Object.assign(cop, { x: 130, z: 178 });
    }
    return [near.state, g.law.stars];
  };
  expect(shots([])).toEqual(["flee", 1]);
  expect(shots([silencer])[1]).toBe(0);
});
