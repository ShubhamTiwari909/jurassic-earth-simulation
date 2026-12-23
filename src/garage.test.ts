import * as T from "three";
import { expect, it } from "vitest";
import { bays, firstLaterBay, garages, home, models } from "./driving";
import { revs } from "./powertrain";
import { racers } from "./race-view";
import { build } from "./vehicles";

const all = models.map((_, i) => i);
it.each(all)("model %i is a closed, sane shape of the right size", (i) => {
  const { root, body } = build(i);
  root.updateMatrixWorld(true);
  const size = new T.Box3().setFromObject(body);
  // The body stays inside the contact box, mirrors and bumpers aside.
  expect(size.max.z - size.min.z).toBeGreaterThan(models[i].d * 0.9);
  expect(size.max.z - size.min.z).toBeLessThan(models[i].d + 1.5);
  expect(size.max.x - size.min.x).toBeLessThan(models[i].w + 0.6);
  expect(size.min.y).toBeGreaterThan(i === 2 || i === 3 ? 0 : 0.03);
  let triangles = 0;
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const { position, normal } = o.geometry.attributes;
    for (const v of [...position.array, ...normal.array])
      if (!Number.isFinite(v)) throw new Error("bad vertex in " + i);
    triangles += (o.geometry.index?.count ?? position.count) / 3;
  });
  expect(triangles).toBeLessThan(25000);
});
it("shares shapes between cars of one model but keeps their lamps apart", () => {
  const a = build(8),
    b = build(8);
  const shape = (rig: typeof a) => (rig.stop as T.Mesh).geometry;
  expect(shape(a)).toBe(shape(b));
  a.detail(5, true);
  expect([a.stop.visible, b.stop.visible]).toEqual([true, false]);
  a.indicators[0].visible = true;
  expect(b.indicators[0].visible).toBe(false);
  expect(a.indicators.map((m) => m.parent)).toEqual([
    a.stop.parent,
    a.stop.parent,
  ]);
  expect(a.beacons).toHaveLength(2);
  expect(all.filter((i) => build(i).beacons.length)).toEqual([8]);
  expect(shape(build(0, 0x112233))).not.toBe(shape(build(0)));
});
it("gives every engine a finite note that climbs with speed", () => {
  const v = { speed: 0, load: 0, skid: 0, boosting: false };
  for (const model of all) {
    const idle = revs({ model, v }).hz,
      fast = revs({ model, v: { ...v, speed: 30, load: 1 } }).hz;
    expect(idle).toBeGreaterThan(5);
    expect(fast).toBeGreaterThan(idle);
  }
});
it("adds the later cars without moving old bays or race choices", () => {
  expect(racers.slice(0, 4)).toEqual([0, 1, 2, 3]);
  expect(racers).toEqual([0, 1, 2, 3, 5, 6, 7, 8]);
  for (let i = 0; i < 4; i++) expect(bays[i]).toMatchObject(home(i));
  expect(bays.slice(firstLaterBay).map((b) => b.model)).toEqual([5, 6, 7, 8]);
  expect(Object.keys(garages)).toEqual(racers.map((i) => models[i].name));
});
