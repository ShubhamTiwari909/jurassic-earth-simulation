import { it, expect } from "vitest";
import { flex, contact } from "./footing";
it("raises the ankle while preserving reach", () => {
  const a = flex(-0.27, 0.48, 0.12);
  expect(
    0.433 * Math.sin(a.hip) + 0.511 * Math.sin(a.hip + a.knee),
  ).toBeCloseTo(0.433 * Math.sin(-0.27) + 0.511 * Math.sin(0.21));
  expect(
    0.433 * Math.cos(a.hip) + 0.511 * Math.cos(a.hip + a.knee),
  ).toBeCloseTo(0.433 * Math.cos(-0.27) + 0.511 * Math.cos(0.21) - 0.12);
});
it("distinguishes uphill from downhill feet and bounds cliff offsets", () => {
  for (const s of [1, -1])
    expect(contact((x) => x * 10, 0, 0, 0, s, 0, 0, 0).rise).toBeCloseTo(
      -s * 0.14,
    );
  expect(flex(0, 0, 0).hip).toBeCloseTo(0);
});
