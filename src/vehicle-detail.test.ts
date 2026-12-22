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
import * as T from "three";
it("shares mapped tread across vehicles and keeps the tire radius", () => {
  const tires = models.map((m, i) => {
    const wheel = build(i).wheels[0];
    const tire = wheel.getObjectByName("Radial") as T.Mesh<
      T.LatheGeometry,
      T.MeshStandardMaterial
    >;
    tire.geometry.computeBoundingBox();
    expect(tire.geometry.boundingBox!.max.x).toBeCloseTo(wheelRadius(i));
    expect(tire.material.map?.image.width).toBe(512);
    return tire.material.map;
  });
  expect(new Set(tires).size).toBe(1);
});
