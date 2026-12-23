import { expect, it } from "vitest";
import { doorman, most } from "./survival-audio";
import { outbreak } from "./outbreak";
import { quay } from "./shore";

it("lets a crowd shout one after another", () => {
  const allowed = doorman();
  // Sixty zombies notice the player in the same second.
  let n = 0;
  for (let i = 0; i < 60; i++) if (allowed("notice", i / 60, 0, true)) n++;
  expect(n).toBeGreaterThan(4);
  expect(n).toBeLessThan(9);
});
it("keeps room for the player's own sounds", () => {
  const allowed = doorman();
  expect(allowed("growl", 1, most.crowd, true)).toBe(false);
  expect(allowed("shot", 1, most.crowd)).toBe(true);
  expect(allowed("blast", 2, most.all)).toBe(false);
});
it("starts again when the clock of a new output begins at zero", () => {
  const allowed = doorman();
  expect(allowed("notice", 50, 0, true)).toBe(true);
  expect(allowed("notice", 0.01, 0, true)).toBe(true);
});
it("splashes only for falls close by", () => {
  const heard: [string, number][] = [],
    g = outbreak(
      () => 0.5,
      (event, near) => heard.push([event, near]),
    );
  Object.assign(g.player, { x: quay + 50, z: 0, y: 6.2 });
  // One falls beside the bridge and one a long way down the river.
  const fall = (z: number) =>
    Object.assign({ kind: 0, hp: 80 }, { x: quay + 50, z, y: 2, vy: -1 });
  g.enemies.splice(0, g.enemies.length, fall(12), fall(120));
  for (let i = 0; i < 60 * 2; i++) g.step(1 / 60, 0, 0, false, 0, 0);
  const falls = heard.filter(([event]) => event === "plunge");
  expect(falls).toHaveLength(1);
  expect(falls[0][1]).toBeCloseTo(0.68, 1);
  // The full splash belongs to the player, who stayed dry.
  expect(heard.some(([event]) => event === "splash")).toBe(false);
});
