import { expect, it } from "vitest";
import { Scene, InstancedMesh } from "three";
import { schedule, create, walker, pedestrians } from "./transit";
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
it("preserves spacing and smooth turns on all three walking circuits", () => {
  let minGap = Infinity,
    maxStep = 0;
  for (let t = 0; t < 172; t += 0.2) {
    const crowd = Array.from({ length: 18 }, (_, i) => walker(i, t, 0, -89));
    crowd.forEach((p, i) => {
      const next = walker(i, t + 0.2, 0, -89);
      maxStep = Math.max(maxStep, Math.hypot(next.x - p.x, next.z - p.z));
      for (let j = 0; j < i; j++)
        minGap = Math.min(
          minGap,
          Math.hypot(p.x - crowd[j].x, p.z - crowd[j].z),
        );
    });
  }
  expect(minGap).toBeGreaterThan(1.5);
  expect(maxStep).toBeLessThan(0.36);
  const initial = walker(0, 0, 0, 0);
  const diverted = walker(0, 0, initial.x, initial.z);
  expect(
    Math.hypot(initial.x - diverted.x, initial.z - diverted.z),
  ).toBeGreaterThan(1);
});
it("keeps each passenger on a single path through queue changes", () => {
  let previous = pedestrians(0, 0, 0, 1000);
  for (let i = 1; i <= 1720; i++) {
    const crowd = pedestrians(i / 10, 0, 0, 1000);
    if (new Set(crowd.map((a) => a.id)).size !== crowd.length)
      throw Error("Duplicate passenger");
    for (const a of crowd) {
      const last = previous.find((b) => b.id === a.id);
      if (last && Math.hypot(last.x - a.x, last.z - a.z) > 0.15)
        throw Error("Passenger jumped at " + i);
    }
    previous = crowd;
  }
  expect(previous.length).toBeGreaterThan(18);
});
import { expression } from "./street-life";
it("takes turns gesturing, glances at a passerby and shields from rain", () => {
  const people = pedestrians(0, 4, -6, 4)
    .filter((p) => p.id >= 90)
    .map((p) => ({ ...p, y: 0 }));
  expect(people).toHaveLength(2);
  const pose = (i: number, t: number, rain = 0) =>
    expression(people[i], t, 4.7, -6.6, rain);
  const difference = (t: number) => pose(0, t).gesture - pose(1, t).gesture;
  expect(difference(0) * difference(Math.PI / 1.36)).toBeLessThan(0);
  expect(Math.abs(pose(0, 0).look)).toBeGreaterThan(0.2);
  expect(pose(0, 0, 1).gesture).toBeGreaterThan(0.8);
});
