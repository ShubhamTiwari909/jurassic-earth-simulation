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
import { homes, resident, rider } from "./bond";
it("keeps individual trust and mounted identities across all habitats", () => {
  const p: Pose = initial();
  for (const [i, a] of homes.entries()) {
    p.x = a.x;
    p.z = a.z + 4;
    for (let j = 0; j < 3; j++) {
      befriend(p)!.run();
      p.time += 3;
    }
    toggleMount(p, []);
    expect(rider(p)).toBe(i);
    expect(restore("earth", JSON.stringify({ version: 1, p }))).toEqual(p);
    toggleMount(p, []);
  }
  expect(homes.every((_, i) => resident(p, i).trust === 3)).toBe(true);
});
import { soar } from "./soaring";
import { height } from "./geo";
it("accelerates into flight, banks, saves and lands gradually", () => {
  const p: Pose = { ...initial(), x: -430, z: 310 };
  toggleMount(p, []);
  const tick = (r = 0) => {
    p.time += 1 / 60;
    soar(p, 1 / 60, 0, r, () => true);
  };
  const start = p.air!.y;
  for (let i = 0; i < 180; i++) tick(i > 120 ? 1 : 0);
  expect(p.air!.bank).toBeLessThan(-0.2);
  expect(p.air!.y).toBeGreaterThan(start + 5);
  expect(p.air!.speed).toBeGreaterThan(10);
  expect(restore("earth", JSON.stringify({ version: 1, p }))).toEqual(p);
  p.air!.landing = true;
  tick();
  expect(p.mount).toBe("sky");
  for (let i = 0; i < 1200 && p.air; i++) tick();
  expect(p.mount).toBeUndefined();
  expect(height("earth", p.x, p.z)).toBeGreaterThan(0);
  expect(restore("earth", JSON.stringify({ version: 1, p }))).toEqual(p);
  toggleMount(p, []);
  expect(p.mount).toBe("sky");
});
import { stride } from "./anatomy";
it("paces the mount stride by travelled distance and settles at rest", () => {
  const a = stride(),
    b = stride();
  let p = 0,
    q = 0;
  for (let i = 0; i < 60; i++) p = a(i / 60, true, 10, 0.1).phase;
  for (let i = 0; i < 30; i++) q = b(i / 30, true, 10, 0.2).phase;
  expect(p).toBeCloseTo(q);
  for (let i = 0; i < 60; i++) a(1 + i / 60, false, 10, 0);
  expect(a(2, false, 10, 0).amount).toBeLessThan(0.001);
});
