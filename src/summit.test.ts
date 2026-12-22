import { expect, it } from "vitest";
import { move, initial, restore, type Pose } from "./navigation";
import { caldera, height } from "./geo";
import { molten } from "./eruption";
import { soar, launch } from "./soaring";
it("can leave every degree of the crater rim without getting pinned", () => {
  for (let i = 0; i < 360; i++) {
    const a = (i * Math.PI) / 180,
      dx = Math.sin(a),
      dz = Math.cos(a),
      p = {
        ...initial(),
        x: caldera.x + caldera.lip * dx,
        z: caldera.z + caldera.lip * dz,
      };
    expect(molten(p.x, p.z, 1)).toBe(false);
    for (let n = 0; n < 200; n++) move("earth", p, 0.05 * dx, 0.05 * dz, []);
    expect(Math.hypot(p.x - caldera.x, p.z - caldera.z)).toBeCloseTo(150, 4);
  }
});
it("keeps the walking trail cool during the largest surge", () => {
  for (let x = 0; x >= caldera.x + caldera.lip; x -= 0.5)
    if (molten(x, 0, 1)) throw Error("lava at " + x);
});
it("flies over the rim and restores a high altitude save", () => {
  const p: Pose = {
    ...initial(),
    mount: "sky",
    yaw: Math.PI / 2,
    x: caldera.x + caldera.lookout,
  };
  p.air = launch(p, true);
  let highest = 0;
  for (let n = 0; n < 4900; n++) {
    soar(p, 1 / 60, 1, 0, () => false);
    if (p.air.y < height("earth", p.x, p.z)) throw Error("clipped ground");
    if (p.air.y > highest) {
      highest = p.air.y;
    }
    if (n === 3850)
      expect(restore("earth", JSON.stringify({ version: 1, p }))).toEqual(p);
  }
  expect(highest).toBeGreaterThan(1260);
  expect(p.x).toBeLessThan(caldera.x);
});
