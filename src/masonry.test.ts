import { it, expect } from "vitest";
import { ashlar, pier, valance } from "./masonry";
it("keeps the carved faces and hems in the original clearance envelope", () => {
  for (const g of [pier(), valance()[0]]) {
    g.computeBoundingBox();
    expect(g.boundingBox!.min.toArray()).toEqual([-0.5, -0.5, -0.5]);
    expect(g.boundingBox!.max.toArray()).toEqual([0.5, 0.5, 0.5]);
  }
});
it("releases the shared stone map with the district", () => {
  const m = ashlar();
  let disposed = false;
  m.map!.addEventListener("dispose", () => (disposed = true));
  expect(m.bumpMap).toBe(m.map);
  m.dispose();
  expect(disposed).toBe(true);
});
