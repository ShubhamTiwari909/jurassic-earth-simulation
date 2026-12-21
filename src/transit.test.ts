import { expect, it } from "vitest";
import { Scene, InstancedMesh } from "three";
import { schedule, create } from "./transit";
it("opens doors only during stops and repeats the train loop", () => {
  expect(schedule(0)).toEqual(schedule(172));
  expect(schedule(3).open).toBe(1);
  expect(schedule(89).segment).toBe(1);
  for (let t = 0; t < 172; t += 0.5) {
    if (schedule(t).open > 0) expect(schedule(t).d).toBe(schedule(t + 0.5).d);
  }
});
it("keeps instances bounded and clears the transit scene", () => {
  const scene = new Scene();
  const transit = create(scene);
  for (let t = 0; t < 172; t += 4) {
    transit.update(t, t < 86 ? 0 : 500, t < 86 ? -100 : -600);
    scene.traverse((o) => {
      if (o instanceof InstancedMesh)
        expect(o.count).toBeLessThanOrEqual(o.instanceMatrix.count);
    });
  }
  transit.dispose();
  expect(scene.children).toHaveLength(0);
});
