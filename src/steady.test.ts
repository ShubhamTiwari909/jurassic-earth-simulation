import { expect, it, vi } from "vitest";
import { steady } from "./steady";
it("lets one bad frame pass and stops cleanly after a second", () => {
  const stop = vi.fn(),
    report = vi.fn();
  let bad = false,
    frames = 0;
  const loop = steady(
    () => {
      frames++;
      if (bad) throw Error("bad");
    },
    stop,
    report,
  );
  loop(0);
  bad = true;
  loop(1);
  bad = false;
  loop(2);
  expect(stop).not.toHaveBeenCalled();
  expect(report).toHaveBeenCalledTimes(1);
  bad = true;
  for (let i = 0; i < 5; i++) loop(i);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenCalledTimes(2);
  // The loop goes on, so that a resumed game can recover.
  bad = false;
  loop(9);
  expect(frames).toBe(9);
});
