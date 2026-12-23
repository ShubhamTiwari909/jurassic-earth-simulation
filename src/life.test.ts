import { expect, it } from "vitest";
import {
  appearance,
  fresh,
  lockers,
  note,
  owns,
  racks,
  restoreLife,
  ticket,
  train,
  wardrobe,
} from "./life";
import { weapons } from "./outbreak";

it("keeps a bought look, and only wears what was bought", () => {
  const l = fresh();
  l.owned.push(ticket("jacket", 2));
  l.wear.jacket = 2;
  l.wear.boots = 3;
  const back = restoreLife(JSON.stringify({ ...l, version: 1 }));
  expect(back.wear.jacket).toBe(2);
  expect(back.wear.boots).toBe(0);
  expect(appearance(back).jacket).toBe(wardrobe.jacket[2].color);
});
it("survives damaged saves", () => {
  for (const raw of [
    null,
    "",
    "[]",
    "{",
    '{"version":1,"wear":7,"owned":{},"best":null,"arms":9}',
    '{"version":1,"wear":{"jacket":-1,"cut":2.5},"best":{"dance":-4,"range":1e99}}',
  ])
    expect(restoreLife(raw)).toEqual(fresh());
});
it("offers something free in every rack and at the range", () => {
  for (const r of racks) expect(owns(fresh(), r, 0)).toBe(true);
  expect(lockers.some((g) => owns(fresh(), "gun", g.gun))).toBe(true);
  for (const { gun } of lockers)
    expect(weapons[gun].pellets).toBeGreaterThan(0);
  expect(owns(fresh(), "hat", 99)).toBe(false);
});
it("trains towards a limit and remembers the best score", () => {
  const l = fresh();
  for (let i = 0; i < 60; i++) train(l, "arms", 1);
  expect(l.arms).toBe(1);
  train(l, "chest", -3);
  expect(l.chest).toBe(0);
  expect(note(l, "range", 90)).toBe(true);
  expect(note(l, "range", 80)).toBe(false);
  expect(l.best.range).toBe(90);
});
