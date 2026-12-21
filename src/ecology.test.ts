import { it, expect } from "vitest";
import { territory } from "./ecology";
it("herds scatter, predators rest after a catch and prey return", () => {
  const p = territory(0, 0);
  let flee = false,
    catchTime = 0;
  for (let i = 0; i < 2000; i++) {
    p.step(i / 30, 1 / 30);
    if (p.herd.some((a) => a.flee)) flee = true;
    if (!catchTime && p.resting) catchTime = i;
  }
  expect(flee).toBe(true);
  expect(catchTime).toBeGreaterThan(0);
  expect(p.herd.every((a) => Math.abs(a.x) < 23)).toBe(true);
});
import { befriend, follow } from "./bond";
import { initial, restore, type Pose } from "./navigation";
it("earns Fern's trust over spaced feedings and saves follow or stay", () => {
  const p: Pose = { ...initial(), x: -95, z: -36 };
  for (let i = 0; i < 3; i++) {
    befriend(p)!.run();
    p.time += 3;
  }
  expect(p.bond?.trust).toBe(3);
  follow(p, 0.2);
  expect(p.bond?.x).toBe(-91);
  befriend(p)!.run();
  follow(p, 0.2);
  expect(p.bond?.x).toBe(-91);
  expect(restore("earth", JSON.stringify({ version: 1, p }))).toEqual(p);
});
import { toggleMount } from "./mounts";
it("flies, refuses an obstructed landing and mounts a trusted dinosaur", () => {
  const p: Pose = { ...initial(), x: -430, z: 310 };
  toggleMount(p, []);
  expect(p.mount).toBe("sky");
  toggleMount(p, [{ x: p.x, z: p.z, w: 3, d: 3 }]);
  expect(p.mount).toBe("sky");
  toggleMount(p, []);
  expect(p.mount).toBeUndefined();
  p.x = -95;
  p.z = -36;
  p.bond = { x: -91, z: -36, trust: 3, fed: 0, stay: true };
  toggleMount(p, []);
  expect(p.mount).toBe("fern");
});
import { bank, dive, swim } from "./lagoon";
it("dives, follows the channel, saves underwater and surfaces", () => {
  const p: Pose = { ...initial(), x: bank[0], z: bank[1] };
  dive(p)!.run();
  p.pitch = -0.5;
  swim(p, 0, -3, 1);
  expect(p.depth).toBeGreaterThan(4);
  expect(restore("earth", JSON.stringify({ version: 1, p }))).toEqual(p);
  dive(p)!.run();
  expect(p.depth).toBeUndefined();
});
