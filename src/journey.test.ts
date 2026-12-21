import { it, expect } from "vitest";
import { moveDeck, transitAction, validDeck } from "./journey";
import { initial, restore, type Pose } from "./navigation";
it("walks the platform, boards with doors open and reaches the opposite lift", () => {
  const p: Pose = { ...initial(), z: -89, time: 30 };
  const act = () => transitAction(p)!.run();
  act();
  expect(p.deck).toBe(0);
  moveDeck(p, 0, -30, 0);
  expect(p.z).toBeCloseTo(-97.7);
  expect(transitAction(p)!.label).toMatch(/Wait/);
  act();
  expect(transitAction(p)!.label).toMatch(/Board/);
  act();
  expect(p.deck).toBe("train");
  for (let i = 0; i < 86 * 60; i++) {
    p.time += 1 / 60;
    moveDeck(p, 0, 0, 1 / 60);
    if (i % 60 === 0) {
      expect(validDeck(p)).toBe(true);
      expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
    }
  }
  expect(transitAction(p)!.label).toMatch(/Exit at North/);
  act();
  expect(p.deck).toBe(1);
  moveDeck(p, -20, 0, 0);
  act();
  expect(p.deck).toBeUndefined();
  expect(p.z).toBe(-611);
});
it("rejects forged platform locations and invalid train saves", () => {
  for (const deck of [0, 1, "train", 12])
    expect(
      restore(
        "city",
        JSON.stringify({ version: 1, p: { ...initial(), x: 222, deck } }),
      ),
    ).toEqual(initial());
});
