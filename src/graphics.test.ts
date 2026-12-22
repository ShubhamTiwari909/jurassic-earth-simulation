import { expect, test } from "vitest";
import * as T from "three";
import { patched, distantShadow } from "./shade";
import { nightLights } from "./night";
import { skinMaterial } from "./hide";
import { fuse } from "./fuse";
import { create } from "./city";
import { sunClock } from "./outbreak";

test("the light loop still matches this version of Three.js", () => {
  // A silent mismatch would drop the distant shadows.
  expect(patched).toBe(true);
  expect(T.ShaderChunk.lights_fragment_begin).toContain("wide.shadowMapSize");
});
test("the distant shadow adds no light of its own", () => {
  const far = distantShadow(new T.Scene());
  expect(far.light.color.getHex()).toBe(0);
  expect(far.light.castShadow).toBe(true);
  far.dispose();
});
test("lamps shine after dark, nearest first, and leave with the scene", () => {
  const scene = new T.Scene(),
    before = scene.children.length,
    night = nightLights(scene);
  const lamps = Array.from({ length: 12 }, (_, i) => ({
    x: i * 10,
    y: 4,
    z: 0,
  }));
  const car = [{ x: 0, z: 0, yaw: 0, d: 4 }];
  const lit = () =>
    scene.children.filter(
      (o) => o instanceof T.PointLight && o.visible && o.intensity > 0,
    );
  night.update(0, 0, 0, lamps, car, false);
  expect(lit()).toHaveLength(0);
  night.update(1, 0, 0, lamps, car, false);
  expect(lit().map((o) => o.position.x)).toEqual([0, 10, 20, 30, 40, 50]);
  const spot = scene.children.find(
    (o) => o instanceof T.SpotLight && o.intensity > 0,
  ) as T.SpotLight;
  // North is negative z, and yaw zero faces north.
  expect(spot.position.z).toBeLessThan(0);
  expect(spot.target.position.z).toBeLessThan(spot.position.z);
  night.update(1, 0, 0, lamps, car, true);
  expect(lit()).toHaveLength(0);
  const pools = scene.children.filter((o) => o instanceof T.InstancedMesh);
  expect(pools.map((o) => o.visible)).toEqual([true, true]);
  night.dispose();
  expect(scene.children).toHaveLength(before);
});
test("every near street tile has lamps outside the roadway", () => {
  const scene = new T.Scene(),
    world = create(scene);
  for (const [x, z] of [
    [150, 50],
    [250, -350],
    [-1250, 850],
  ]) {
    const tile = world.tile(x, z, true);
    expect(tile.lamps?.length ?? 0).toBeGreaterThan(3);
    for (const lamp of tile.lamps!) {
      const off = (v: number) => Math.abs(v - Math.round(v / 100) * 100);
      expect(Math.min(off(lamp.x), off(lamp.z))).toBeGreaterThan(7.5);
    }
    tile.dispose();
  }
  world.dispose();
});
test("scales keep one size on large and small animals", () => {
  const density = (size: number) => {
    const root = new T.Group();
    root.add(
      new T.Mesh(
        new T.BoxGeometry(size, size, size),
        new T.MeshStandardMaterial(),
      ),
    );
    fuse(root, skinMaterial());
    let span = 0;
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const uv = o.geometry.attributes.uv;
      const u = Array.from({ length: uv.count }, (_, i) => uv.getX(i));
      span = Math.max(...u) - Math.min(...u);
    });
    return span / size;
  };
  expect(density(4)).toBeCloseTo(density(0.5), 4);
  expect(skinMaterial().map).toBe(skinMaterial().map);
});
test("the short day carries the sun up, over and down", () => {
  const angle = (phase: number) => (sunClock(phase) / 600 + 1 / 6) * 180;
  let last = -90;
  for (let phase = 0; phase <= 120; phase++) {
    expect(angle(phase)).toBeGreaterThan(last);
    last = angle(phase);
  }
  expect(angle(30)).toBeGreaterThan(24);
  expect(angle(30)).toBeLessThan(154);
  // Night begins at 72 s and lasts to the end.
  expect(angle(78)).toBeGreaterThan(180);
  expect(angle(119)).toBeLessThan(360);
  expect(angle(120) - 360).toBeCloseTo(angle(0), 4);
});
import { relief } from "./surfaces";
test("paver joints use linear, repeating relief without changing albedo", () => {
  const t = relief(true);
  expect(t.colorSpace).toBe(T.NoColorSpace);
  expect(t.wrapS).toBe(T.RepeatWrapping);
  expect(t.image.data[0]).toBeLessThan(t.image.data[4 * 257]);
  expect(t.image.data[1]).toBeGreaterThan(t.image.data[4 * 257 + 1]);
  t.dispose();
});
import { snapShadow } from "./shade";
test("shadow target snaps to light space and preserves depth", () => {
  const p = new T.Vector3(17.123, 8.27, 91.31),
    sun = new T.Vector3(1, 2, -3).normalize();
  const depth = p.dot(sun);
  const right = new T.Vector3(sun.z, 0, -sun.x).normalize();
  snapShadow(p, sun, 0.125);
  expect(p.dot(sun)).toBeCloseTo(depth, 8);
  expect(p.dot(right) * 8).toBeCloseTo(Math.round(p.dot(right) * 8), 7);
});
import { mirror, mirrored } from "./mirror";
test("water skips submerged and sky-only views", () => {
  const eye = new T.PerspectiveCamera(60, 1, 0.1, 100);
  const reflection = mirror(),
    scene = new T.Scene();
  for (const y of [-1, 2]) {
    eye.position.y = y;
    eye.rotation.x = y > 0 ? Math.PI / 2 : 0;
    reflection.render({} as T.WebGLRenderer, scene, eye, {
      level: 0,
      power: 1,
      materials: [],
    });
    expect(mirrored.mirrorPower.value).toBe(0);
  }
  reflection.dispose();
});

import { sky } from "./sky";
test("cloud integration is opt-in and released with the sky", () => {
  const scene = new T.Scene(),
    air = sky(scene, "earth");
  expect(scene.userData.cloudVolume.value).toBe(false);
  scene.userData.cloudVolume.value = true;
  const dome = scene.children.find((m) => m.renderOrder === 999) as T.Mesh<
    T.BufferGeometry,
    T.ShaderMaterial
  >;
  expect(dome.material.uniforms.volume.value).toBe(true);
  air.dispose();
  expect(scene.userData.cloudVolume).toBeUndefined();
});
