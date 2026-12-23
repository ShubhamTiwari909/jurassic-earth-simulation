import { expect, it } from "vitest";
import {
  Bag,
  Bricks,
  Dance,
  Dash,
  Gallery,
  Press,
  Snake,
  Sprint,
  Swarm,
  chart,
  lanes,
  pick,
  type Game,
  type Key,
} from "./pastimes";

const dt = 1 / 60;
function dice(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const none = new Set<Key>();
// Canvas calls that check for numbers a browser would refuse.
const pen = new Proxy({} as Record<string, unknown>, {
  get:
    (_, name) =>
    (...all: unknown[]) => {
      for (const n of all)
        if (typeof n === "number" && !Number.isFinite(n))
          throw Error(String(name) + " got " + n);
    },
  set: () => true,
}) as unknown as CanvasRenderingContext2D;
function run(g: Game, seconds: number, play: (t: number) => Set<Key> | void) {
  for (let t = 0; t < seconds && !g.over; t += dt) {
    const held = play(t) ?? none;
    g.step(dt, held);
    g.draw(pen);
    g.events.length = 0;
  }
}

it("rewards ten good repetitions and stops after three misses", () => {
  const g = new Press(dice(3));
  run(g, 90, () => {
    const p = g as unknown as { middle: number };
    if (Math.abs(g.marker - p.middle) < 0.03) g.press("go");
  });
  expect(g.reps).toBe(10);
  expect(g.over).toBe(true);
  expect(g.score).toBeGreaterThan(100);
  const bad = new Press(dice(3));
  for (let i = 0; i < 3; i++) bad.press("go");
  expect(bad.over).toBe(true);
  expect(bad.score).toBe(0);
});
it("lets a steady runner stay in the zone", () => {
  const g = new Sprint();
  let foot: Key = "left";
  run(g, 60, () => {
    if (g.pace < g.band) {
      g.press(foot);
      foot = foot === "left" ? "right" : "left";
    }
  });
  expect(g.over).toBe(true);
  expect(g.score).toBeGreaterThan(80);
  const lazy = new Sprint();
  run(lazy, 60, () => {});
  expect(lazy.score).toBeLessThan(15);
});
it("counts punches on the lit side only", () => {
  const g = new Bag(dice(5));
  let next = 0.5;
  run(g, 60, (t) => {
    if (t > next) {
      g.press(g.want);
      next = t + 0.45;
    }
  });
  expect(g.score).toBeGreaterThan(400);
  const wrong = new Bag(dice(5));
  wrong.press(lanes.find((k) => k !== wrong.want)!);
  expect(wrong.score).toBe(0);
});
it("dances a whole song on the beat", () => {
  for (let seed = 1; seed < 20; seed++) {
    const notes = chart(dice(seed));
    expect(notes.length).toBeGreaterThan(60);
    notes.forEach((n, i) => {
      if (i) expect(n.beat).toBeGreaterThan(notes[i - 1].beat);
    });
  }
  const g = new Dance(dice(8));
  run(g, 90, () => {
    const n = g.notes.find((q) => q.hit === undefined && q.beat <= g.beat);
    if (n) g.press(lanes[n.lane]);
  });
  expect(g.over).toBe(true);
  expect(g.grade).toBe(1);
  const still = new Dance(dice(8));
  run(still, 90, () => {});
  expect(still.grade).toBe(0);
  expect(still.over).toBe(true);
});
it("plays the three cabinets to an end", () => {
  const random = dice(12);
  const swarm = new Swarm(random);
  run(swarm, 400, (t) => {
    const f = swarm.foes[0];
    const keys = new Set<Key>(["go"]);
    if (f) keys.add(f.x > swarm.x ? "right" : "left");
    return t < 200 ? keys : none;
  });
  expect(swarm.score).toBeGreaterThan(320);
  expect(swarm.over).toBe(true);
  const bricks = new Bricks(random);
  let level = 1;
  run(bricks, 400, (t) => {
    if (bricks.waiting) bricks.press("go");
    level = Math.max(level, bricks.level);
    const off = bricks.ball.x - bricks.x + 12 * Math.sin(t);
    if (t > 300) return none;
    return new Set<Key>(off > 6 ? ["right"] : off < -6 ? ["left"] : []);
  });
  expect(level).toBeGreaterThan(1);
  expect(bricks.over).toBe(true);
  const snake = new Snake(random);
  run(snake, 200, () => {
    const [a] = snake.body,
      b = snake.food;
    if (a.x !== b.x) snake.press(a.x < b.x ? "right" : "left");
    else if (a.y !== b.y) snake.press(a.y < b.y ? "down" : "up");
  });
  expect(snake.score).toBeGreaterThan(50);
  expect(snake.over).toBe(true);
});
it("ends the trolley dash at the till or at closing time", () => {
  const list = [
    { name: "tea", u: 5, v: 0 },
    { name: "milk", u: -5, v: 0 },
  ];
  const d = new Dash(list, { u: 0, v: 6 });
  expect(d.step(dt, 0, 6)).toBeUndefined();
  expect(d.over).toBe(false);
  expect(d.step(dt, 5, 1)).toBe("tea");
  expect(d.step(dt, -5, 1)).toBe("milk");
  d.step(dt, 0, 5);
  expect(d.won).toBe(true);
  expect(d.score).toBeGreaterThan(400);
  const late = new Dash(list, { u: 0, v: 6 });
  for (let i = 0; i < 71 * 60; i++) late.step(dt, 0, 0);
  expect(late.over && !late.won).toBe(true);
  expect(new Set(pick(list, 9)).size).toBe(2);
});
it("scores the middle of a target higher than its edge", () => {
  const g = new Gallery(dice(7));
  while (!g.boards.length) g.step(dt);
  for (let i = 0; i < 20; i++) g.step(dt);
  const b = g.boards[0],
    from = { u: g.where(b), v: 2, y: 1.68 };
  const at = (up: number) =>
    g.shoot(from, { u: 0, v: -1, y: (b.y + up - 1.68) / (2 - b.v) });
  expect(at(0)?.points).toBe(10);
  expect(at(b.r * 0.9)?.points).toBe(4);
  expect(at(b.r * 1.1)).toBeUndefined();
  // Never behind the shooter.
  expect(g.shoot(from, { u: 0, v: 1, y: 0 })).toBeUndefined();
  // Eight pellets in one board are one hit.
  expect(g.count(Array.from({ length: 8 }, () => at(0)!))).toBe(1);
  expect(g.hits).toBe(1);
  expect(at(0)).toBeUndefined();
  for (let i = 0; i < 40 * 60; i++) g.step(dt);
  expect(g.over).toBe(true);
});
it("always leaves room for all boards of a round", () => {
  for (let seed = 1; seed < 30; seed++) {
    const g = new Gallery(dice(seed));
    let most = 0;
    while (!g.over) {
      g.step(dt);
      most = Math.max(most, g.boards.length);
      for (const b of g.boards) expect(Math.abs(g.where(b))).toBeLessThan(10.3);
    }
    expect(most).toBeLessThanOrEqual(6);
    expect(most).toBeGreaterThan(2);
  }
});
