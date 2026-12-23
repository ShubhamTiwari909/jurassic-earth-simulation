import { expect, test } from "vitest";
import {
  bikePark,
  Bmx,
  exit,
  hoops,
  Jetpack,
  landing,
  ramps,
  rise,
  Skydive,
  target,
  type Ride,
} from "./sports";
const dt = 1 / 60,
  { x, z } = bikePark,
  east = -Math.PI / 2,
  bricks = ramps.map(({ x, z, w, d, h }) => ({ x, z, w, d, h }));
// Ride until the first trick, crash or time limit.
function ride(b: Bmx, hands: (b: Bmx) => [number, number], seconds = 12) {
  let best: Ride = {};
  for (let t = 0; t < seconds; t += dt) {
    const news = b.step(dt, ...hands(b), bricks);
    if (news.bail || news.trick) return news;
    if (news.bump) best = news;
  }
  return best;
}
test("the ramps meet their decks and stay on the square", () => {
  expect(rise(x - 23, z)).toBeCloseTo(1.9);
  expect(rise(x - 21.95, z)).toBeGreaterThan(1.85);
  expect(rise(x - 17.65, z)).toBeLessThan(0.05);
  expect(rise(x, z - 6)).toBe(0);
  expect(rise(x, z + 6)).toBeCloseTo(1.2);
  for (const r of ramps) {
    expect(Math.abs(r.x - x) + r.w / 2).toBeLessThanOrEqual(25.01);
    expect(Math.abs(r.z - z) + r.d / 2).toBeLessThanOrEqual(11.01);
  }
});
test("pedal, steer, brake and stop at a wall", () => {
  const b = new Bmx(0, 200, 0);
  for (let i = 0; i < 300; i++) b.step(dt, 1, 0, []);
  expect(b.speed).toBeGreaterThan(8);
  expect(b.z).toBeLessThan(180);
  for (let i = 0; i < 60; i++) b.step(dt, 1, 1, []);
  expect(b.heading).toBeLessThan(-0.8);
  for (let i = 0; i < 120; i++) b.step(dt, -1, 0, []);
  expect(b.speed).toBeLessThan(0);
  const slow = new Bmx(0, 0, 0);
  const wall = [{ x: 0, z: -5, w: 10, d: 1, h: 4 }];
  for (let i = 0; i < 90; i++) slow.step(dt, 0.6, 0, wall);
  for (let i = 0; i < 400; i++) slow.step(dt, 0.4, 0, wall);
  expect(slow.z).toBeGreaterThan(-4.2);
  // At full speed the rider goes over the bars.
  const fast = new Bmx(0, 40, 0);
  let bail = false;
  for (let i = 0; i < 600 && !bail; i++)
    bail = !!fast.step(dt, 1, 0, wall).bail;
  expect(bail).toBe(true);
});
test("clear the gap from the starting deck in both directions", () => {
  for (const s of [1, -1]) {
    const b = new Bmx(x - s * 23, z - 6, s * east, 1.9);
    const news = ride(b, () => [1, 0]);
    expect(news.trick?.name).toBe("Big air");
    // Down on the far ramp or beyond it, never in the gap.
    expect((b.x - x) * s).toBeGreaterThan(2.6);
    expect(b.speed).toBeGreaterThan(5);
  }
});
test("flips and spins score when they are finished", () => {
  const go = (hands: (b: Bmx) => [number, number]) =>
    ride(new Bmx(x - 23, z - 6, east, 1.9), hands);
  const flip = go((b) => (b.air ? [b.flip < 5.2 ? -1 : 0, 0] : [1, 0]));
  expect(flip.trick?.name).toBe("Backflip");
  const spin = go((b) => (b.air ? [0, b.spin > -5.3 ? 1 : 0] : [1, 0]));
  expect(spin.trick?.name).toBe("360");
  expect(flip.trick!.points).toBeGreaterThan(spin.trick!.points);
  expect(go((b) => (b.air ? [b.flip < 3 ? -1 : -0.001, 0] : [1, 0])).bail).toBe(
    true,
  );
});
test("a hop clears a kerb and a bike rolls over the table without a crash", () => {
  const b = new Bmx(x - 23, z + 6, east, 1.9);
  for (let i = 0; i < 480; i++)
    expect(b.step(dt, b.speed < 4 ? 1 : 0, 0, bricks).bail).toBeUndefined();
  expect(b.x).toBeGreaterThan(x + 8);
  const h = new Bmx(0, 200, 0);
  for (let i = 0; i < 60; i++) h.step(dt, 1, 0, []);
  expect(h.hop()).toBe(true);
  expect(h.hop()).toBe(false);
  let top = 0;
  for (let i = 0; i < 90; i++) {
    h.step(dt, 0, 0, []);
    top = Math.max(top, h.y);
  }
  expect(top).toBeGreaterThan(0.7);
  expect(h.flying).toBe(false);
});
test("the jetpack rises, sinks gently, stops at walls and lands", () => {
  const p = { x: 0, z: 0, yaw: 0 },
    wall = [{ x: 0, z: -30, w: 60, d: 4, h: 60 }],
    j = new Jetpack(0);
  for (let i = 0; i < 300; i++) j.step(dt, p, 0, 0, 1, wall);
  expect(j.y).toBeGreaterThan(35);
  for (let i = 0; i < 60; i++) j.step(dt, p, 0, 0, 0, wall);
  const y = j.y;
  for (let i = 0; i < 120; i++) j.step(dt, p, 0, 0, 0, wall);
  // Without thrust it comes down gently.
  expect(y - j.y).toBeGreaterThan(3);
  expect(y - j.y).toBeLessThan(6);
  for (let i = 0; i < 300; i++) j.step(dt, p, 1, 0, 0, wall);
  expect(p.z).toBeCloseTo(-27.55, 1);
  let state = "flying";
  for (let i = 0; i < 900 && state === "flying"; i++)
    state = j.step(dt, p, 0, 0, -1, wall);
  expect(state).toBe("landed");
  for (let i = 0; i < 4000; i++) j.step(dt, p, 0, 0, 1, []);
  expect(j.y).toBeLessThan(321);
});
test("a skydiver can take every ring and reach the target", () => {
  const p = { x: exit.x, z: exit.z },
    d = new Skydive(0);
  let state = "",
    opened = 0,
    hard = 0;
  for (let t = 0; t < 200 && state !== "landed"; t += dt) {
    const goal = d.canopy === undefined ? (hoops[d.next] ?? target) : target,
      way = Math.atan2(p.x - goal.x, p.z - goal.z),
      off = Math.atan2(Math.sin(way - d.heading), Math.cos(way - d.heading)),
      far = Math.hypot(goal.x - p.x, goal.z - p.z);
    // Spiral down when too high, brake for the landing.
    const high = d.canopy !== undefined && far < 14 && d.clear > 30,
      brake =
        d.canopy === undefined ? (far < 6 ? -1 : 0) : d.clear < 5 ? -1 : 0;
    state = d.step(dt, p, brake, high ? 1 : -off * 2.5, []);
    if (state === "opened") opened = d.clear;
    hard = d.vy;
    expect(state).not.toBe("crashed");
  }
  expect(d.passed).toBeGreaterThanOrEqual(4);
  expect(opened).toBeGreaterThan(100);
  expect(hard).toBeGreaterThan(-4);
  expect(landing(p, d.passed).off).toBeLessThan(40);
  expect(landing(target, 5).pay).toBe(110);
});
