import { expect, test } from "vitest";
import {
  coats,
  glows,
  Hydraulics,
  price,
  restoreKits,
  stockKit,
  tunable,
} from "./tuning";

test("kits survive a reload and nonsense does not", () => {
  const kits = { 0: { ...stockKit(), coat: 3, hop: true, owned: ["c3"] } };
  const back = restoreKits(JSON.stringify({ version: 1, kits }), 9);
  expect(back).toEqual(kits);
  expect(price(back[0], "c", 3)).toBe(0);
  expect(price(back[0], "g", 1)).toBe(glows[1].price);
  for (const bad of [
    null,
    "{",
    '{"version":1,"kits":{"0":null}}',
    '{"version":1,"kits":{"4":{"coat":1,"glow":0,"owned":[]}}}',
    '{"version":1,"kits":{"0":{"coat":99,"glow":0}}}',
    '{"version":1,"kits":{"44":{"coat":1,"glow":0}}}',
  ])
    expect(restoreKits(bad, 9)).toEqual({});
  expect(tunable(undefined)).toBe(false);
  // Shelf tickets have one digit.
  expect(Math.max(coats.length, glows.length)).toBeLessThanOrEqual(10);
});
test("a push lifts one end and settles again", () => {
  const h = new Hydraulics();
  expect(h.push("up")).toBe(true);
  for (let i = 0; i < 12; i++) h.step(1 / 60);
  const pose = h.pose(2.7, 1.6);
  expect(pose.pitch).toBeGreaterThan(0.05);
  expect(pose.roll).toBe(0);
  expect(h.push("up")).toBe(false);
  // The back is still on the ground and can be pushed.
  expect(h.push("down")).toBe(true);
  for (let i = 0; i < 180; i++) h.step(1 / 60);
  expect(h.moving).toBe(false);
  expect(h.pose(2.7, 1.6)).toEqual({ y: 0, pitch: 0, roll: 0 });
});
test("hops in time with the landing go higher, up to a limit", () => {
  const h = new Hydraulics(),
    tops: number[] = [];
  h.push("all");
  let falling = false,
    top = 0;
  for (let i = 0; i < 900; i++) {
    const before = h.lift;
    h.step(1 / 60);
    top = Math.max(top, h.lift);
    if (h.lift < before) falling = true;
    if (falling && h.lift < 0.05) {
      if (h.push("all")) {
        tops.push(top);
        top = 0;
        falling = false;
      }
    }
  }
  expect(tops.length).toBeGreaterThan(8);
  expect(tops[5]).toBeGreaterThan(tops[0] * 1.6);
  expect(Math.max(...tops)).toBeLessThan(1);
});
