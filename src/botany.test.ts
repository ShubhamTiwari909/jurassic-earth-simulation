import { it, expect } from "vitest";
import { palmStem, frond } from "./botany";
it("keeps the stem anchored and foliage cutouts on both sides of the rib", () => {
  const [g] = palmStem();
  g.computeBoundingBox();
  expect(g.boundingBox!.min.y).toBe(-0.5);
  expect(g.boundingBox!.max.y).toBe(0.5);
  const m = frond(),
    data = m.map!.image.data!;
  for (let y = 0; y < 256; y++) expect(data[(y * 128 + 64) * 4 + 3]).toBe(255);
  for (const x of [5, 122])
    expect(
      Array.from(
        { length: 256 },
        (_, y) => data[(y * 128 + x) * 4 + 3],
      ).includes(0),
    ).toBe(true);
});
