import { beforeAll, expect, it } from "vitest";
import { around, free, idle, lay, run, start } from "./heat.kit";
import {
  best,
  driving,
  flying,
  gym,
  levelOf,
  practice,
  rest,
  session,
  shooting,
  skills,
  stamina,
  stealth,
  steps,
} from "./skills";

beforeAll(lay);
const full = Array(skills.length).fill(steps[best]);

it("counts levels and stops at the highest", () => {
  const news: number[][] = [],
    s = practice(undefined, (i, l) => news.push([i, l]));
  expect(s.levels).toEqual([0, 0, 0, 0, 0]);
  s.grow(shooting, steps[1] / 2);
  expect(s.part(shooting)).toBeCloseTo(0.5);
  s.grow(shooting, steps[1]);
  s.grow(flying, 1e9);
  s.grow(flying, 5);
  s.grow(driving, NaN);
  s.grow(driving, -5);
  expect(news).toEqual([
    [shooting, 1],
    [flying, best],
  ]);
  expect(s.sum).toBe(1 + best);
  expect(s.part(flying)).toBe(1);
  expect(levelOf(steps[3])).toBe(3);
  expect(levelOf(steps[3] - 0.01)).toBe(2);
});
it("loads old and broken saves", () => {
  for (const saved of [undefined, null, "x", {}, [NaN, -3, "9", null], []])
    expect(practice(saved, () => {}).sum).toBe(0);
  const s = practice([1e9, 45.25], () => {});
  expect(practice(s.save(), () => {}).levels).toEqual(s.levels);
  expect(start({ skills: [40, 0, 0, 0, 100] }).skill.levels).toEqual([
    1, 0, 0, 0, 2,
  ]);
});
it("grows by running, and a trained runner is faster", () => {
  const dash = (save: object) => {
    const g = start(save);
    // Along the pavement south of the safe house.
    g.place(-88.5, 111.5);
    const { z } = g.player;
    run(g, 5, { forward: 1, run: true });
    return { g, d: z - g.player.z };
  };
  const a = dash({}),
    b = dash({ skills: full });
  expect(a.g.skill.part(stamina)).toBeGreaterThan(0.04);
  expect(b.d).toBeGreaterThan(a.d * 1.07);
  // Not out of reach of the rest of the game.
  expect(b.d).toBeLessThan(a.d * 1.16);
});
it("grows by driving, and nitro comes back sooner", () => {
  const drive = (save: object) => {
    const g = start(save);
    g.place(-95, 60);
    const c = g.make({ x: -95, z: 60, model: 0, yaw: 0 });
    g.action()!.run();
    expect(g.car).toBe(c);
    c.v.nitro = 0;
    run(g, 4, { forward: 1 });
    return { g, nitro: c.v.nitro };
  };
  const a = drive({}),
    b = drive({ skills: full });
  expect(a.g.skill.part(driving)).toBeGreaterThan(0);
  expect(b.nitro).toBeGreaterThan(a.nitro * 1.3);
});
it("learns to shoot from opponents only", () => {
  const g = start({ guns: [4], reserve: [0, 0, 0, 0, 300] });
  g.place(-20, 60);
  const shot = (role: "civil" | "crew") => {
    g.people.length = 0;
    const q = g.person(role, g.player.x, g.player.z - 6, { calm: true });
    q.hp = 1;
    g.aimAt(
      { x: g.player.x, y: 1.4, z: g.player.z },
      { x: 0, y: -0.03, z: -1 },
    );
    run(g, 0.5, { fire: true, aim: true }, () => q.state === "down");
    expect(q.state).toBe("down");
  };
  shot("civil");
  expect(g.skill.save()[shooting]).toBe(0);
  shot("crew");
  expect(g.skill.save()[shooting]).toBeGreaterThan(1);
});
it("lets a sneaky player stay unseen for longer", () => {
  const spotted = (save: object) => {
    const g = start(save);
    g.place(-20, 60);
    g.people.length = 0;
    const q = g.person("crew", -20, 48, {
      state: "post",
      tag: "t",
      yaw: Math.PI,
    });
    q.post = [{ x: -20, z: 48 }];
    let t = 0;
    run(g, 6, {}, () => (t += 1 / 60) > 5.9 || q.state !== "post");
    return t;
  };
  const a = spotted({}),
    b = spotted({ skills: full });
  expect(a).toBeLessThan(4);
  expect(b).toBeGreaterThan(a * 1.3);
  expect(skills[stealth].name).toBe("Stealth");
});
it("has a gym on the beach that everybody can reach", () => {
  const g = start({});
  g.place(-600, gym.z);
  run(g, 20, { forward: 1, yaw: Math.PI / 2 }, () => g.player.x < gym.x + 1);
  expect(Math.hypot(g.player.x - gym.x, g.player.z - gym.z)).toBeLessThan(2.6);
  expect(free(gym.x, gym.z)).toBe(true);
  run(g, 0.5);
  expect(g.action()!.label).toBe("Work out");
  g.action()!.run();
  let low = 0;
  run(g, session + 0.5, {}, () => (g.player.crouch && low++, false));
  // Squats, up and down.
  expect(low).toBeGreaterThan(100);
  expect(g.player.crouch).toBe(false);
  const once = g.skill.save()[stamina];
  expect(once).toBeGreaterThan(15);
  // A break before the next round.
  g.action()!.run();
  run(g, session + 0.5);
  expect(g.skill.save()[stamina]).toBe(once);
  run(g, rest);
  g.action()!.run();
  run(g, 1);
  // Walking away ends it.
  g.step(
    1 / 60,
    { ...idle, forward: 1 },
    { blocks: around(g.player), rain: 0 },
  );
  run(g, session);
  expect(g.skill.save()[stamina]).toBe(once);
});
it("shows the skills on the phone", () => {
  const g = start({ skills: [45, 0, 0, 0, 650] });
  g.phone.toggle();
  const main = g.planning()!;
  expect(main.length).toBeLessThanOrEqual(8);
  g.choose(main.findIndex((r) => r.name === "Skills"));
  const rows = g.planning()!;
  expect(rows[0].note).toBe("Level 1 · 25 %");
  expect(rows[4].note).toBe("Level 5 · full");
  expect(rows.at(-1)!.name).toBe("Back");
});
