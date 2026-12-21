import { it, expect } from "vitest";
import {
  altitude,
  carZ,
  lookoutAction,
  moveLookout,
  roof,
  towerX,
  towerZ,
} from "./lookout";
import { initial, restore, type Pose } from "./navigation";
it("resumes mid-ascent, confines the roof walk and returns to the street", () => {
  const p: Pose = { ...initial(), x: towerX, z: carZ - 3 };
  const saved = (p: Pose) => restore("city", JSON.stringify({ version: 1, p }));
  lookoutAction(p)!.run();
  moveLookout(p, 5.5, 0, 0, false);
  expect(altitude(p.express)).toBe(roof / 2);
  expect(saved(p)).toEqual(p);
  expect(lookoutAction(p)).toBeUndefined();
  moveLookout(p, 5.5, 0, 0, false);
  expect(altitude(p.express)).toBe(roof);
  moveLookout(p, 1, 200, 200, false);
  expect(p.x - towerX).toBeCloseTo(13.45);
  expect(p.z - towerZ).toBeCloseTo(13.45);
  expect(lookoutAction(p)).toBeUndefined();
  expect(saved({ ...p, x: 0 })).toEqual(initial());
  moveLookout(p, 1, towerX - p.x, carZ - p.z, false);
  lookoutAction(p)!.run();
  moveLookout(p, 11, 0, 0, false);
  expect(p.express).toBeUndefined();
  expect(p.z).toBe(carZ - 3);
});
