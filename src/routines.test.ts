import { expect, it } from "vitest";
import { Scene } from "three";
import { create } from "./city";
import { routine, approaching } from "./routines";
import { safe } from "./navigation";
it.each([100, 101, 102])(
  "keeps resident %i in walkable space through a day and reload",
  (id) => {
    const city = create(new Scene()),
      p = routine(id, 0);
    const tile = city.tile(Math.sign(p.x) * 150, Math.sign(p.z) * 150, true);
    let before = p;
    for (let t = 1; t <= 1200; t++) {
      const a = routine(id, t);
      expect(Math.hypot(before.x - a.x, before.z - a.z)).toBeLessThan(1.5);
      expect(safe("city", a.x, a.z, tile.blocks)).toBe(true);
      before = a;
    }
    expect(before).toEqual(p);
    tile.dispose();
    city.dispose();
  },
);
it("recognizes approaching cars, including reverse", () => {
  expect(approaching(0, 0, 0, 10, 1, -6)).toBe(true);
  expect(approaching(0, 0, 0, 10, 1, 6)).toBe(false);
  expect(approaching(0, 0, 0, -6, 1, 6)).toBe(true);
});
