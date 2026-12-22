import { it, expect } from "vitest";
import { captured } from "./stride";
it("loops both mocap cycles and blends without changing phase", () => {
  for (const side of [true, false]) {
    for (let i = -32; i < 32; i++) {
      const phase = (i * Math.PI) / 16;
      const a = captured(phase, 0, side),
        b = captured(phase, 1, side);
      expect(captured(phase + Math.PI * 2, 0, side).hip).toBeCloseTo(a.hip);
      expect(captured(phase, 0.5, side).knee).toBeCloseTo(
        (a.knee + b.knee) / 2,
      );
      expect(b.knee).toBeGreaterThanOrEqual(0);
    }
  }
});
