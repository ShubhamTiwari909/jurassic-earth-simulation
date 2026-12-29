import { expect, it } from "vitest";
import { doors, note } from "./front";
import { eased } from "./gamepad";
import { modeOf } from "./modes";

const store = (data: Record<string, string>) => ({
  length: Object.keys(data).length,
  key: (i: number) => Object.keys(data)[i] ?? null,
  getItem: (k: string) => data[k] ?? null,
});
it("has a door for both worlds and every mode", () => {
  expect(doors).toHaveLength(7);
  for (const { key } of doors.slice(2))
    expect(modeOf("?world=" + key)).toBe(key);
});
it("tells players where they left off", () => {
  const s = store({
    "wb-run": '{"player":{"wave":4}}',
    "wb-hunt": "broken",
    "wb-best-wb-race-garden-0-place-Easy": "1",
    "wb-best-wb-race-garden-0-place-Hard": "3",
    "wb-best-wb-knock-garden-Easy": "1",
    "wb-best-wb-race-garden-0-drift": "1",
    "wb-best-escape-0": "93.4",
    "wb-best-escape-1": "88",
    "wb-heat": '{"done":3}',
  });
  expect(doors.map(({ key }) => note(key, s))).toEqual([
    "",
    "",
    "Continue wave 4",
    "Won 2 events",
    "Best 88.0 s",
    "",
    "Jobs 3 of 20",
  ]);
  expect(doors.map(({ key }) => note(key, store({}))).join("")).toBe("");
});
it("ignores a resting stick and reaches full speed before the rim", () => {
  expect(eased(0.1, -0.1)).toEqual([0, 0]);
  expect(eased(0, 0.97)[1]).toBeCloseTo(1);
  const [x, y] = eased(1, 1);
  expect(Math.hypot(x, y)).toBeCloseTo(1);
  expect(eased(0.5, 0)[0]).toBeLessThan(0.5);
});
