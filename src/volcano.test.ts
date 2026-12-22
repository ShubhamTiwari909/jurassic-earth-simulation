import { it, expect } from "vitest";
import { Scene, Points, HemisphereLight } from "three";
import { height, caldera } from "./geo";
import { sky } from "./sky";
import { eruption } from "./volcano";
import { worlds, restore, initial } from "./navigation";
it("keeps the crater, rim and lookout in the same walkable terrain", () => {
  const { x, z } = caldera;
  const [a, b] = worlds.earth.places["Ember Peak"];
  const h = (s: number) => height("earth", x + s, z);
  expect(h(140)).toBe(1260);
  expect(h(140)).toBeGreaterThan(h(0) + 50);
  expect(h(140)).toBeGreaterThan(h(1700) + 40);
  expect(h(1700)).toBeGreaterThan(h(2000) + 12);
  const p = { ...initial(), x: a, z: b };
  expect(restore("earth", JSON.stringify({ version: 1, p }))).toEqual(p);
  expect(height("city", x, z)).toBe(0);
});
it("replays the plume from world time, culls at distance and releases it", () => {
  const s = new Scene(),
    v = eruption(s);
  const cloud = s.children[0].children[0] as Points;
  const frame = (t: number) => {
    v.update(t, caldera.x, caldera.z);
    return Array.from(cloud.geometry.attributes.position.array);
  };
  const a = frame(15);
  expect(frame(19)).not.toEqual(a);
  expect(frame(15)).toEqual(a);
  v.update(21, 0, 0);
  expect(cloud.parent?.visible).toBe(false);
  v.dispose();
  expect(s.children).toHaveLength(0);
});
it.each(["earth", "city"] as const)(
  "keeps %s moonlight distinctly dimmer than day with readable ambient light",
  (id) => {
    const s = new Scene(),
      env = sky(s, id);
    const light = s.children.find(
      (o) => o instanceof HemisphereLight,
    ) as HemisphereLight;
    env.update(800, 0, 0, true, true);
    const night = light.intensity;
    expect(night).toBeGreaterThan(1.3);
    env.update(120, 0, 0, true, true);
    expect(light.intensity).toBeGreaterThan(night);
    env.dispose();
  },
);
