import { expect, it } from "vitest";
import { build } from "./vehicles";
import { models, wheelRadius } from "./driving";
it.each(models.map((_, i) => i))(
  "keeps axle spacing, near detail and brake cues on pooled model %i",
  (i) => {
    const rig = build(i);
    expect(
      rig.wheels.at(-1)!.position.z - rig.wheels[0].position.z,
    ).toBeCloseTo(models[i].base);
    expect(rig.wheels[0].position.y).toBeCloseTo(wheelRadius(i) + 0.006);
    if (!rig.rider) expect(rig.wheels[0].parent).toBe(rig.root);
    rig.detail(40, true);
    expect(rig.cabin.visible).toBe(false);
    expect(rig.stop.visible).toBe(true);
    rig.detail(2, false);
    expect(rig.cabin.visible).toBe(true);
    expect(rig.stop.visible).toBe(false);
  },
);
