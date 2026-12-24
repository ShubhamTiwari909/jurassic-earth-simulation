import { expect, it } from "vitest";
import { Held } from "./held";

it("keeps a tap until a frame has seen it", () => {
  const keys = new Held();
  keys.add("KeyF");
  keys.delete("KeyF");
  expect(keys.has("KeyF")).toBe(true);
  keys.seen();
  expect(keys.has("KeyF")).toBe(false);
  // A long press ends at once.
  keys.add("KeyW");
  keys.seen();
  expect(keys.has("KeyW")).toBe(true);
  keys.add("KeyW");
  keys.delete("KeyW");
  expect(keys.has("KeyW")).toBe(false);
  // Pressed again within the same frame.
  keys.add("KeyF");
  keys.delete("KeyF");
  keys.add("KeyF");
  keys.seen();
  expect(keys.has("KeyF")).toBe(true);
  keys.clear();
  expect(keys.size).toBe(0);
});
